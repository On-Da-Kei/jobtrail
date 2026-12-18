# ゲストログイン Implementation Plan

> **For agentic workers:** REQUIRED SUB-SKILL: Use superpowers:subagent-driven-development or superpowers:executing-plans to implement this plan task-by-task. Steps use checkbox (`- [ ]`) syntax for tracking.

**Goal:** ログイン画面の「ゲストで試す」1クリックで、デモデータ入りの使い捨てアカウントにログインさせる。

**Architecture:** Server Action がゲストのユーザー・デモデータ・DB セッションを1トランザクションで作り、Auth.js と同じ名前のセッション cookie を置く。以降は既存の `auth()` がそのまま読む。期限切れは「作成時の一括削除」と「`getCurrentUser()` での未ログイン扱い」の二重で守る。

**Tech Stack:** Next.js 16 Server Actions、Prisma 7、Auth.js v5（DB セッション）、Vitest（実 DB）

**Spec:** docs/superpowers/specs/2026-12-18-guest-login-design.md

## Global Constraints
- ゲストの寿命は 24 時間（`GUEST_TTL_MS = 24 * 60 * 60 * 1000`）
- cookie 名：`authjs.session-token`、https なら `__Secure-authjs.session-token`（@auth/core `lib/utils/cookie.js` と同じ）
- 既存のマイグレーション手順（`migrate diff` → `migrate deploy` → `generate` → `test:db:prepare`）
- 時刻は UTC で保存、デモの日付は JST の「今日」からの相対日

## Review Focus
- 期限切れのゲストの cookie が残っていても中に入れないこと（Auth.js は期限を延長するため）→ Task 2 のテスト
- 一括削除が本ユーザー（is_guest=false）を消さないこと → Task 1 のテスト
- ゲストどうしでデータが見えないこと → Task 1 のテスト
- dev（http）と本番（https）で cookie 名が変わること → Task 2 のテスト
- トランザクション途中で失敗したとき半端なゲストが残らないこと → `$transaction` で担保（テストなし、レビューで確認）

---

### Task 1: is_guest 列・デモデータ・ゲスト作成と削除

**Files:**
- Modify: `prisma/schema.prisma`（User に `isGuest Boolean @default(false) @map("is_guest")`）
- Create: `prisma/migrations/<ts>_add_user_is_guest/migration.sql`
- Create: `src/features/guest/demo-data.ts`、`src/features/guest/guest.ts`
- Modify: `tests/helpers/db.ts`（TRUNCATE に tasks を追加）
- Test: `tests/guest.test.ts`

**Interfaces — Produces:**
- `GUEST_TTL_MS: number`
- `isGuestExpired(createdAt: Date, now: Date): boolean` — `now - createdAt >= GUEST_TTL_MS`
- `createGuest(now: Date): Promise<{ userId: string; sessionToken: string; expires: Date }>`
- `deleteExpiredGuests(now: Date): Promise<number>`（消した人数）

- [ ] テスト：`createGuest` が is_guest=true・名前「ゲスト」・企業8/応募10/選考16/タスク16・セッション期限 now+24h を作る
- [ ] テスト：2人のゲストの応募は `listApplications(userId)` で互いに見えない
- [ ] テスト：`deleteExpiredGuests` は 24h 超のゲストとそのデータを消し、新しいゲストと 24h 超の本ユーザーは残す
- [ ] テスト：`isGuestExpired` の境界（23:59:59 は false、24:00:00 は true）
- [ ] 失敗を確認 → 実装 → 成功を確認 → コミット

### Task 2: Server Action と期限切れ判定

**Files:**
- Create: `src/features/guest/actions.ts`（`startGuestSession()`）
- Modify: `src/lib/auth-guard.ts`（`CurrentUser` に `isGuest: boolean`、期限切れゲストは null）
- Modify: `src/auth.ts`（session コールバックで `isGuest`・`createdAt` を載せる）、型の拡張
- Test: `tests/guest-action.test.ts`、`tests/auth-guard.test.ts`

**Interfaces — Produces:** `startGuestSession(): Promise<never>`（cookie を置いて `/` へ redirect）

- [ ] テスト：`startGuestSession` が x-forwarded-proto=https なら `__Secure-authjs.session-token`、http なら `authjs.session-token` を httpOnly・sameSite lax・path / で置き、値が DB のセッションと一致し、`/` へリダイレクト
- [ ] テスト：呼ぶたびに期限切れゲストが消える
- [ ] テスト：`requireUser` は 24h 超のゲストを /login へ、24h 未満のゲストは `isGuest: true` で返す
- [ ] 失敗を確認 → 実装 → 成功を確認 → コミット

### Task 3: 画面

**Files:** Modify `src/app/login/page.tsx`、`src/app/(app)/layout.tsx`

- [ ] ログイン画面の先頭に「ゲストで試す（登録不要）」ボタン、その下に区切りと既存ボタン
- [ ] ヘッダー：ゲストなら「ゲスト（24時間で消えます）」
- [ ] README に一文追加
- [ ] lint・tsc・全テスト・build、ブラウザでゲストログイン → ダッシュボード・カレンダー・統計に中身があることを確認 → コミット
