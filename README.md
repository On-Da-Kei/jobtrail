# JobTrail

転職活動の「応募から内定まで（trail）」を管理するWebアプリです。

> 開発中です。詳しい説明・スクリーンショット・起動手順はデプロイ後に追記します。

## 技術構成

- Next.js（App Router / Server Actions）+ TypeScript
- PostgreSQL + Prisma
- Auth.js（GitHub / Google ログイン）
- Tailwind CSS + shadcn/ui
- Vitest

## 開発

```bash
docker compose up -d          # PostgreSQL を起動（開発用DBとテスト用DB）
cp .env.example .env          # 値を確認・記入
npm install                   # prisma generate も自動で実行される
npx prisma migrate dev        # 開発用DBにテーブルを作る
npm run dev                   # http://localhost:3000
```

テスト:

```bash
# .env.test に DATABASE_URL=postgresql://jobtrail:jobtrail@localhost:5432/jobtrail_test を書く
npm run test:db:prepare       # テスト用DBにマイグレーションを適用
npm test
```
