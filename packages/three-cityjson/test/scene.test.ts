// MapLibre creates a worker URL on import. jsdom does not run the worker.
vi.hoisted(() => {
  URL.createObjectURL = () => "blob:map-worker";
});
import { renderHook, waitFor, act } from "@testing-library/react";
import { StrictMode } from "react";
import { Color } from "three";
import { afterEach, expect, it, vi } from "vitest";
import { CityJSONLoader } from "../src/CityJSONLoader";
import { CityJSONLayer } from "../src/layers/CityJSONLayer";
import { useModels } from "../src/components/useModels";
import { initialMapBounds } from "../src/components/camera";
import { useBatch } from "../src/components/useBatch";
import { offset } from "../src/core/coordinates";

function text(lon: number) {
  const geometry = [
    { type: "MultiSurface", boundaries: [[[0, 1, 2]]], lod: "1" },
  ];
  return JSON.stringify({
    vertices: [
      [35, lon, 0],
      [35, lon + 0.001, 0],
      [35.001, lon, 0],
    ],
    CityObjects: { building: { type: "Building", geometry } },
  });
}

afterEach(() => {
  vi.unstubAllGlobals();
  vi.restoreAllMocks();
});

it("keeps independent origins and reuses unchanged models across updates", async () => {
  const west = new CityJSONLayer(text(139));
  const east = new CityJSONLayer(text(139.01));
  const first = renderHook(useModels, {
    initialProps: [west, east],
    wrapper: StrictMode,
  });
  const second = renderHook(useModels, { initialProps: [east] });
  await waitFor(() => expect(first.result.current.models).toHaveLength(2));
  const { models, origin } = first.result.current;
  expect(second.result.current.origin).toEqual(models[1].result.origin);
  expect(offset(models[1].result.origin, origin!)[0]).toBeGreaterThan(800);
  const disposed = vi.spyOn(models[0].result.geometries[0], "dispose");
  const retained = vi.spyOn(models[1].result.geometries[0], "dispose");
  first.rerender([east, new CityJSONLayer(text(140))]);
  await waitFor(() => expect(disposed).toHaveBeenCalledTimes(1));
  expect(first.result.current.models[0].result).toBe(models[1].result);
  expect(first.result.current.origin).toBe(origin);
  expect(retained).not.toHaveBeenCalled();
  first.unmount();
  expect(retained).toHaveBeenCalledTimes(1);
  second.unmount();
});

it("orders remote models by input and cancels obsolete requests", async () => {
  const remote = new CityJSONLayer(null);
  remote.url = "/west.json";
  let finish!: (response: Response) => void;
  const request = vi.fn(
    () =>
      new Promise<Response>((resolve) => {
        finish = resolve;
      }),
  );
  vi.stubGlobal("fetch", request);
  const east = new CityJSONLayer(text(139.01));
  const view = renderHook(useModels, { initialProps: [remote, east] });
  await act(async () => finish(new Response(text(139))));
  expect(view.result.current.origin?.[1]).toBeCloseTo(139, 3);
  view.rerender([]);
  await waitFor(() => expect(view.result.current.models).toHaveLength(0));
  view.rerender([remote]);
  view.rerender([east]);
  await act(async () => finish(new Response(text(140))));
  expect(view.result.current.models[0].layer).toBe(east);
  view.unmount();
});

it("rebuilds same-sized batches and retains selection through theme changes", () => {
  const loader = new CityJSONLoader();
  const model = loader.parse(text(139));
  const colors = { default: "#ff0000", select: "#00ff00" };
  let selected = new Set<string>();
  const hook = renderHook(
    ({ data, palette }) => useBatch(data, palette, undefined, selected),
    {
      initialProps: { data: model, palette: colors },
      wrapper: StrictMode,
    },
  );
  const mesh = hook.result.current!;
  const dispose = vi.spyOn(mesh, "dispose");
  const color = new Color();
  mesh.getColorAt(0, color);
  expect(color.getHexString()).toBe("ff0000");
  selected = new Set(["building"]);
  hook.rerender({ data: model, palette: { ...colors, select: "#0000ff" } });
  expect(hook.result.current).toBe(mesh);
  mesh.getColorAt(0, color);
  expect(color.getHexString()).toBe("0000ff");
  hook.rerender({ data: loader.parse(text(140)), palette: colors });
  expect(dispose).toHaveBeenCalledTimes(1);
  const replacement = hook.result.current!;
  expect(replacement).not.toBe(mesh);
  replacement.getColorAt(0, color);
  expect(color.getHexString()).toBe("00ff00");
  expect(model.geometries[0].userData).not.toHaveProperty("selected");
  const cleanup = vi.spyOn(replacement.geometry, "dispose");
  hook.unmount();
  expect(cleanup).toHaveBeenCalledTimes(1);
});

it("revokes only owned URLs and never includes the format fragment", () => {
  const revokeObjectURL = vi.fn();
  vi.stubGlobal("URL", {
    createObjectURL: vi.fn(() => "blob:1"),
    revokeObjectURL,
  });
  const layer = new CityJSONLayer("demo", "cityjsonseq");
  expect(layer.getUrl()).toBe("blob:1#format=seq");
  expect(layer.getUrl()).toBe("blob:1#format=seq");
  layer.dispose();
  layer.url = "https://example.org/data";
  layer.dispose();
  expect(revokeObjectURL).toHaveBeenCalledExactlyOnceWith("blob:1");
});

it("uses literal and attribute colors without executing expressions", async () => {
  const { objectColor } = await import("../src/layers/styles");
  const data = { attributes: { color: "#336699" } };
  const palette = { default: "#000000", select: "#ffffff" };
  for (const fill of ["#336699", "attributes.color", "item => item.color"]) {
    expect(objectColor(data, palette, fill).getHexString()).toBe("336699");
  }
  expect(objectColor(data, palette, "item => alert()").getHexString()).toBe(
    "000000",
  );
});

it("matches serialized snapshots across reordering and detects nested data changes", async () => {
  const a = new CityJSONLayer(JSON.parse(text(139)));
  const b = new CityJSONLayer(text(140));
  a.id = "a";
  const view = renderHook(useModels, { initialProps: [a, b] });
  await waitFor(() => expect(view.result.current.models).toHaveLength(2));
  const [first, second] = view.result.current.models;
  const updated = new CityJSONLayer(JSON.parse(text(139)));
  updated.id = "a";
  updated.getFillColor = "red";
  view.rerender([b, updated]);
  await waitFor(() =>
    expect(view.result.current.models[1].layer).toBe(updated),
  );
  expect(view.result.current.models.map((m) => m.key)).toEqual([
    second.key,
    first.key,
  ]);
  const data = updated.data as { vertices: number[][] };
  data.vertices[0][2] = 100;
  view.rerender([b, updated]);
  await waitFor(() =>
    expect(view.result.current.models[1].key).not.toBe(first.key),
  );
  expect(view.result.current.models[1].result.origin[2]).toBeCloseTo(100 / 3);
  view.unmount();
});

it("isolates malformed layers and recovers when corrected", async () => {
  const valid = new CityJSONLayer(text(139));
  valid.id = "valid";
  const invalid = new CityJSONLayer("{");
  invalid.id = "broken";
  const report = vi.fn();
  const view = renderHook(
    (layers: CityJSONLayer[]) => useModels(layers, report),
    { initialProps: [valid, invalid] },
  );
  expect(report).toHaveBeenCalledWith({
    valid: { status: "loading" },
    broken: { status: "loading" },
  });
  await waitFor(() => expect(view.result.current.models).toHaveLength(1));
  expect(report).toHaveBeenLastCalledWith({
    valid: { status: "ready" },
    broken: { status: "error", message: expect.any(String) },
  });
  const kept = view.result.current.models[0].result;
  invalid.data = text(140);
  view.rerender([valid, invalid]);
  await waitFor(() => expect(view.result.current.models).toHaveLength(2));
  expect(view.result.current.models[0].result).toBe(kept);
  expect(report).toHaveBeenLastCalledWith({
    valid: { status: "ready" },
    broken: { status: "ready" },
  });
  view.unmount();
});

it("toggles independent references for duplicate object IDs", async () => {
  const { toggleSelection } = await import("../src/components/selection");
  const a = { layerId: "a", objectId: "house" },
    b = { ...a, layerId: "b" };
  expect(toggleSelection([a], b)).toEqual([a, b]);
  expect(toggleSelection([a, b], a)).toEqual([b]);
});

it("fits visible objects across map anchors and respects focus", async () => {
  const { bounds } = await import("../src/components/camera");
  const west = new CityJSONLayer(text(139)),
    east = new CityJSONLayer(text(140));
  west.id = "w";
  east.id = "e";
  const view = renderHook(useModels, { initialProps: [west, east] });
  await waitFor(() => expect(view.result.current.models).toHaveLength(2));
  const { models, origin } = view.result.current;
  const all = bounds(models, origin!, "map")!;
  expect(all.min.x).toBeCloseTo(139, 6);
  expect(all.max.x).toBeCloseTo(140.001, 6);
  expect(
    bounds(models, origin!, "map", { layerId: "e", objectId: "building" })!.min
      .x,
  ).toBeCloseTo(140, 6);
  east.visible = false;
  expect(bounds(models, origin!, "geographic")!.max.x).toBeLessThan(100);
  view.unmount();
});

it("maps categories and clamps continuous palettes in sRGB", async () => {
  const { objectColor } = await import("../src/layers/styles");
  const colors = { default: "red", select: "yellow" };
  const scale = {
    type: "continuous" as const,
    domain: [0, 10] as [number, number],
    field: "height",
    palette: ["#000000", "#ffffff"],
  };
  const color = (height: unknown) =>
    objectColor({ attributes: { height } }, colors, scale).getHexString();
  expect([color(-1), color(5), color(15), color(null)]).toEqual([
    "000000",
    "808080",
    "ffffff",
    "ff0000",
  ]);
  expect(
    objectColor({ attributes: { usage: "住宅" } }, colors, {
      type: "categorical",
      field: "usage",
      colors: { 住宅: "green" },
    }).getHexString(),
  ).toBe("008000");
  expect(
    objectColor({ attributes: { height: 10 } }, colors, {
      ...scale,
      palette: "viridis",
    }).getHexString(),
  ).toBe("fde725");
});

it("loads only intersecting tiles and switches meshes at distance thresholds", async () => {
  const tile = new CityJSONLayer(null);
  tile.url = "/tile.city.jsonl";
  tile.id = "tile";
  tile.bounds = [138, 34, 140, 36];
  tile.lodByDistance = [
    [500, 1],
    [2000, 0],
  ];
  const report = vi.fn();
  const feature = JSON.parse(text(139));
  const building = feature.CityObjects.building;
  building.geometry.push({
    ...building.geometry[0],
    lod: 2,
    boundaries: [[[0, 1, 2]], [[0, 1, 2]]],
  });
  const request = vi.fn(
    async () => new Response("{}\n" + JSON.stringify(feature)),
  );
  vi.stubGlobal("fetch", request);
  const layers = [tile];
  const view = renderHook(
    ({ distance, lon }) =>
      useModels(layers, report, "geographic", {
        distance,
        bounds: [lon, 35, lon + 1, 36],
      }),
    { initialProps: { lon: 130, distance: 100 } },
  );
  await waitFor(() =>
    expect(report).toHaveBeenLastCalledWith({ tile: { status: "outside" } }),
  );
  expect(request).not.toHaveBeenCalled();
  view.rerender({ lon: 139, distance: 100 });
  await waitFor(() =>
    expect(view.result.current.models[0]?.result.indexCount).toBe(6),
  );
  view.rerender({ lon: 139, distance: 150 });
  expect(request).toHaveBeenCalledTimes(1);
  view.rerender({ lon: 139, distance: 700 });
  await waitFor(() =>
    expect(view.result.current.models[0]?.result.indexCount).toBe(3),
  );
  view.rerender({ lon: 139, distance: 2500 });
  await waitFor(() =>
    expect(view.result.current.models[0]?.source.maxLod).toBe(0),
  );
  expect(view.result.current.models[0].result.indexCount).toBe(3);
  view.unmount();
});

it("shows ready layers and shares pending requests during style updates", async () => {
  const a = new CityJSONLayer(text(139));
  const b = new CityJSONLayer(null);
  b.url = "/slow.json";
  let finish!: (response: Response) => void;
  const fetch = vi.fn(
    () =>
      new Promise<Response>((resolve) => {
        finish = resolve;
      }),
  );
  vi.stubGlobal("fetch", fetch);
  const view = renderHook(useModels, { initialProps: [a, b] });
  await waitFor(() => expect(view.result.current.models).toHaveLength(1));
  a.opacity = 0.5;
  view.rerender([a, b]);
  expect(fetch).toHaveBeenCalledTimes(1);
  await act(async () => finish(new Response(text(140))));
  expect(view.result.current.models).toHaveLength(2);
  view.unmount();
});

it("fits visible geometry and declared tiles before tile loading", async () => {
  const model = new CityJSONLayer(text(139));
  const tile = new CityJSONLayer(null);
  tile.bounds = [140, 36, 141, 37];
  const hidden = new CityJSONLayer(null);
  hidden.bounds = [0, 0, 1, 1];
  hidden.visible = false;
  const layers = [model, tile, hidden];
  const { result } = renderHook(useModels, { initialProps: layers });
  await waitFor(() => expect(result.current.models).toHaveLength(1));
  expect(result.current.waitingForBounds).toBe(false);
  const box = initialMapBounds(layers, result.current.models)!;
  expect(box.min.x).toBeCloseTo(139);
  expect(box.min.y).toBeCloseTo(35);
  expect(box.max.toArray()).toEqual([141, 37, 0]);
  expect(initialMapBounds([hidden], [])).toBeUndefined();
});
