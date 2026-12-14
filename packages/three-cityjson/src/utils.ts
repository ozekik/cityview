import type { Point3D } from "./types/CityJSON";

export function getCentroid(vertices: Point3D[]): Point3D {
  if (!vertices.length) return [0, 0, 0];
  let x = 0,
    y = 0,
    z = 0;
  for (const point of vertices) {
    x += point[0];
    y += point[1];
    z += point[2];
  }
  return [x / vertices.length, y / vertices.length, z / vertices.length];
}
