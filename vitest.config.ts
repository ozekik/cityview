import { defineConfig } from "vitest/config";

export default defineConfig({
  test: {
    css: { include: [/three-cityjson\.css/] },
    environment: "jsdom",
    setupFiles: ["./vitest.setup.ts"],
    coverage: {
      reporter: ["text", "lcov"],
    },
  },
});
