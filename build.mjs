// Derived from https://github.com/developmentseed/lonboard/blob/main/build.mjs (MIT)
// build.js
import { fileURLToPath } from "node:url";
import esbuild from "esbuild";

// Match Vite's inline worker import for single-file anywidget builds.
const worker = await esbuild.build({
  entryPoints: ["./packages/three-cityjson/src/core/mesh.worker.ts"],
  bundle: true,
  minify: true,
  write: false,
  target: "es2020",
  format: "iife",
});
await esbuild.build({
  plugins: [
    {
      name: "inline-worker",
      setup(build) {
        build.onResolve({ filter: /mesh\.worker\?worker&inline$/ }, (args) => ({
          path: args.path,
          namespace: "worker",
        }));
        build.onLoad({ filter: /.*/, namespace: "worker" }, () => ({
          contents: `
        export default class MeshWorker extends Worker {
          constructor(options) {
            const url=URL.createObjectURL(new Blob([${JSON.stringify(worker.outputFiles[0].text)}],{type:"text/javascript"}));
            try { super(url,options); } finally { URL.revokeObjectURL(url); }
          }
        }
      `,
        }));
      },
    },
  ],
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
