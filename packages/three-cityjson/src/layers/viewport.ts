import type { CityJSONLayer } from "./CityJSONLayer";

export type Bounds = [number, number, number, number];
export type Viewport = { bounds?: Bounds; distance: number };

export function intersects(
  [west, south, east, north]: Bounds,
  [left, bottom, right, top]: Bounds,
) {
  if (north < bottom || south > top) return false;
  // MapLibre can report longitudes on either side of the antimeridian.
  const wrap = 360 * Math.ceil((left - east) / 360);
  return west + wrap <= right;
}

export function layerPolicy(layer: CityJSONLayer, view: Viewport) {
  if (
    "bounds" in view &&
    layer.bounds &&
    (!view.bounds || !intersects(layer.bounds, view.bounds))
  )
    return "outside";
  let maxLod: number | undefined;
  let threshold = -1;
  for (const [distance, lod] of layer.lodByDistance ?? []) {
    if (view.distance >= distance && distance > threshold) {
      threshold = distance;
      maxLod = lod;
    }
  }
  return maxLod;
}

export function mapDistance(
  latitude: number,
  zoom: number,
  height: number,
  fov: number,
) {
  const metresPerPixel =
    (2 * Math.PI * 6371008.8 * Math.cos((latitude * Math.PI) / 180)) /
    (512 * 2 ** zoom);
  return (height * metresPerPixel) / (2 * Math.tan((fov * Math.PI) / 360));
}
