#!/usr/bin/env bash
set -euo pipefail
root=$PWD
work=$(mktemp -d)
trap 'rm -rf "$work"' EXIT

pnpm run build
git diff --exit-code --stat -- cityview/static
pnpm -F three-cityjson build
npm pack ./packages/three-cityjson --pack-destination "$work" --silent
uv build --out-dir "$work"
cp -R tests "$work/"
cd "$work"
echo '{"private":true,"type":"module"}' > package.json
npm install --ignore-scripts --no-audit --no-fund ./three-cityjson-*.tgz
node --input-type=module <<'JS'
import { parseMeshes } from "three-cityjson/core";
import { CityJSONLoader } from "three-cityjson";
import { createRequire } from "node:module";
const require = createRequire(import.meta.url);
require.resolve("three-cityjson/style.css");
for (const parse of [parseMeshes, require("three-cityjson/core").parseMeshes]) {
  parse('{"vertices":[],"CityObjects":{}}', "cityjson");
}
for (const Loader of [CityJSONLoader, require("three-cityjson").CityJSONLoader]) {
  new Loader().parse('{"vertices":[],"CityObjects":{}}');
}
JS
echo 'import { parseMeshes } from "three-cityjson/core"; parseMeshes("{}", "cityjson"); import { CityJSONLoader } from "three-cityjson"; new CityJSONLoader().parse("{}");' > consumer.ts
"$root/node_modules/.bin/tsc" --strict --module esnext --moduleResolution bundler --noEmit --skipLibCheck consumer.ts

uv venv
uv pip install ./cityview-*.whl pytest
.venv/bin/python -c 'import cityview; assert cityview.MapView()._esm and cityview.VirtualView()._css'
.venv/bin/python -m pytest -q
