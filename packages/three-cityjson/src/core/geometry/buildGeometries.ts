import type { CityJSON, Geometry, Point3D } from "../types/CityJSON";
import { selectHighestLod } from "./selectLod";
import { appendSurface } from "./triangulate";

function* surfaces(geometry: Geometry): Generator<number[][]> {
  switch (geometry.type) {
    case "MultiSurface":
    case "CompositeSurface":
      yield* geometry.boundaries;
      break;
    case "Solid":
      for (const shell of geometry.boundaries) yield* shell;
      break;
    case "MultiSolid":
    case "CompositeSolid":
      for (const solid of geometry.boundaries) {
        for (const shell of solid) yield* shell;
      }
      break;
  }
}

export type MeshData = {
  positions: Float32Array;
  normals: Float32Array;
  indices: Uint32Array;
  uv: Float32Array;
  object: { id: string; type: string; attributes?: Record<string, unknown> };
};

export function buildGeometries(
  objects: CityJSON["CityObjects"],
  vertices: Point3D[],
  projectedOrigin: Point3D,
  maxLod?: number,
) {
  const geometries: MeshData[] = [];
  for (const [id, object] of Object.entries(objects)) {
    const positions: number[] = [];
    const faces: number[] = [];
    for (const geometry of selectHighestLod(object.geometry, maxLod)) {
      for (const surface of surfaces(geometry)) {
        appendSurface(surface, vertices, positions, faces);
      }
    }
    if (!faces.length) continue;
    const uv = new Float32Array((positions.length / 3) * 2);
    for (let i = 0, j = 0; i < positions.length; i += 3) {
      uv[j++] = positions[i];
      uv[j++] = positions[i + 1];
      positions[i] -= projectedOrigin[0];
      positions[i + 2] -= projectedOrigin[2];
    }
    const normals = new Float32Array(positions.length);
    for (let i = 0; i < faces.length; i += 3) {
      const a = 3 * faces[i],
        b = 3 * faces[i + 1],
        c = 3 * faces[i + 2];
      const ux = positions[b] - positions[a],
        uy = positions[b + 1] - positions[a + 1],
        uz = positions[b + 2] - positions[a + 2];
      const vx = positions[c] - positions[a],
        vy = positions[c + 1] - positions[a + 1],
        vz = positions[c + 2] - positions[a + 2];
      for (const j of [a, b, c]) {
        normals[j] += uy * vz - uz * vy;
        normals[j + 1] += uz * vx - ux * vz;
        normals[j + 2] += ux * vy - uy * vx;
      }
    }
    for (let i = 0; i < normals.length; i += 3) {
      const length =
        Math.hypot(normals[i], normals[i + 1], normals[i + 2]) || 1;
      for (let j = i; j < i + 3; j++) normals[j] /= length;
    }
    geometries.push({
      positions: new Float32Array(positions),
      indices: new Uint32Array(faces),
      normals,
      uv,
      object: { id, type: object.type, attributes: object.attributes },
    });
  }
  return geometries;
}
