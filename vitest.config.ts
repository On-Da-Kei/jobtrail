import { defineConfig } from "vitest/config";
import react from "@vitejs/plugin-react";

export default defineConfig({
  plugins: [react()],
  resolve: { tsconfigPaths: true }, // tsconfig の "@/*" をそのまま使う
  test: {
    environment: "node",
    include: ["tests/**/*.test.ts"],
  },
});
