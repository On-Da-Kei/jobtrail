import { existsSync, readFileSync } from "node:fs";
import { parse } from "dotenv";
import { defineConfig, devices } from "@playwright/test";

// E2E は専用の DB に向ける。手元では .env.e2e（jobtrail_e2e）、CI ではワークフローの環境変数を使う
const e2eEnv = existsSync(".env.e2e") ? parse(readFileSync(".env.e2e")) : {};
const DATABASE_URL = e2eEnv.DATABASE_URL ?? process.env.DATABASE_URL;
if (!DATABASE_URL?.includes("_e2e") && !process.env.CI) {
  throw new Error("E2E は E2E 用の DB（jobtrail_e2e）でのみ実行できます。.env.e2e を用意してください");
}

const PORT = 3100; // 開発サーバー（3000）と同時に動かせるように分ける
const isCI = !!process.env.CI;

export default defineConfig({
  testDir: "./e2e",
  // 各テストが自分専用のゲストを作るので、並列に動かしてもデータはぶつからない
  fullyParallel: true,
  forbidOnly: isCI,
  retries: isCI ? 1 : 0,
  reporter: isCI ? [["github"], ["html", { open: "never" }]] : [["list"]],
  use: {
    baseURL: `http://localhost:${PORT}`,
    locale: "ja-JP",
    timezoneId: "Asia/Tokyo",
    trace: "retain-on-failure",
    screenshot: "only-on-failure",
  },
  projects: [{ name: "chromium", use: { ...devices["Desktop Chrome"] } }],
  // 本番と同じビルドで確かめる。CI ではビルドを別のステップで済ませておき、起動だけする
  webServer: {
    command: isCI ? `npm run start -- --port ${PORT}` : `npm run build && npm run start -- --port ${PORT}`,
    url: `http://localhost:${PORT}/login`,
    reuseExistingServer: !isCI,
    timeout: 300_000,
    env: {
      DATABASE_URL: DATABASE_URL ?? "",
      // ゲストのログインだけを使うので OAuth の値は要らない。AUTH_SECRET は E2E 専用のダミー
      AUTH_SECRET: "e2e-dummy-secret-not-used-in-production",
      // next start は Vercel の外なので、Host ヘッダーを信頼すると明示する（Auth.js v5）
      AUTH_TRUST_HOST: "true",
    },
  },
});
