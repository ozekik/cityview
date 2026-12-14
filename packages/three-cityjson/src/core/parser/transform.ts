import type { CoordinateSystem } from "../coordinates";
import type { Point3D } from "../types/CityJSON";

export type Header = {
  transform?: { scale: Point3D; translate: Point3D };
  metadata?: { referenceSystem?: string };
};

export function decoder(
  { transform, metadata }: Header,
  system: CoordinateSystem,
) {
  const crs = metadata?.referenceSystem;
  const swap = !!crs && /CRS84h?\/?$/i.test(crs);
  if (
    system === "geographic" &&
    crs &&
    !swap &&
    !/(?:^|[:/])(4326|4979|6668|6667|4612)\/?$/.test(crs)
  ) {
    throw new Error(`Unsupported coordinate reference system: ${crs}`);
  }
  const { scale, translate } = transform ?? {
    scale: [1, 1, 1],
    translate: [0, 0, 0],
  };
  if (
    ![scale, translate].every(
      (v) => Array.isArray(v) && v.length === 3 && v.every(Number.isFinite),
    )
  ) {
    throw new Error("Invalid CityJSON transform");
  }
  return ([x, y, z]: Point3D): Point3D => {
    const a = x * scale[0] + translate[0];
    const b = y * scale[1] + translate[1];
    const height = z * scale[2] + translate[2];
    if (system === "local") {
      if (![a, b, height].every(Number.isFinite))
        throw new RangeError("Invalid local coordinates");
      return [a, b, height];
    }
    const latitude = swap ? b : a;
    const longitude = swap ? a : b;
    if (!(
      Math.abs(latitude) <= 90 &&
      Math.abs(longitude) <= 180 &&
      Number.isFinite(height)
    )) {
      throw new RangeError("Expected geographic CityJSON coordinates");
    }
    return [latitude, longitude, height];
  };
}
