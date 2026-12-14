import react from "@vitejs/plugin-react";
import { fileURLToPath } from "node:url";
import { defineConfig, esmExternalRequirePlugin } from "vite";
import dts from "vite-plugin-dts";

// https://vitejs.dev/config/
export default defineConfig(({ command }) => ({
  publicDir: command === "build" ? false : "public",
  plugins: [react(), dts({ rollupTypes: true })],
  build: {
    lib: {
      // Could also be a dictionary or array of multiple entry points
      entry: {
        index: fileURLToPath(new URL("./src/index.ts", import.meta.url)),
      },
      name: "THREECityJSON",
      // the proper extensions will be added
      fileName: "three-cityjson",
    },
    rolldownOptions: {
      plugins: [esmExternalRequirePlugin({ external: ["react"] })],
      output: {
        // Provide global variables to use in the UMD build
        // for externalized deps
        globals: {
          react: "React",
        },
      },
    },
  },
}));
