import react from "@vitejs/plugin-react";
import { fileURLToPath } from "node:url";
import { defineConfig } from "vite";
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
    rollupOptions: {
      // make sure to externalize deps that shouldn't be bundled
      // into your library
      external: ["react", "THREE"], // "@react-three/drei", "maplibre-gl", "react-map-gl"],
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
