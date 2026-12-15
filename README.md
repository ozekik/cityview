# CityView

[![PyPI](https://img.shields.io/pypi/v/cityview.svg)](https://pypi.org/project/cityview/)
[![npm](https://img.shields.io/npm/v/three-cityjson)](https://www.npmjs.com/package/three-cityjson)

CityJSON loader and renderer for [Three.js](https://threejs.org/), [React-three-fiber](https://github.com/pmndrs/react-three-fiber), and [Jupyter Notebook / JupyterLab](https://jupyter.org/).

Supports [CityJSON format](https://www.cityjson.org/) and [CityJSONSeq format](https://www.cityjson.org/cityjsonseq/).

## Installation

Python 3.11 or later

```bash
pip install cityview
```

For JavaScript / TypeScript, see [three-cityjson](https://github.com/ozekik/cityview/tree/master/packages/three-cityjson).

## Usage

Load the [sample file](https://github.com/ozekik/cityview/blob/master/packages/three-cityjson/public/sample/daiba_sta.city.jsonl) in Jupyter Notebook or JupyterLab.

```python
from pathlib import Path
import cityview as cv

data = Path("daiba_sta.city.jsonl").read_text()
buildings = cv.CityJSONLayer("buildings", data=data, format="cityjsonseq")
```

Use `format="cityjson"` for a CityJSON file.

### VirtualView

```python
view = cv.VirtualView(layers=[buildings], theme="light")
view
```

![VirtualView](https://raw.githubusercontent.com/ozekik/cityview/master/assets/virtualview-light-sshot_01.png)

### MapView

```python
view = cv.MapView(layers=[buildings], theme="dark")
view
```

![MapView](https://raw.githubusercontent.com/ozekik/cityview/master/assets/mapview-dark-sshot_01.png)

### Layer styles

```python
with view.batch_update():
    buildings.opacity = 0.85
    buildings.fill_color = cv.ContinuousColor(
        field="measured_height", domain=(0, 100), palette="viridis"
    )
```

Use `cv.CategoricalColor` for categories or a hex color for a single color.
Assign a new list to `view.layers` to replace layers. Call `view.update()`
after editing a list or dictionary in place.

### Selection and camera controls

```python
view.on_click(lambda obj: print(obj["id"]))
view.fit_bounds()
```

Click a building to select it. Use `view.selected_objects` to get the selection
and `view.clear_selection()` to clear it.

```python
view.fly_to(latitude=35.629, longitude=139.776, zoom=16)
```

Use `view.view_state` to get the current camera position and
`view.reset_camera()` to restore the initial view.

### Coordinates

The default coordinate order is latitude, longitude, height.
For local coordinates (east, north, height in metres), use
`cv.VirtualView(coordinate_system="local")`.

### Remote tiles

```python
tile = cv.CityJSONLayer(
    url="/files/tiles/daiba.city.jsonl",
    format="cityjsonseq",
    bounds=(139.76, 35.61, 139.79, 35.64),
    lod_by_distance={500: 2, 2000: 1},
)
view = cv.MapView(layers=[tile])
view
```

MapView loads the tile when its bounds (west, south, east, north) intersect
the viewport. The example limits the level of detail to 2 from 500 m and
1 from 2,000 m. Check `view.layer_status` for loading errors.

### TypeScript

Use `three-cityjson/core` to parse CityJSON or CityJSONSeq without a viewer.

```ts
import { parseMeshes } from "three-cityjson/core";

const { origin, meshes } = parseMeshes(text, "cityjsonseq");
```

## Development

```bash
uv sync --locked
pnpm install --frozen-lockfile
pnpm run build
uv run --locked --isolated jupyter lab
```

Run `pnpm run build` after changing the frontend.

## Documentation

Build the Sphinx documentation from the repository root with Python 3.13
or later. The build executes the notebook examples using the bundled sample.

```bash
uv run --locked --group docs task docs-build
```

Open `docs/_build/html/index.html` or run `uv run --group docs task docs-open` on macOS.

For live reload at http://127.0.0.1:8000, run:

```bash
uv run --locked --group docs task docs-watch
```

To rebuild and publish to the `gh-pages` branch, run `uv run --group docs task docs-deploy`.

## Roadmap

- [ ] Online viewer

## License

MIT
