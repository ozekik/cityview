import type { Geometry } from "../types/CityJSON";

export function selectHighestLod(geometries: Geometry[] = []) {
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
    if (!Number.isFinite(lod) || lod < 0 || lod < highest) continue;
    if (lod > highest) result.length = 0;
    highest = lod;
    result.push(geometry);
  }
  return result;
}
