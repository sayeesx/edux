import { defineConfig } from "vitest/config";
import path from "node:path";

export default defineConfig({
  resolve: {
    alias: {
      "@edux/schemas": path.resolve(__dirname, "packages/schemas/src/index.ts"),
      "@edux/lesson-engine": path.resolve(__dirname, "packages/lesson-engine/src/index.ts"),
      "@edux/visual-engine": path.resolve(__dirname, "packages/visual-engine/src/index.ts"),
    },
  },
  test: {
    include: [
      "packages/**/__tests__/**/*.test.ts",
      "apps/web/src/**/__tests__/**/*.test.ts",
    ],
    environment: "node",
  },
});
