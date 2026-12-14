import { layerPolicy, type Viewport } from "../layers/viewport";
import type { CoordinateSystem } from "../core";
import { useEffect, useRef, useState } from "react";
import { toThree } from "../three/toThree";
import { parseAsync } from "../parseAsync";
import type { Result } from "../CityJSONLoader";
import type { CityJSONLayer } from "../layers/CityJSONLayer";
import { inferFormat } from "../core/parser/cityjson";
import type { Point3D } from "../core/types/CityJSON";

type Source = Pick<CityJSONLayer, "id" | "url" | "format"> & {
  text?: string;
  maxLod?: number;
  system: CoordinateSystem;
};

export type Model = {
  key: number;
  layerId: string;
  result: Result;
  layer: CityJSONLayer;
  source: Source;
};
export type LayerStatus = Record<
  string,
  | { status: "loading" | "ready" | "empty" | "outside" }
  | { status: "error"; message: string }
>;
type Scene = { models: Model[]; origin?: Point3D };

async function load(layer: Source, signal: AbortSignal) {
  const { text, format, system, url } = layer;
  const input = url
    ? {
        url: new URL(url, document.baseURI).href,
        format: inferFormat(url, format),
        system,
      }
    : { text: text ?? "", format, system };
  const data = await parseAsync({ ...input, maxLod: layer.maxLod }, signal);
  signal.throwIfAborted();
  return toThree(data);
}

function release(model: Model) {
  for (const geometry of model.result.geometries) geometry.dispose();
}

export function useModels(
  layers: CityJSONLayer[],
  onStatus?: (status: LayerStatus) => void,
  system: CoordinateSystem = "geographic",
  viewport?: Viewport,
) {
  // Only restart loading when a layer crosses a tile or LoD boundary.
  const policyKey = JSON.stringify(
    layers.map((layer) => (viewport ? layerPolicy(layer, viewport) : null)),
  );
  const [scene, setScene] = useState<Scene>({ models: [] });

  const current = useRef<Model[]>([]);
  const serial = useRef(0);

  useEffect(() => {
    const policy: ("outside" | number | null)[] = JSON.parse(policyKey);
    const controller = new AbortController();
    const { signal } = controller;
    const unused = new Set(current.current);
    const pending = new Set<Model>();
    const ids = layers.map((layer, i) => layer.id ?? String(i));
    const status: LayerStatus = Object.fromEntries(
      ids.map((id) => [id, { status: "loading" }]),
    );
    onStatus?.({ ...status });
    const tasks = layers.map(async (layer, index) => {
      const layerId = ids[index];
      const maxLod = policy[index] ?? undefined;
      if (maxLod === "outside") return;
      if (!layer.url && !layer.data) return undefined;
      const { id, data, url, format } = layer;
      const text = url
        ? undefined
        : typeof data === "string"
          ? data
          : JSON.stringify(data);
      const source = { maxLod, system, id, text, url, format };
      for (const model of unused) {
        const previous = model.source;
        if (
          maxLod === previous.maxLod &&
          system === previous.system &&
          id === previous.id &&
          text === previous.text &&
          url === previous.url &&
          format === previous.format
        ) {
          unused.delete(model);
          return { ...model, layer, layerId };
        }
      }
      const result = await load(source, signal);
      const model = { layer, layerId, source, result, key: ++serial.current };
      if (signal.aborted) release(model);
      else pending.add(model);
      return model;
    });

    // Keep layer order independent of network timing and publish one coherent scene.
    Promise.allSettled(tasks).then((results) => {
      if (signal.aborted) return;
      const models: Model[] = [];
      results.forEach((result, index) => {
        const id = ids[index];
        if (result.status === "rejected") {
          status[id] = {
            status: "error",
            message: String(result.reason?.message ?? result.reason),
          };
        } else {
          if (result.value) models.push(result.value);
          status[id] = {
            status:
              policy[index] === "outside"
                ? "outside"
                : result.value?.result.geometries.length
                  ? "ready"
                  : "empty",
          };
        }
      });
      pending.clear();
      unused.forEach(release);
      current.current = models;
      const visible = models.filter((model) => model.result.geometries.length);
      setScene((previous) => ({
        models: visible,
        origin: previous.origin ?? visible[0]?.result.origin,
      }));
      onStatus?.({ ...status });
    });
    return () => {
      controller.abort();
      pending.forEach(release);
    };
  }, [layers, onStatus, system, policyKey]);

  useEffect(
    () => () => {
      current.current.forEach(release);
      current.current = [];
    },
    [],
  );

  return scene;
}
