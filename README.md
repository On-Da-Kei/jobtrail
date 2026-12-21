# JobTrail

[![CI](https://github.com/On-Da-Kei/jobtrail/actions/workflows/ci.yml/badge.svg)](https://github.com/On-Da-Kei/jobtrail/actions/workflows/ci.yml)

就職・転職活動の応募状況を管理する Web アプリです。応募（企業名・ポジション・選考状況など）と選考ステップ（面接の日時・結果・メモ）を記録し、「今どの企業がどこまで進んでいるか」「次の面接はいつか」をひと目で確認できます。

## 画面

本番：https://jobtrail-rose.vercel.app （「ゲストで試す」を押すと、登録なしでデモデータ入りの画面を触れます。ゲストは24時間で消えます。GitHub または Google のアカウントでも、誰でもログインして試せます。データはアカウントごとに分かれていて、ほかの人には見えません。個人情報は入れないでください）

スマホでは、ブラウザの「ホーム画面に追加」（iPhone は Safari の共有メニューから）で、アイコンから全画面のアプリとして開けます（PWA）。

画像の企業・応募はすべて架空のデモ用データです。

| ダッシュボード | カンバン |
|---|---|
| ![ダッシュボード：応募の件数、期限が近いタスク、直近の面接](docs/screenshots/dashboard.jpg) | ![カンバン：選考状況ごとの列にカードが並び、ドラッグで移動できる](docs/screenshots/board.jpg) |
| **応募一覧**（絞り込み・並び替え） | **応募の詳細**（選考ステップ・メモ） |
| ![応募一覧](docs/screenshots/applications.jpg) | ![応募の詳細](docs/screenshots/application-detail.jpg) |
| **カレンダー**（面接とタスクの締め切り） | **統計**（選考の進み具合・応募経路ごとの成績） |
| ![カレンダー](docs/screenshots/calendar.jpg) | ![統計](docs/screenshots/stats.jpg) |

<details>
<summary>統計のグラフ（選考ステップごとの結果・月ごとの応募数・週ごとの完了タスク）</summary>

![統計のグラフ](docs/screenshots/stats-charts.jpg)

</details>

## 主な機能

- GitHub / Google でのログイン（同じメールアドレスなら同じユーザーとして扱う）
- 応募の登録・編集・削除（企業名と URL、ポジション、選考状況、応募経路、応募日、希望年収、優先度、メモ）。企業を先に登録する手順はなく、応募の画面だけで入力できる
- 応募一覧の絞り込み（選考状況）と並び替え（更新日・応募日・優先度）
- カンバン表示（カードをドラッグして選考状況を変更。キーボード・タッチでも操作できる）
- 選考ステップの追加・編集・削除（日時は日本時間で入力・表示）
- タスクと締め切り（応募ごとに登録。期限切れ・7日以内を強調し、全応募のタスクを一覧できる）
- 統計（選考の進み具合、応募経路ごとの成績、選考ステップごとの通過・不通過、月ごとの応募数、週ごとの完了タスク。グラフはライブラリを使わずサーバーで描く SVG で、同じ数字を表でも見られる）
- カレンダー（月曜始まりの月表示に、選考ステップの日時とタスクの締め切りを日本時間で並べる。スマホでは予定のある日の一覧になる）
- ダッシュボード（選考状況ごとの件数、期限が近いタスク、直近の面接5件）

## 技術構成

| 分類 | 使用技術 |
|---|---|
| フレームワーク | Next.js 16（App Router, Server Actions, Cache Components） / React 19 / TypeScript |
| データベース | PostgreSQL（開発：Docker、本番：Neon） / Prisma 7（`@prisma/adapter-pg`） |
| 認証 | Auth.js v5（GitHub / Google, DB セッション） |
| UI | Tailwind CSS / shadcn/ui |
| 入力チェック | zod |
| テスト | Vitest（テスト専用の PostgreSQL に対して実行）、Playwright（E2E） |
| CI | GitHub Actions（push・PR ごとに lint・型チェック・テスト・ビルド・E2E） |
| デプロイ | Vercel |

## 設計で工夫した点

### 1. 他人のデータには絶対に触れない

すべてのデータ操作で「ログイン中のユーザーのものか」を確かめています。

- DB に問い合わせる関数は、必ず最初の引数に `userId` を受け取り、`where` に含める
- 更新・削除は `updateMany` / `deleteMany({ where: { id, userId } })` で行い、件数が 0 なら「見つからない」として扱う。確認と更新の間にすき間ができず、1回の SQL で済む
- 選考ステップとタスクのテーブルは `user_id` を持たず、`application: { userId }` と親の応募をたどって持ち主を確かめる
- 他人のデータと存在しないデータは区別せず、どちらも 404 にする（ID が存在するかどうかも漏らさない）
- Server Action に渡る ID（`.bind(null, id)` の値）はブラウザ側で書き換えられる前提で扱い、毎回サーバーで持ち主を確かめる
- ログインの確認はレイアウトではなく、各ページのデータを読む部分と各 Server Action で行う

これらは、実際の DB に別ユーザーのデータを入れて確かめるテストで保証しています（`tests/`）。

### 2. アカウントリンクを安全にする

同じメールアドレスの GitHub と Google を同じユーザーとして扱うので、「メールアドレスの持ち主だとプロバイダが確認済み」でなければログインさせません。Auth.js の GitHub プロバイダは、公開メールがないとき `verified` を見ずにアドレスを選ぶため、`signIn` コールバックで GitHub の `/user/emails` を自分で確かめています（`src/features/auth/verify-email.ts`）。

また、環境変数 `ALLOWED_EMAILS` で、ログインできるメールアドレスを限定できます。未設定なら誰もログインできず、設定し忘れても全世界に開かないようにしています。

### 3. 日時のずれを防ぐ

Vercel のサーバーは UTC で動くため、`new Date("2026-12-20T10:00")` のように書くと、日本時間と9時間ずれます。入力は `+09:00` を付けて日本時間として解釈して UTC で保存し、表示は `Intl.DateTimeFormat` の `timeZone: "Asia/Tokyo"` で日本時間に戻しています。テストは常に `TZ=UTC` で実行し、本番と同じ条件で確かめています。

### 4. カンバンは「すぐ動く」と「確実に守る」を両立する

カードを動かした瞬間に画面を切り替え（`useOptimistic`）、裏で Server Action が保存します。保存に失敗すると、カードは自動で元の列に戻ります。Server Action の引数はブラウザから書き換えられるので、ID が文字列か、選考状況が決められた値かをサーバーで確かめてから、`userId` で絞って更新します。ドラッグには `@dnd-kit/core` を使い、左右の矢印キーで隣の列へ移動できるキーボード操作と、日本語の読み上げにも対応しています。

### 5. 画面の骨組みをすぐに表示する

各ページは、見出しやボタンなどデータに依存しない部分をすぐに表示し、データを読む部分だけを `<Suspense>` で囲んでいます（Next.js の Cache Components）。ダッシュボードの2つの欄は並行して読み込まれます。

## ローカルでの起動

必要なもの：Node.js 22 以上、Docker

```bash
npm install
cp .env.example .env     # 値を埋める（AUTH_SECRET は npx auth secret で生成）
docker compose up -d     # PostgreSQL（開発用 jobtrail、テスト用 jobtrail_test、E2E 用 jobtrail_e2e）
npx prisma migrate dev   # テーブルを作る
npm run dev              # http://localhost:3000
```

OAuth アプリのコールバック URL は次のとおりです。

- GitHub：`http://localhost:3000/api/auth/callback/github`
- Google：`http://localhost:3000/api/auth/callback/google`

## テスト

```bash
# .env.test に DATABASE_URL（DB 名が jobtrail_test のもの）を書いておく
npm run test:db:prepare  # テスト用 DB にテーブルを作る
npm test
```

テスト用の DB は毎回中身を消すため、DB 名に `_test` が含まれていないと実行を拒否します。

### E2E テスト（Playwright）

本番と同じビルド（`next build` → `next start`）を立ち上げ、Chromium で主な流れを操作して確かめます（`e2e/`）。ログインは「ゲストで試す」を使うので、OAuth の秘密の値は要りません。

- ゲストでデモデータ入りのダッシュボードが開く／ログアウトするとログイン後の画面に入れない
- 企業名を入れて応募を追加し、選考ステップを記録できる／別のゲストからは見えない
- カンバンでカードをキーボードで動かし、再読み込みしても状態が残る
- タスクを完了にすると、完了したものの一覧へ移る

```bash
npx playwright install chromium  # 初回だけ
# .env.e2e に DATABASE_URL（DB 名が jobtrail_e2e のもの）を書いておく
npm run test:e2e:prepare         # E2E 用 DB にテーブルを作る
npm run test:e2e                 # ビルドしてから port 3100 で起動して実行
```

GitHub Actions でも、push と PR のたびに PostgreSQL 17 を立ち上げ、lint・型チェック・テスト・ビルドと、別のジョブで E2E を実行しています（`.github/workflows/ci.yml`）。

## デプロイ（Vercel + Neon）

- Vercel では `vercel-build` スクリプトが使われ、本番のデプロイのときだけ `prisma migrate deploy` を実行する（プレビューのデプロイで本番の DB を書き換えないため）
- 環境変数：`DATABASE_URL`（Neon の接続プールの URL）、`DIRECT_URL`（直接接続の URL）、`AUTH_SECRET`、`AUTH_GITHUB_ID` / `AUTH_GITHUB_SECRET`、`AUTH_GOOGLE_ID` / `AUTH_GOOGLE_SECRET`、`ALLOWED_EMAILS`
- 本番用の OAuth のコールバック URL：`https://<ドメイン>/api/auth/callback/github`、`https://<ドメイン>/api/auth/callback/google`

## 今後の予定

カレンダーアプリへの配信（iCal）
