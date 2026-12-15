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
type Scene = { waitingForBounds?: boolean; models: Model[]; origin?: Point3D; system?: CoordinateSystem };

type Resource = {
  key: number;
  source: Source;
  controller: AbortController;
  promise: Promise<Result>;
  result?: Result;
};

function matches(a: Source, b: Source) {
  return (
    a.id === b.id &&
    a.text === b.text &&
    a.url === b.url &&
    a.format === b.format &&
    a.system === b.system &&
    a.maxLod === b.maxLod
  );
}

function acquire(source: Source, key: number): Resource {
  const controller = new AbortController();
  const promise = load(source, controller.signal);
  const resource: Resource = { source, key, promise, controller };
  promise.then(
    (result) => {
      if (controller.signal.aborted) dispose(result);
      else resource.result = result;
    },
    () => {},
  );
  return resource;
}

function dispose(result: Result) {
  for (const geometry of result.geometries) geometry.dispose();
}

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

function release(model: Resource) {
  model.controller.abort();
  if (model.result) dispose(model.result);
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

  const current = useRef<Resource[]>([]);
  const serial = useRef(0);

  useEffect(() => {
    const policy: ("outside" | number | null)[] = JSON.parse(policyKey);
    let active = true;
    const unused = new Set(current.current);
    const resources: Resource[] = [];
    const ids = layers.map((layer, i) => layer.id ?? String(i));
    const status: LayerStatus = Object.create(null);
    const ready = new Map<number, Model>();
    function publish() {
      if (!active) return;
      const visible = Array.from(ready.entries())
        .sort(([a], [b]) => a - b)
        .map(([, model]) => model);
      // The first nonempty input establishes the origin even when requests finish out of order.
      const first = ids.find((id) =>
        ["ready", "loading"].includes(status[id].status),
      );
      const origin =
        first !== undefined && status[first].status === "ready"
          ? visible[0]?.result.origin
          : undefined;
      setScene((previous) => ({
        models: visible,
        waitingForBounds: layers.some(
          (layer, i) =>
            layer.visible && !layer.bounds && status[ids[i]].status === "loading",
        ),
        system,
        origin:
          previous.system === system ? (previous.origin ?? origin) : origin,
      }));
      onStatus?.({ ...status });
    }
    layers.forEach((layer, index) => {
      const layerId = ids[index];
      const maxLod = policy[index] ?? undefined;
      if (maxLod === "outside" || (!layer.data && !layer.url)) {
        status[layerId] = {
          status: maxLod === "outside" ? "outside" : "empty",
        };
        return;
      }
      const { id, data, url, format } = layer;
      try {
        const text = url
          ? undefined
          : typeof data === "string"
            ? data
            : JSON.stringify(data);
        const source = { maxLod, system, id, text, url, format };
        const entry =
          Array.from(unused).find((candidate) =>
            matches(candidate.source, source),
          ) ?? acquire(source, ++serial.current);
        unused.delete(entry);
        resources.push(entry);
        const accept = (result: Result) => {
          if (result.geometries.length) {
            ready.set(index, {
              layer,
              layerId,
              source,
              result,
              key: entry.key,
            });
            status[layerId] = { status: "ready" };
          } else status[layerId] = { status: "empty" };
        };
        if (entry.result) accept(entry.result);
        else {
          status[layerId] = { status: "loading" };
          entry.promise.then(
            (result) => {
              if (!active) return;
              accept(result);
              publish();
            },
            (reason) => {
              if (!active) return;
              status[layerId] = {
                status: "error",
                message: String(reason?.message ?? reason),
              };
              current.current = current.current.filter(
                (item) => item !== entry,
              );
              publish();
            },
          );
        }
      } catch (error) {
        status[layerId] = { status: "error", message: String(error) };
      }
    });
    current.current = resources;
    unused.forEach(release);
    publish();
    return () => {
      active = false;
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
