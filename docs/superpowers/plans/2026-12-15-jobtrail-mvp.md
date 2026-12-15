# JobTrail MVP Implementation Plan

> **For agentic workers:** REQUIRED SUB-SKILL: Use superpowers:subagent-driven-development or superpowers:executing-plans to implement this plan task-by-task. Steps use checkbox (`- [ ]`) syntax for tracking.

**Goal:** ログイン・企業・応募・選考ステップを管理できる JobTrail の MVP を作り、Vercel + Neon に公開する。

**Architecture:** Next.js App Router。データ操作は `src/features/<機能>/` に `schema.ts`（zod）・`queries.ts`（Prisma、第1引数に必ず `userId`）・`actions.ts`（Server Action：`requireUser()` → queries）として分ける。queries は認証に依存しないので、テスト用DBを相手に Vitest で所有者チェックを直接テストできる。

**Tech Stack:** Next.js 16 / TypeScript / Prisma 7.10.1 + @prisma/adapter-pg / next-auth@5.0.0-beta.32 + @auth/prisma-adapter / PostgreSQL 17（Docker）/ Tailwind + shadcn/ui / zod / Vitest

**Spec:** `docs/superpowers/specs/2026-12-15-jobtrail-design.md`

## Global Constraints

- 各タスクの終わりに、何をなぜそうしたかをユーザーに説明してから次へ進む（1ステップずつ）
- Prisma は 7.10.1 に固定する（npm の `latest` タグは 8.0.0-rc で、正式版ではないため）
- 他人のデータを扱う操作はすべて queries の中で `userId` を条件に入れる。存在しない場合と他人のデータの場合は、どちらも同じく 404 / 失敗として扱う（データが存在するかどうかを漏らさない）
- `ApplicationStatus`：CONSIDERING=検討中, APPLIED=応募済み, DOCUMENT_SCREENING=書類選考, INTERVIEWING=面接中, OFFERED=内定, REJECTED=不採用, DECLINED=辞退
- 年収は万円単位の整数。未入力は `null`（0 にしない）
- 日時は DB に UTC で保存し、表示と入力は Asia/Tokyo
- interviews には `user_id` を持たせず、`application: { userId }` をたどって所有者を確かめる
- 企業を削除すると、その企業の応募・選考ステップも一緒に削除する（onDelete: Cascade）。削除前の確認ダイアログに件数を表示する

## Review Focus

1. URL の `[id]` を他人の応募 ID に書き換える → 404 になる（Task 5 のテスト）
2. 応募フォームの `companyId` に他人の企業 ID を送る → 作成を拒否する（Task 5 のテスト）
3. 年収の下限が上限より大きい／空欄 → バリデーションエラー／null になる（Task 5 のテスト）
4. 一覧 URL に不正な `?status=foo&sort=bar` を指定する → 無視してデフォルトの一覧を表示し、落ちない（Task 5 のテスト）
5. 面接日時を「12/20 10:00」と入力する → Vercel（UTC で動く）でも JST の 10:00 として保存される（Task 6 のテスト）

---

### Task 1: プロジェクトの雛形

**Files:**
- Create: `create-next-app` が生成するファイル一式（TypeScript, Tailwind, ESLint, App Router, `src/`, alias `@/*`）、`components.json`、`vitest.config.ts`、`.env.example`、`README.md`

- [ ] **Step 1:** 既存の `docs/` を退避して `npx create-next-app@latest .` を実行し、`docs/` を戻す
- [ ] **Step 2:** `npx shadcn@latest init` を実行し、button / input / label / textarea / select / table / dialog / card / badge を追加する
- [ ] **Step 3:** `vitest` と `@vitejs/plugin-react` を入れ、`npm test` = `vitest run` にする。`tests/sanity.test.ts`（`expect(1+1).toBe(2)`）で動作を確認する
- [ ] **Step 4:** `npm run build` と `npm test` が通ることを確認する
- [ ] **Step 5:** `git init`、`.gitignore` に `.env*`（`.env.example` は除く）が入っていることを確認して commit する。GitHub リポジトリはユーザーが github.com で作り、`git remote add` と push の手順を案内する（gh は未インストール）

### Task 2: DB の準備（Docker + Prisma）

**Files:**
- Create: `docker-compose.yml`、`docker/init.sql`（`jobtrail_test` DB を作る）、`prisma/schema.prisma`、`prisma.config.ts`、`src/lib/db.ts`、`tests/setup.ts`、`tests/db.test.ts`

**Interfaces:**
- Produces: `prisma`（`src/lib/db.ts`、開発時はホットリロードで接続が増えないよう globalThis にキャッシュ）、生成クライアントは `src/generated/prisma`、テストヘルパー `resetDb(): Promise<void>` と `createUser(email?: string): Promise<User>`（`tests/setup.ts`）

- [ ] **Step 1:** `docker-compose.yml`：postgres:17、ポート 5432、DB `jobtrail`、ボリュームで永続化。`DATABASE_URL` を `.env` と `.env.example` に書く。テストでは `.env.test` の `jobtrail_test` を使う
- [ ] **Step 2:** スキーマ：Auth.js 標準の User / Account / Session / VerificationToken に、Company(userId, name, url?, industry?, memo?)、Application(userId, companyId, position, status @default(CONSIDERING), source?, appliedAt?, salaryMin?, salaryMax?, priority Int @default(2))、Interview(applicationId, stage, scheduledAt?, result enum PENDING/PASSED/FAILED @default(PENDING), memo?) を加える。テーブル名は `@@map` で snake_case にし、すべてに createdAt/updatedAt を付ける。外部キーは Cascade、`@@index([userId])` を付ける
- [ ] **Step 3:** テストを書く：`tests/db.test.ts`「ユーザーを削除すると、その企業と応募も消える」
- [ ] **Step 4:** `docker compose up -d` → `npx prisma migrate dev --name init` → テスト用 DB に `prisma migrate deploy` を流す（`npm run test:db:prepare`）→ `npm test` が PASS する
- [ ] **Step 5:** commit

### Task 3: ログイン

**Files:**
- Create: `src/auth.ts`、`src/app/api/auth/[...nextauth]/route.ts`、`src/lib/auth-guard.ts`、`src/app/login/page.tsx`、`src/app/(app)/layout.tsx`（ヘッダーとログアウト）、`tests/auth-guard.test.ts`

**Interfaces:**
- Produces: `requireUser(): Promise<{ id: string; name: string | null; email: string | null }>`：未ログインなら `/login` に redirect する。ログイン後の画面はすべて `src/app/(app)/` に置く

- [ ] **Step 1:** テストを書く：`auth()` を vi.mock して、null のときは `redirect('/login')` が呼ばれ、セッションがあれば user が返ることを確かめる
- [ ] **Step 2:** FAIL を確認する
- [ ] **Step 3:** `auth.ts`：PrismaAdapter、GitHub / Google の両方に `allowDangerousEmailAccountLinking: true`、`pages: { signIn: '/login' }`、session callback で `session.user.id` を入れる。`requireUser` を実装する。layout だけでなく、各 Server Action でも必ず `requireUser()` を呼ぶ（layout では Server Action を守れないため）
- [ ] **Step 4:** PASS を確認する
- [ ] **Step 5:** ユーザーが GitHub OAuth App と Google OAuth クライアントを作る（callback は `http://localhost:3000/api/auth/callback/{github,google}`）。`AUTH_SECRET`（`npx auth secret`）と各 ID / SECRET を `.env` に入れてもらう。ブラウザで両方のプロバイダからログインできることを確認する
- [ ] **Step 6:** commit

### Task 4: 企業の登録・編集・削除

**Files:**
- Create: `src/features/companies/{schema.ts,queries.ts,actions.ts}`、`src/features/companies/components/*`、`src/app/(app)/companies/page.tsx`、`src/app/(app)/companies/[id]/edit/page.tsx`、`tests/companies.test.ts`

**Interfaces:**
- Consumes: `prisma`、`requireUser`
- Produces: `companySchema`、`type CompanyInput`、`listCompanies(userId)`、`getCompany(userId, id): Promise<Company | null>`、`createCompany(userId, input)`、`updateCompany(userId, id, input): Promise<boolean>`、`deleteCompany(userId, id): Promise<boolean>`。更新と削除は `updateMany` / `deleteMany({ where: { id, userId } })` で行い、変更した件数が 0 なら false を返す

- [ ] **Step 1:** テストを書く：ユーザー A・B を作る。B は A の企業を `getCompany` → null、`updateCompany` / `deleteCompany` → false、`listCompanies(B)` に A の企業が含まれない。name が空なら schema エラー、url の形式が不正なら schema エラー
- [ ] **Step 2:** FAIL を確認する
- [ ] **Step 3:** schema / queries / actions / 画面（一覧テーブル、追加・編集フォーム、件数つき削除確認ダイアログ）を実装する。actions は成功したら `revalidatePath('/companies')`
- [ ] **Step 4:** PASS を確認し、ブラウザで追加・編集・削除を試す
- [ ] **Step 5:** commit

### Task 5: 応募の管理と一覧

**Files:**
- Create: `src/features/applications/{schema.ts,queries.ts,actions.ts,status.ts,list-params.ts}`、components、`src/app/(app)/applications/page.tsx`、`src/app/(app)/applications/new/page.tsx`、`src/app/(app)/applications/[id]/page.tsx`、`src/app/(app)/applications/[id]/edit/page.tsx`、`tests/applications.test.ts`、`tests/list-params.test.ts`

**Interfaces:**
- Produces: `STATUS_LABELS: Record<ApplicationStatus, string>`、`parseListParams(sp: Record<string, string | string[] | undefined>): { status?: ApplicationStatus; sort: 'appliedAt' | 'priority' | 'updatedAt'; order: 'asc' | 'desc' }`（デフォルトは updatedAt desc）、`listApplications(userId, params)`、`getOwnedApplication(userId, id)`（company と、scheduledAt 昇順の interviews を含む。見つからなければ null）、`createApplication(userId, input): Promise<{ ok: true; id: string } | { ok: false; error: 'COMPANY_NOT_FOUND' }>`、`updateApplication`、`deleteApplication`（Task 4 と同じく boolean を返す）

- [ ] **Step 1:** テストを書く（Review Focus 1〜4）：B は A の応募を `getOwnedApplication` → null。B が A の companyId で `createApplication` → `COMPANY_NOT_FOUND`。salaryMin 800 / salaryMax 600 → schema エラー、空文字 → null。`parseListParams({status:'foo', sort:'bar'})` → `{ sort:'updatedAt', order:'desc' }`。status による絞り込みと priority による並び替えの結果
- [ ] **Step 2:** FAIL を確認する
- [ ] **Step 3:** 実装する。詳細ページで `getOwnedApplication` が null なら `notFound()`。一覧は status の絞り込みと並び替えを URL の searchParams で持つ（共有やリロードで状態が消えないように）
- [ ] **Step 4:** PASS を確認し、ブラウザで別アカウントから他人の応募の URL を開いて 404 になることを確かめる
- [ ] **Step 5:** commit

### Task 6: 選考ステップとメモ

**Files:**
- Create: `src/features/interviews/{schema.ts,queries.ts,actions.ts}`、`src/lib/datetime.ts`、components（応募詳細ページに一覧と追加・編集フォーム）、`tests/interviews.test.ts`、`tests/datetime.test.ts`

**Interfaces:**
- Consumes: `getOwnedApplication`
- Produces: `parseJstDateTime(s: string): Date`（`"2026-12-20T10:00"` → `2026-12-20T01:00:00.000Z`）、`formatJst(d: Date): string`（`"2026/12/20 10:00"`）、`createInterview(userId, applicationId, input): Promise<boolean>`、`updateInterview(userId, id, input): Promise<boolean>`、`deleteInterview(userId, id): Promise<boolean>`（where に `application: { userId }`）

- [ ] **Step 1:** テストを書く：上記 2 つの日時の変換。B が A の応募に `createInterview` → false。B が A の interview を update / delete → false
- [ ] **Step 2:** FAIL を確認する
- [ ] **Step 3:** 実装する（`parseJstDateTime` は入力に `+09:00` を付けてから解析するだけ。外部ライブラリは使わない）
- [ ] **Step 4:** PASS を確認し、ブラウザで追加・編集・削除を試す
- [ ] **Step 5:** commit

### Task 7: ダッシュボード

**Files:**
- Create: `src/features/dashboard/queries.ts`、`src/app/(app)/page.tsx`、`tests/dashboard.test.ts`

**Interfaces:**
- Produces: `getStatusCounts(userId): Promise<Record<ApplicationStatus, number>>`（件数 0 のステータスも含める）、`getUpcomingInterviews(userId, now: Date, limit = 5)`（now 以降のもの）

- [ ] **Step 1:** テストを書く：件数 0 のステータスが 0 として返る。過去の面接と他人の面接は含まれない
- [ ] **Step 2:** FAIL を確認する → 実装 → PASS を確認する
- [ ] **Step 3:** commit

### Task 8: デプロイ（Vercel + Neon）

**Files:**
- Modify: `package.json`（`"build": "prisma generate && prisma migrate deploy && next build"`）、`README.md`

- [ ] **Step 1:** ユーザーが Neon でプロジェクトを作り、接続文字列を取得する。Vercel で GitHub リポジトリをインポートし、環境変数（DATABASE_URL, AUTH_SECRET, AUTH_GITHUB_*, AUTH_GOOGLE_*）を設定する。手順はその場で案内する
- [ ] **Step 2:** OAuth の callback URL に本番ドメインを追加する
- [ ] **Step 3:** 本番環境で両方のプロバイダからのログイン、企業・応募・選考ステップの作成、別アカウントで 404 になることを確認する
- [ ] **Step 4:** README（概要、技術構成、設計で工夫した点＝所有者チェック、ローカルでの起動手順）を書いて commit・push する
