import { loadSource, type MeshRequest } from "./source";
self.onmessage = async ({ data }: MessageEvent<MeshRequest>) => {
  try {
    const result = await loadSource(data);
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
