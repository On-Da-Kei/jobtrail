// Vercel のビルド中に、本番のデプロイのときだけ DB のマイグレーションを実行する。
//
// プレビュー（ブランチや PR ごとのデプロイ）でも実行すると、まだ main に入っていない
// スキーマの変更が本番の DB に適用されてしまう。VERCEL_ENV は Vercel が自動で設定する
// （production / preview / development）
import { execSync } from "node:child_process";

if (process.env.VERCEL_ENV === "production") {
  console.log("[migrate] production: prisma migrate deploy を実行します");
  execSync("npx prisma migrate deploy", { stdio: "inherit" });
} else {
  console.log(`[migrate] VERCEL_ENV=${process.env.VERCEL_ENV ?? "(なし)"} なのでスキップします`);
}
