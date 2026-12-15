# Changelog

## 0.3.2

### Changes

- `MapView` now fits visible layers on initial load and reset unless
  `initial_view_state` is set.

## 0.3.1

### Fixes

- Apply the styles bundled with `three-cityjson` inside the widget's shadow
  DOM so MapLibre controls render correctly without affecting the notebook page.

### Documentation

- Add a Sphinx quickstart with executable examples, a Python API reference,
  and live preview support.

## 0.3.0

### Compatibility

- CityView now requires Python 3.11 or later. Projects on Python 3.9 or 3.10
  can pin `cityview<0.3`.
- Existing notebooks can still assign `view.layers` and call `view.update()`.
  Recreate existing widgets after upgrading so the Python and JavaScript
  components use the same layer protocol.
- `api_keys` and custom `map_provider` values are deprecated. Pass a style URL
  to `map_style` instead.

### Rendering and interaction

- Load CityJSON and CityJSONSeq in workers, stream remote features, and select
  tiles and levels of detail by viewport and camera distance.
- Keep layers aligned when adding or replacing data. Apply CityJSON transforms
  and preserve fractional levels of detail.
- Update layer styles, visibility, order and selection independently. Color
  objects by categorical or continuous attributes.
- Set the initial camera, fit the scene, focus on an object, or animate a move.
  Panning and zooming share a target to prevent tilt during a drag.
- Use geographic coordinates or local coordinates in metres in the virtual view.

### Development

- Python development and builds now use uv. See the [development guide](README.md#development).
