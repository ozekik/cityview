import MeshWorker from "./core/mesh.worker?worker&inline";
import { parseMeshes, type MeshCollection } from "./core";
import type { Request } from "./core/mesh.worker";

export async function parseAsync(
  input: Request,
  signal: AbortSignal,
): Promise<MeshCollection> {
  signal.throwIfAborted();
  const fallback = () => parseMeshes(input.text, input.format, input.system);
  if (typeof Worker === "undefined") return fallback();
  let worker: Worker;
  try {
    worker = new MeshWorker({ name: "cityjson-mesh" });
  } catch {
    return fallback();
  }
  let abort: () => void = () => {};
  try {
    return await new Promise<MeshCollection>((resolve, reject) => {
      abort = () => reject(signal.reason);
      signal.addEventListener("abort", abort, { once: true });
      worker.onmessage = ({ data }) => {
        if (data.error !== undefined) reject(new Error(data.error));
        else resolve(data.result);
      };
      worker.onerror = (event) => {
        event.preventDefault();
        // A notebook CSP may block the inline worker after construction.
        try {
          resolve(fallback());
        } catch (error) {
          reject(error);
        }
      };
      worker.onmessageerror = () =>
        reject(new Error("Could not decode mesh data"));
      worker.postMessage(input);
    });
  } finally {
    signal.removeEventListener("abort", abort);
    worker.terminate();
  }
}
