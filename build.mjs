// Derived from https://github.com/developmentseed/lonboard/blob/main/build.mjs (MIT)
// build.js
import { fileURLToPath } from "node:url";
import esbuild from "esbuild";

esbuild.build({
  entryPoints: ["./src/widget.tsx"], // , "./src/widget.css"],
  bundle: true,
  alias: {
    "three-cityjson": fileURLToPath(
      new URL("./packages/three-cityjson/src/index.ts", import.meta.url),
    ),
  },
  minify: true,
  target: ["es2020"],
  outdir: "cityview/static/",
  assetNames: "[name]",
  format: "esm",
  jsx: "automatic",
  // Ref https://github.com/manzt/anywidget/issues/369#issuecomment-1792376003
  define: {
    "define.amd": "false",
  },
  // Code splitting didn't work initially because it tried to load from a local
  // relative path ./chunk.js
  // splitting: true,
});
