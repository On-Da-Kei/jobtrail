# JobTrail 設計メモ（2026-12-15）

## 目的
転職活動の応募〜内定を管理するWebアプリ。転職用ポートフォリオとして公開し、面接で設計意図を説明できることが目的。

## 進め方
「開発の流れ」の1ステップずつ、動く状態まで作り、各ステップで何をなぜそうしたかを説明する。

## スコープ
- MVP: ログイン(GitHub/Google)、企業CRUD、応募CRUD、選考ステップCRUD、一覧の絞り込み・並び替え、デプロイ
- 拡張(MVP後): カンバン、タスク/締切、統計、カレンダー、テスト/CI
- 非目標: 複数人での共有、通知メール

## 技術構成（ユーザー指定）
Next.js App Router + Server Actions + TypeScript / PostgreSQL + Prisma / Auth.js / Tailwind + shadcn/ui / 開発はDocker、公開はVercel + Neon

## 決定事項
- Auth.js の Prisma アダプタ標準テーブル（User / Account / Session / VerificationToken）を使用。users は標準の列のまま
- 同じメールアドレスなら GitHub と Google を同一ユーザーとして扱う（アカウントリンク）
- `ApplicationStatus` enum は英語の値（CONSIDERING, APPLIED, DOCUMENT_SCREENING, INTERVIEWING, OFFERED, REJECTED, DECLINED）、画面では日本語ラベル
- companies と applications は `user_id` を持つ。interviews と tasks は持たず、親の application をたどって所有者を確認する
- 所有者チェックは Server Action / データ取得関数の中で必ず行い、`getOwnedApplication(id)` のような関数に集約する
- OAuth アプリ（Client ID / Secret）の作成はユーザー自身が行う（手順は案内する）

## 進め方の比較
- 1ステップずつ説明しながら進める（採用）: 面接で自分の言葉で説明できる
- まとめて一括で実装する（不採用）: 速いが、理解が追いつかない

## 実装する人に任せること
ファイル構成、shadcn/ui のどのコンポーネントを使うか、バリデーション（zod を想定）の細部。
