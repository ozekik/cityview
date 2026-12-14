import { BufferAttribute, BufferGeometry, Float32BufferAttribute } from "three";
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

export function buildGeometries(
  objects: CityJSON["CityObjects"],
  vertices: Point3D[],
  projectedOrigin: Point3D,
) {
  const geometries: BufferGeometry[] = [];
  for (const [id, object] of Object.entries(objects)) {
    const positions: number[] = [];
    const faces: number[] = [];
    for (const geometry of selectHighestLod(object.geometry)) {
      for (const surface of surfaces(geometry)) {
        appendSurface(surface, vertices, positions, faces);
      }
    }
    if (!faces.length) continue;
    const geometry = new BufferGeometry();

    geometry.setIndex(faces);

    const uv = new Float32Array((positions.length / 3) * 2);
    for (let i = 0, j = 0; i < positions.length; i += 3) {
      uv[j++] = positions[i];
      uv[j++] = positions[i + 1];
      positions[i] -= projectedOrigin[0];
      positions[i + 2] -= projectedOrigin[2];
    }
    geometry.setAttribute("position", new Float32BufferAttribute(positions, 3));
    geometry.computeVertexNormals();
    geometry.setAttribute("uv", new BufferAttribute(uv, 2));
    geometry.userData = {
      id,
      type: object.type,
      attributes: object.attributes,
    };
    geometries.push(geometry);
  }
  return geometries;
}
