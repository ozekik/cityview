import { Earcut } from "three/src/extras/Earcut.js";
import type { Point3D } from "../types/CityJSON";

// Drop the dominant axis of Newell's normal. Orient the plane to preserve winding.
function projection(ring: number[], vertices: Point3D[]) {
  let x = 0,
    y = 0,
    z = 0;
  let a = vertices[ring[ring.length - 1]];
  for (const index of ring) {
    const b = vertices[index];
    x += (a[1] - b[1]) * (a[2] + b[2]);
    y += (a[2] - b[2]) * (a[0] + b[0]);
    z += (a[0] - b[0]) * (a[1] + b[1]);
    a = b;
  }
  const max = Math.max(Math.abs(x), Math.abs(y), Math.abs(z));
  if (!max) return;
  if (max === Math.abs(x)) return x > 0 ? [1, 2] : [2, 1];
  if (max === Math.abs(y)) return y > 0 ? [2, 0] : [0, 2];
  return z > 0 ? [0, 1] : [1, 0];
}

export function appendSurface(
  rings: number[][],
  vertices: Point3D[],
  positions: number[],
  indices: number[],
) {
  if (!rings[0] || rings[0].length < 3) return;
  const axes = projection(rings[0], vertices);
  if (!axes) return;
  const base = positions.length / 3;
  const holes: number[] = [];
  const plane: number[] = [];
  for (const ring of rings) {
    if (ring.length < 3) continue;
    if (plane.length) holes.push(plane.length / 2);
    for (const index of ring) {
      const vertex = vertices[index];
      plane.push(vertex[axes[0]], vertex[axes[1]]);
      positions.push(vertex[0], vertex[1], vertex[2]);
    }
  }
  for (const index of Earcut.triangulate(plane, holes, 2))
    indices.push(base + index);
}
