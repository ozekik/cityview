import type { Point3D } from "../types/CityJSON";

export type CoordinateSystem = "geographic" | "local";
export type Project = (vertices: Point3D[], origin: Point3D) => Point3D[];

const radians = Math.PI / 180;
const radius = 6371008.8;
const mercatorY = (latitude: number) =>
  Math.asinh(Math.tan(latitude * radians));

// Local east/up/south coordinates, in metres at the reference latitude.
export const geographic: Project = (vertices, [lat, lon]) => {
  const scale = radius * Math.cos(lat * radians);
  const y = mercatorY(lat);
  return vertices.map(([latitude, longitude, height]) => [
    (longitude - lon) * radians * scale,
    height,
    (y - mercatorY(latitude)) * scale,
  ]);
};
export const local: Project = (vertices, [east, north]) =>
  vertices.map(([x, y, z]) => [x - east, z, north - y]);

export const projections = { geographic, local };
export function offset(
  point: Point3D,
  origin: Point3D,
  system: CoordinateSystem = "geographic",
) {
  return projections[system]([[point[0], point[1], 0]], origin)[0];
}

export function toLngLat(
  x: number,
  z: number,
  [lat, lon]: Point3D,
): [number, number] {
  const scale = radius * Math.cos(lat * radians);
  return [
    lon + x / scale / radians,
    Math.atan(Math.sinh(mercatorY(lat) - z / scale)) / radians,
  ];
}
