import { readFileSync } from "node:fs";
import { fileURLToPath } from "node:url";
import { parse } from "dotenv";
import { defineConfig } from "vitest/config";
import react from "@vitejs/plugin-react";

// テストは必ずテスト用DB（.env.test）に向ける
const testEnv = parse(readFileSync(".env.test"));

export default defineConfig({
  plugins: [react()],
  resolve: {
    tsconfigPaths: true, // tsconfig の "@/*" をそのまま使う
    // server-only はサーバー以外で読み込むとエラーになる目印のパッケージ。テストでは空にする
    alias: { "server-only": fileURLToPath(new URL("./tests/helpers/empty.ts", import.meta.url)) },
  },
  test: {
    environment: "node",
    include: ["tests/**/*.test.ts"],
    env: testEnv,
    // テストファイル同士が同じDBを TRUNCATE し合わないよう、順番に実行する
    fileParallelism: false,
  },
});
