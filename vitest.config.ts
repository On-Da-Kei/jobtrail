import { readFileSync } from "node:fs";
import { parse } from "dotenv";
import { defineConfig } from "vitest/config";
import react from "@vitejs/plugin-react";

// テストは必ずテスト用DB（.env.test）に向ける
const testEnv = parse(readFileSync(".env.test"));

export default defineConfig({
  plugins: [react()],
  resolve: { tsconfigPaths: true }, // tsconfig の "@/*" をそのまま使う
  test: {
    environment: "node",
    include: ["tests/**/*.test.ts"],
    env: testEnv,
    // テストファイル同士が同じDBを TRUNCATE し合わないよう、順番に実行する
    fileParallelism: false,
  },
});
