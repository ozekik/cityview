// Derived from https://github.com/developmentseed/lonboard/blob/main/build.mjs (MIT)
import esbuild from "esbuild";

await esbuild.build({
  entryPoints: ["./src/widget.tsx"],
  bundle: true,
  // Resolve package exports instead of the editor’s source paths.
  tsconfigRaw: { compilerOptions: { paths: {} } },
  loader: { ".css": "text" },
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

await esbuild.build({
  entryPoints: ["./src/widget.css"],
  bundle: true,
  minify: true,
  outfile: "cityview/static/widget.css",
});
