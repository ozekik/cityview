import {
  parseMeshes,
  type MeshCollection,
  type Format,
  type CoordinateSystem,
  type Point3D,
  projections,
} from "./index";
import { decoder } from "./parser/transform";
import { getCentroid } from "./utils";
import { buildGeometries } from "./geometry/buildGeometries";
import type { CityJSON } from "./types/CityJSON";

export type MeshRequest = {
  maxLod?: number;
  format: Format;
  system: CoordinateSystem;
} & ({ text: string } | { url: string });

async function* records(body: ReadableStream<Uint8Array>) {
  const reader = body.getReader();
  const utf8 = new TextDecoder();
  let buffer = "";
  try {
    while (true) {
      const { value, done } = await reader.read();
      if (done) break;
      buffer += utf8.decode(value, { stream: true });
      let start = 0;
      for (
        let end = buffer.indexOf("\n");
        end !== -1;
        end = buffer.indexOf("\n", start)
      ) {
        const line = buffer.slice(start, end).trim();
        if (line) yield JSON.parse(line);
        start = end + 1;
      }
      buffer = buffer.slice(start);
    }
    buffer += utf8.decode();
    if (buffer.trim()) yield JSON.parse(buffer);
  } finally {
    await reader.cancel();
  }
}

// A stream cannot rewind to compute a global centroid. Anchor once and keep
// only the partial line and completed meshes between features.
export async function readStream(
  body: ReadableStream<Uint8Array>,
  system: CoordinateSystem,
  maxLod?: number,
): Promise<MeshCollection> {
  const meshes: MeshCollection["meshes"] = [];
  let origin: Point3D | undefined;
  let decode: ReturnType<typeof decoder> | undefined;
  for await (const row of records(body)) {
    if (!decode) {
      decode = decoder(row, system);
      continue;
    }
    const { CityObjects, vertices } = row as CityJSON;
    if (!vertices.length) continue;
    const points = vertices.map(decode);
    origin ??= getCentroid(points);
    const projected = projections[system](points, origin);
    for (const mesh of buildGeometries(
      CityObjects,
      projected,
      [0, 0, 0],
      maxLod,
    ))
      meshes.push(mesh);
  }
  return { origin: origin ?? [0, 0, 0], meshes };
}

export async function loadSource(input: MeshRequest, signal?: AbortSignal) {
  const { format, system } = input;
  if ("text" in input)
    return parseMeshes(input.text, format, system, undefined, input.maxLod);
  const response = await fetch(input.url, { signal });
  if (!response.ok)
    throw new Error(`CityJSON request failed: ${response.status}`);
  if (format === "cityjsonseq" && response.body)
    return readStream(response.body, system, input.maxLod);
  const text = await response.text();
  signal?.throwIfAborted();
  return parseMeshes(text, format, system, undefined, input.maxLod);
}
