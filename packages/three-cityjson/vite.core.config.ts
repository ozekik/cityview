import { defineConfig } from "vite";

// A standalone import for workers and non-rendering consumers.
export default defineConfig({
  publicDir: false,
  build: {
    emptyOutDir: false,
    lib: {
      entry: "src/core/index.ts",
      formats: ["es", "cjs"],
      fileName: "core",
    },
  },
});
