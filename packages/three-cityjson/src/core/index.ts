import { buildGeometries, type MeshData } from "./geometry/buildGeometries";
import { readDocument, type Format } from "./parser/cityjson";
import type { Point3D } from "./types/CityJSON";
import { getCentroid } from "./utils";

import {
  projections,
  type Project,
  type CoordinateSystem,
} from "./coordinates";

export type { Point3D, MeshData, Format };
export type MeshCollection = { origin: Point3D; meshes: MeshData[] };
export * from "./coordinates";

export function parseMeshes(
  text: string,
  format: Format,
  system: CoordinateSystem = "geographic",
  project: Project = projections[system],
  maxLod?: number,
): MeshCollection {
  const { decode, features } = readDocument(text, format, system);
  // Decoding is affine, so we can transform the centroid once per feature.
  const origin: Point3D = [0, 0, 0];
  let count = 0;
  for (const { vertices } of features()) {
    if (!vertices.length) continue;
    const center = decode(getCentroid(vertices));
    count++;
    for (let i = 0; i < 3; i++) origin[i] += center[i];
  }
  if (count) for (let i = 0; i < 3; i++) origin[i] /= count;
  const projectedOrigin = project([origin], origin)[0];
  const geometries: MeshData[] = [];
  for (const { vertices, CityObjects } of features()) {
    if (!vertices.length) continue;
    // These arrays belong to the parser, never to the caller.
    for (let i = 0; i < vertices.length; i++) vertices[i] = decode(vertices[i]);
    const projected = project(vertices, origin);
    for (const geometry of buildGeometries(
      CityObjects,
      projected,
      projectedOrigin,
      maxLod,
    )) {
      geometries.push(geometry);
    }
  }
  return { origin, meshes: geometries };
}
