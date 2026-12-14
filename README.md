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

Pass layers at construction or assign `view.layers` and call `view.update()`.
The first nonempty layer sets the initial center. Updating or reordering layers
keeps the camera in place. Give layers distinct, stable IDs to preserve selection
when layers have identical content.

```python
layer = cv.CityJSONLayer(
    "buildings", data=data, format="cityjsonseq", get_fill_color="#336699"
)
view = cv.MapView(layers=[layer])
layer.get_fill_color = "attributes.color"
view.update()
```

The widget payload contains `type` (CityJSONLayer), `id`, `format`, `data`,
and `getFillColor`. A null data value skips the layer. CityJSON accepts text or
a dictionary. CityJSONSeq accepts text with a header. Fill colors accept hex
colors, named colors, or an attribute lookup such as `attributes.color`.
Simple `item => item.color` lookups are supported without executing JavaScript.
Missing or invalid colors fall back to the theme.

Vertices default to latitude, longitude, height. The loader applies the document
or sequence header's scale and translation before projection. EPSG 4326, 4979,
4612, 6667 and 6668 use latitude first. OGC CRS84 and CRS84h use longitude
first. Reproject unsupported coordinate systems before loading.
Use `map_style` for a custom style URL. The legacy `api_keys` and custom
`map_provider` options are deprecated.

TypeScript clients using `CityJSONLayer.getUrl()` should call `layer.dispose()`
when finished with the generated URL. The views parse in-memory data directly.

### Handling click events

```python
import cityview as cv

view = cv.VirtualView(theme="light")

with open("./packages/three-cityjson/public/sample/daiba_sta.city.jsonl", "r") as f:
    data = f.read()

def handler(change):
    print(change["new"])

view.observe(handler, names="click")

view.layers = [
    cv.CityJSONLayer(data=data, format="cityjsonseq")
]

view.update()

view
```


## Roadmap

- [ ] Online viewer

## License

MIT
