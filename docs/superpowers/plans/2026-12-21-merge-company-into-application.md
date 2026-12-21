# 企業を応募に統合する 実装計画

> **For agentic workers:** REQUIRED SUB-SKILL: Use superpowers:subagent-driven-development or superpowers:executing-plans to implement this plan task-by-task. Steps use checkbox (`- [ ]`) syntax for tracking.

**Goal:** 企業テーブルをなくし、企業名・URL・メモを応募の項目として入力・表示する。

**Architecture:** Prisma のマイグレーションで `applications` に列を足してデータをコピーし、`companies` を削除する。応募の schema / queries / actions / フォームを新しい列に合わせ、企業名を表示していた各画面は `application.companyName` を読むように変える。

**Tech Stack:** Next.js 16, Prisma 7, zod 4, Vitest, Playwright

**Spec:** `docs/superpowers/specs/2026-12-21-merge-company-into-application-design.md`

## Global Constraints

- 企業名は必須・100文字まで。URL は http/https のみ・500文字まで。メモは2000文字まで
- 既存の応募の企業名・URL・メモはマイグレーションで失わない
- すべてのクエリは引き続き `userId` で絞る

## Review Focus

- 企業を共有していた2件の応募は、マイグレーション後どちらにも企業名が入っている
- `javascript:` で始まる URL は保存できない（詳細画面でリンクになるため）
- エラーで戻ったときに、入力した企業名・URL・メモが消えない
- 企業を参照していた画面（一覧・カンバン・ダッシュボード・カレンダー・タスク）に企業名が出る
- ゲストのデモデータが新しい列で作れる

---

### Task 1: マイグレーションとスキーマ

**Files:**
- Modify: `prisma/schema.prisma`（Company モデルと User.companies を削除、Application に `companyName` / `companyUrl` / `memo`）
- Create: `prisma/migrations/20261221090000_merge_company_into_application/migration.sql`
- Test: `tests/db-constraints.test.ts` → 企業の制約テストを削除し、マイグレーションのコピーを確かめるテストは開発 DB で手動確認

- [ ] 企業を共有する応募を含む開発 DB で、マイグレーション前の件数と企業名を記録する
- [ ] migration.sql を書く：ADD COLUMN → `UPDATE applications a SET ... FROM companies c WHERE c.id = a.company_id` → SET NOT NULL → DROP CONSTRAINT / INDEX / COLUMN company_id → DROP TABLE companies
- [ ] `migrate deploy` / `generate` / `test:db:prepare` を実行。Expected: 開発 DB の全応募に企業名が入り、件数が変わらない

### Task 2: 応募の schema / queries / actions

**Interfaces:**
- Produces: `APPLICATION_FIELDS` に `companyName`, `companyUrl`, `memo`（`companyId` を削除）。`createApplication(userId, input): Promise<string>`、`updateApplication(userId, id, input): Promise<boolean>`

- [ ] `tests/applications.test.ts`：企業名・URL・メモが保存される、`javascript:` の URL は schema が拒否する、他人の応募は更新できない、のテストを書き、失敗を確認
- [ ] schema / queries / actions を実装。Expected: テストが通る

### Task 3: 画面

- [ ] フォームの企業プルダウンを、企業名・URL・メモの入力欄に置き換える。新規ページの「先に企業を登録」を削除
- [ ] 詳細・一覧・カンバン・ダッシュボード・カレンダー・タスクを `companyName` / `companyUrl` / `memo` に変える
- [ ] ナビの「企業」、`src/app/(app)/companies`、`src/features/companies`、`tests/companies.test.ts` を削除

### Task 4: ゲスト・テスト・E2E・README

- [ ] デモデータとゲスト作成を新しい列に変える
- [ ] 残りのテストの `prisma.company.create` を応募の `companyName` に置き換える
- [ ] `e2e/applications.spec.ts` を応募画面だけで企業名を入れる流れに変える
- [ ] README の企業まわりの記述を直す
- [ ] `npm test` / lint / tsc / build / `npm run test:e2e`。Expected: すべて通る
