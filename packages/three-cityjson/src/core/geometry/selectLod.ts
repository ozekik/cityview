import type { Geometry } from "../types/CityJSON";

export function selectHighestLod(
  geometries: Geometry[] = [],
  limit = Infinity,
) {
  const result: Geometry[] = [];
  let highest = -Infinity;
  for (const geometry of geometries) {
    if (
      ![
        "Solid",
        "MultiSurface",
        "CompositeSurface",
        "MultiSolid",
        "CompositeSolid",
      ].includes(geometry.type)
    )
      continue;
    const value = geometry.lod;
    if (
      typeof value !== "number" &&
      !(typeof value === "string" && value.trim())
    )
      continue;
    const lod = Number(value);
    if (!Number.isFinite(lod) || lod < 0) continue;
    // Prefer the best available level below the limit, otherwise the coarsest.
    if (
      result.length &&
      (highest <= limit ? lod > limit || lod < highest : lod > highest)
    )
      continue;
    if (lod !== highest) result.length = 0;
    highest = lod;
    result.push(geometry);
  }
  return result;
}
