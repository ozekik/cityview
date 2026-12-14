import { coordsToVector3 } from "react-three-map/maplibre";
import type { Point3D } from "../core/types/CityJSON";

export function offset([latitude, longitude]: Point3D, origin: Point3D) {
  return coordsToVector3(
    { latitude, longitude, altitude: 0 },
    { latitude: origin[0], longitude: origin[1], altitude: 0 },
  );
}
