# CityView

[![PyPI](https://img.shields.io/pypi/v/cityview.svg)](https://pypi.org/project/cityview/)
[![npm](https://img.shields.io/npm/v/three-cityjson)](https://www.npmjs.com/package/three-cityjson)

CityJSON loader and renderer for [Three.js](https://threejs.org/), [React-three-fiber](https://github.com/pmndrs/react-three-fiber), and [Jupyter Notebook / JupyterLab](https://jupyter.org/).

Supports [CityJSON format](https://www.cityjson.org/) and [CityJSONSeq format](https://www.cityjson.org/cityjsonseq/).

## Contents

- [Packages](#packages)
- [Installation](#installation)
- [Development](#development)
- [Usage](#usage)
- [Roadmap](#roadmap)
- [License](#license)

## Packages

|  Package Name  | Description | Registry |
|----------------|-------------|------------|
| [cityview](https://github.com/ozekik/cityview) (top-level package) | Python package | [![PyPI](https://img.shields.io/pypi/v/cityview.svg)](https://pypi.org/project/cityview/) |
| [three-cityjson](https://github.com/ozekik/cityview/tree/master/packages/three-cityjson) | JavaScript / TypeScript package | [![npm](https://img.shields.io/npm/v/three-cityjson)](https://www.npmjs.com/package/three-cityjson) |

## Installation

```bash
pip install cityview
```

## Development

Use Python 3.11 or later, uv, Node.js and pnpm. From the repository root:

```bash
uv sync --locked
pnpm install --frozen-lockfile
pnpm run typecheck
pnpm test
pnpm run build
uv run --locked pytest
uv build
```

The default environment includes JupyterLab and the test dependencies.
Run `uv run --locked --isolated jupyter lab` to start JupyterLab outside the
Node.js module scope of this repository. After changing the
frontend, rebuild the widget before packaging so the wheel includes the
updated JavaScript and CSS. Commit `uv.lock` with Python dependency changes.

## Usage

### Basic usage

#### VirtualView

```python
import cityview as cv

view = cv.VirtualView(theme="light")

with open("./packages/three-cityjson/public/sample/daiba_sta.city.jsonl", "r") as f:
    data = f.read()

view.layers = [
    cv.CityJSONLayer(data=data, format="cityjsonseq")
]

view.update()

view
```

![VirtualView](./assets/virtualview-light-sshot_01.png)

#### MapView

```python
import cityview as cv

view = cv.MapView(theme="dark")

with open("./packages/three-cityjson/public/sample/daiba_sta.city.jsonl", "r") as f:
    data = f.read()

view.layers = [
    cv.CityJSONLayer(data=data, format="cityjsonseq")
]

view.update()

view
```

![VirtualView](./assets/mapview-dark-sshot_01.png)

### Layer updates and colors

Assign a new list to `view.layers` or pass layers at construction. CityView
synchronizes changes to data, styles, visibility and order separately. Use
`view.update()` after editing a dictionary or a list in place. Layer IDs must
be unique. An unnamed layer keeps its generated `layer_id` across reordering.

```python
buildings = cv.CityJSONLayer("buildings", data=data, format="cityjsonseq")
view = cv.MapView(
    layers=[buildings],
    initial_view_state=cv.MapViewState(
        latitude=35.629, longitude=139.776, zoom=16, pitch=60, bearing=30
    ),
)

with view.batch_update():
    buildings.visible = True
    buildings.opacity = 0.85
    buildings.fill_color = cv.ContinuousColor(
        field="measured_height", domain=(0, 100), palette="viridis"
    )

view
```

Continuous scales clamp numeric values to the domain. Use `"viridis"` or
supply a sequence of two or more colors. For discrete values, use a category map.

```python
buildings.fill_color = cv.CategoricalColor(
    field="usage", colors={"住宅": "#66bb6a", "商業施設": "#ef5350"}, default="#cccccc"
)
```

Fixed colors accept hex and named colors. You can also use `"attributes.color"`.
The legacy `get_fill_color` and simple `item => item.color` attribute lookups
remain supported. The renderer never evaluates arbitrary JavaScript expressions.
Missing or invalid colors fall back to the supplied default or the theme.

### Selection and navigation

```python
view.on_click(lambda obj: print(obj["layerId"], obj["id"]))
view.observe(lambda change: print(change["new"]), names="selected_objects")
view.select("bldg_123", layer="buildings")  # Substitute an ID from your data.
view.clear_selection()

view.fit_bounds()
view.focus("bldg_123", layer="buildings")
view.fly_to(latitude=35.68, longitude=139.76, zoom=15)
view.reset_camera()
```

Run navigation commands individually. `view.view_state` reflects the camera
after movement ends. `view.selected_objects` holds references with `layerId`
and `objectId`. Selection survives mesh replacement. Click handlers run for
both selection and deselection. The `click` trait retains the last object.

With no initial state, the map centers on the first nonempty layer or the
first tile's bounds. Use `map_style` for a custom style URL. Legacy
`api_keys` and custom `map_provider` values are deprecated.

### Coordinates

Geographic coordinates default to latitude, longitude, height. CityView applies
the document or sequence header's scale and translation before projection.
EPSG 4326, 4979, 4612, 6667 and 6668 use latitude first. OGC CRS84 and CRS84h
use longitude first. For other systems, reproject before displaying on a map.

For planar data use `VirtualView(coordinate_system="local")` with east, north,
height in metres. All layers must share a coordinate frame. This mode bypasses
geographic projection. Virtual camera position and target use scene coordinates
(east, up, south) in metres relative to the horizontal scene origin.

```python
scene = cv.VirtualView(
    layers=[buildings],
    initial_view_state=cv.VirtualViewState(position=(0, 800, 600), target=(0, 0, 0)),
)
scene.fly_to(position=(100, 400, 300))
```

### Large datasets and remote tiles

Use `data` for inline CityJSON text, a CityJSON dictionary or CityJSONSeq text
with a header. Use `url` instead for browser-accessible data. Cross-origin URLs
require CORS. Remote sequences are parsed one feature at a time, anchored at
the first nonempty feature. The layer appears once the stream completes.

For spatially partitioned data, create one layer per tile. MapView requests
bounded layers only while they intersect the viewport. Bounds are
`(west, south, east, north)` in degrees. VirtualView ignores map bounds.

```python
tile = cv.CityJSONLayer(
    "daiba",
    url="/files/tiles/daiba.city.jsonl",
    format="cityjsonseq",
    bounds=(139.76, 35.61, 139.79, 35.64),
    lod_by_distance={500: 2, 2000: 1},
)
tiles = cv.MapView(layers=[tile])
```

By default each object uses its highest supported LoD. At a camera-to-target
distance of 500 metres the example caps LoD at 2, and from 2,000 metres at 1.
The coarsest available level is used when all levels exceed the cap. MapView
estimates distance from zoom, latitude, viewport height and field of view.
Crossing a threshold rebuilds affected layers and may fetch remote data again.

Inspect `view.layer_status` for per-layer `loading`, `ready`, `empty`, `outside`
or `error` states. Fix the source or call `view.update()` to retry failed layers.
An inline worker parses and triangulates each loaded source. Environments
without worker support fall back to the main thread.

### TypeScript

Import `three-cityjson/style.css` when using the map component. For geometry
without React, WebGL or Three.js, use the standalone core.

```ts
import { parseMeshes } from "three-cityjson/core";

const { origin, meshes } = parseMeshes(text, "cityjsonseq", "geographic");
```

Each mesh contains object metadata and typed arrays for positions, normals,
UVs and indices. The main package also exports `parseAsync` with an AbortSignal
and the Three.js `CityJSONLoader`. If using `CityJSONLayer.getUrl()`, call
`layer.dispose()` when finished with the generated URL.

## Roadmap

- [ ] Online viewer

## License

MIT
