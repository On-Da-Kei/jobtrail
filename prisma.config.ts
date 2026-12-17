import { config } from "dotenv";
import { defineConfig } from "prisma/config";

// 通常は .env（開発用DB）を読む。テスト用DBに対して実行するときは
// DOTENV_CONFIG_PATH=.env.test を指定する（npm run test:db:prepare）
config({ path: process.env.DOTENV_CONFIG_PATH ?? ".env", quiet: true });

export default defineConfig({
  schema: "prisma/schema.prisma",
  migrations: {
    path: "prisma/migrations",
  },
  // マイグレーションなどの CLI は DIRECT_URL を優先して使う。
  // Neon では、アプリの実行時は接続プール経由の URL（DATABASE_URL、ホスト名に -pooler が付く）、
  // マイグレーションはプールを通らない直接接続（DIRECT_URL）を使うのが推奨されている。
  // ローカルでは DIRECT_URL を設定しないので DATABASE_URL が使われる
  datasource: {
    url: process.env["DIRECT_URL"] ?? process.env["DATABASE_URL"],
  },
});
