import { parseMeshes, type Format, type CoordinateSystem } from "./index";

export type Request = {
  text: string;
  format: Format;
  system: CoordinateSystem;
};

self.onmessage = ({ data }: MessageEvent<Request>) => {
  try {
    const result = parseMeshes(data.text, data.format, data.system);
    const transfer = result.meshes.flatMap((m) => [
      m.positions.buffer,
      m.normals.buffer,
      m.uv.buffer,
      m.indices.buffer,
    ]);
    self.postMessage({ result }, { transfer });
  } catch (error) {
    self.postMessage({
      error: error instanceof Error ? error.message : String(error),
    });
  }
};
