# Changelog

## 0.2.0

- Parse CityJSON and CityJSONSeq without a renderer via `three-cityjson/core`.
  Use `parseAsync` from the main entry point for worker-based parsing.
- Apply vertex transforms and support fractional levels of detail and local
  coordinates in metres.
- Stream remote features, load visible tiles, and choose detail by distance.
- Set layer visibility, opacity and attribute-based colors. Track loading
  status and control selection across layers.
- Configure camera state and navigation in both viewers. Keep the camera
  angle stable during a pan in VirtualView.
- The viewer now uses React 19, React Three Fiber 9 and Three.js r187.
  Import `three-cityjson/style.css` when using the viewer.
