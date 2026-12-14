# three-cityjson

[![npm](https://img.shields.io/npm/v/three-cityjson)](https://www.npmjs.com/package/three-cityjson)

CityJSON loader and viewer for [Three.js](https://threejs.org/) and [React-three-fiber](https://github.com/pmndrs/react-three-fiber)

## Contents

- [Installation](#installation)
- [Usage](#usage)
  - [Standalone parser](#standalone-parser)
  - [Loader](#loader)
  - [Viewer](#viewer)
- [License](#license)

## Installation

```bash
npm install three-cityjson
```

## Usage

### Standalone parser

Use the core entry point in Node.js or a worker to build mesh data without
loading the React viewer. Pass the file contents as a string.

```javascript
import { readFile } from "node:fs/promises";
import { parseMeshes } from "three-cityjson/core";

const text = await readFile("buildings.city.jsonl", "utf8");
const { origin, meshes } = parseMeshes(text, "cityjsonseq");
```

Use `"cityjson"` for a single document. For local coordinates in metres,
pass `"local"` as the third argument.

### Loader

#### Three.js

```javascript
import { CityJSONLoader } from "three-cityjson";

const loader = new CityJSONLoader();
loader.load("path/to/yourfile.city.json", (cityjson) => {
  // Do something with the CityJSON object
});
```

#### React-three-fiber

```javascript
import { CityJSONLoader } from "three-cityjson";
import { useLoader } from "@react-three/fiber";

export default function Component() {
  const {
    geometries,
    vertexCount,
    indexCount,
    origin: modelOrigin,
  } = useLoader(CityJSONLoader, "path/to/yourfile.city.json");

  return <></>;
}
```

### Viewer

Give the viewer a container with a height. This example loads a CityJSONSeq
file from the application’s public directory.

```jsx
import { CityJSONLayer, VirtualView } from "three-cityjson";
import "three-cityjson/style.css";

const buildings = new CityJSONLayer(null, "cityjsonseq");
buildings.id = "buildings";
buildings.url = "/buildings.city.jsonl";
const layers = [buildings];

export default function Scene() {
  return (
    <div style={{ height: 500 }}>
      <VirtualView layers={layers} onStatus={console.log} />
    </div>
  );
}
```

Use `MapView` for geographic data over a basemap. Both views accept
`onSelectionChange` and `onViewStateChange` callbacks.

## License

MIT
