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
  datasource: {
    url: process.env["DATABASE_URL"],
  },
});
