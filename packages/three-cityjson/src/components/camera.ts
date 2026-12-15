import { Box3, Vector3 } from "three";
import { offset, toLngLat, type CoordinateSystem, type Point3D } from "../core";
import type { CityJSONLayer } from "../layers/CityJSONLayer";
import type { Model } from "./useModels";
import type { ObjectRef } from "./selection";

export type MapViewState = {
  latitude: number;
  longitude: number;
  zoom: number;
  pitch: number;
  bearing: number;
};
export type VirtualViewState = { position: Point3D; target: Point3D };
export type Navigation<T> = { seq: number } & (
  | { action: "fit" | "reset" }
  | ({ action: "focus" } & ObjectRef)
  | ({ action: "fly" } & (T extends MapViewState
      ? Pick<MapViewState, "latitude" | "longitude"> & Partial<MapViewState>
      : T))
);
export type CameraProps<T> = {
  initialViewState?: T;
  navigation?: Navigation<T>;
  onViewStateChange?: (state: T) => void;
};

export function bounds(
  models: Model[],
  origin: Point3D,
  system: CoordinateSystem | "map",
  focus?: ObjectRef,
) {
  const box = new Box3();
  for (const { result, layer, layerId } of models) {
    if (!layer.visible || (focus && focus.layerId !== layerId)) continue;
    const translation =
      system === "map"
        ? null
        : new Vector3(...offset(result.origin, origin, system));
    for (const geometry of result.geometries) {
      if (focus && geometry.userData.id !== focus.objectId) continue;
      if (!geometry.boundingBox) geometry.computeBoundingBox();
      const b = geometry.boundingBox!;
      if (translation) box.union(b.clone().translate(translation));
      else
        for (const point of [b.min, b.max]) {
          const [lon, lat] = toLngLat(point.x, point.z, result.origin);
          box.expandByPoint(new Vector3(lon, lat, 0));
        }
    }
  }
  return box.isEmpty() ? undefined : box;
}

export function initialMapBounds(layers: CityJSONLayer[], models: Model[]) {
  const box = new Box3();
  for (const layer of layers) {
    if (!layer.visible || !layer.bounds) continue;
    const [west, south, east, north] = layer.bounds;
    box.expandByPoint(new Vector3(west, south, 0));
    box.expandByPoint(new Vector3(east, north, 0));
  }
  const unbounded = models.filter(({ layer }) => !layer.bounds);
  if (unbounded.length) {
    const loaded = bounds(unbounded, unbounded[0].result.origin, "map");
    if (loaded) box.union(loaded);
  }
  return box.isEmpty() ? undefined : box;
}
