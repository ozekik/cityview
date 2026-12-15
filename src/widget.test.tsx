import { act, render, waitFor } from "@testing-library/react";
import React from "react";
import {
  afterEach,
  beforeEach,
  describe,
  expect,
  it,
  type MockInstance,
  vi,
} from "vitest";

import * as threeCityjson from "three-cityjson";
import { BufferGeometry } from "three";
import { WidgetView, deserializeLayer } from "./widget";

vi.mock("three-cityjson", async () => {
  const { CityJSONLayer } =
    await import("../packages/three-cityjson/src/layers/CityJSONLayer");
  return { CityJSONLayer, MapView: vi.fn(), VirtualView: vi.fn() };
});

vi.mock("@anywidget/react", () => {
  const state = new Map<string, [any, (value: any) => void]>();

  const createSetter = (key: string) => {
    const setter = vi.fn((next: any) => {
      state.set(key, [next, setter]);
    });
    return setter;
  };

  return {
    useModel: () => ({ send: vi.fn() }),
    createRender: (factory: any) => {
      return factory;
    },
    useModelState: (key: string) => {
      if (!state.has(key)) {
        throw new Error(`model state for "${key}" not initialised`);
      }
      return state.get(key)!;
    },
    __setModelState: (
      key: string,
      value: any,
      setter?: (value: any) => void,
    ) => {
      const finalSetter = setter ?? createSetter(key);
      state.set(key, [value, finalSetter]);
      return finalSetter;
    },
    __clearModelState: () => {
      state.clear();
    },
  };
});

let mapViewSpy: MockInstance<typeof threeCityjson.MapView>;
let virtualViewSpy: MockInstance<typeof threeCityjson.VirtualView>;

declare module "@anywidget/react" {
  export function __setModelState(
    key: string,
    value: any,
    setter?: (value: any) => void,
  ): (value: any) => void;
  export function __clearModelState(): void;
}

const initialiseDefaults = async (
  mode: "map" | "virtual",
  layersPayload: any[],
) => {
  const anywidget = await import("@anywidget/react");
  const setModelState = (anywidget as any).__setModelState as (
    key: string,
    value: any,
    setter?: (value: any) => void,
  ) => (value: any) => void;
  const clearModelState = (anywidget as any).__clearModelState as () => void;

  clearModelState();

  setModelState("layer_status", {});
  setModelState("selected_objects", []);
  setModelState("_revision", 0);
  setModelState("mode", mode);
  setModelState("initial_view_state", null);
  setModelState("_navigation", {});
  setModelState("view_state", {});
  setModelState("coordinate_system", "geographic");
  setModelState("width", "100%");
  setModelState("height", 500);
  setModelState("theme", mode === "map" ? "dark" : "light");
  setModelState("map_style", "dark");
  setModelState("_layers", layersPayload);
  setModelState("click", null, vi.fn());
};

describe("widget helpers", () => {
  it("drops nullish values before instantiating CityJSONLayer", async () => {
    const serialized = {
      type: "CityJSONLayer",
      data: { key: "value" },
      format: null,
      getFillColor: null,
    };

    const instance = deserializeLayer(serialized);

    expect(instance).toBeInstanceOf(threeCityjson.CityJSONLayer);
    expect((instance as threeCityjson.CityJSONLayer).data).toEqual({
      key: "value",
    });
    expect((instance as threeCityjson.CityJSONLayer).format).toBe("cityjson");
  });

  it("supports overriding layer format", () => {
    const serialized = {
      type: "CityJSONLayer",
      data: "value",
      format: "cityjsonseq" as const,
    };

    const instance = deserializeLayer(serialized);

    expect(instance).toBeInstanceOf(threeCityjson.CityJSONLayer);
    expect((instance as threeCityjson.CityJSONLayer).format).toBe(
      "cityjsonseq",
    );
  });
});

describe("WidgetView", () => {
  beforeEach(() => {
    vi.clearAllMocks();
    mapViewSpy = vi.spyOn(threeCityjson, "MapView").mockImplementation(() => {
      return React.createElement("div", { "data-testid": "map-view" });
    });
    virtualViewSpy = vi
      .spyOn(threeCityjson, "VirtualView")
      .mockImplementation(() => {
        return React.createElement("div", { "data-testid": "virtual-view" });
      });
  });

  afterEach(async () => {
    const anywidget = await import("@anywidget/react");
    const clearModelState = (anywidget as any).__clearModelState as () => void;
    clearModelState();
    vi.restoreAllMocks();
  });

  it("renders MapView when mode is map", async () => {
    await initialiseDefaults("map", [
      {
        type: "CityJSONLayer",
        data: "demo-data",
        format: "cityjsonseq",
      },
    ]);

    const { container } = render(<WidgetView />);

    await waitFor(() => {
      expect(mapViewSpy).toHaveBeenCalled();
    });

    const shadow = container.firstElementChild?.shadowRoot;
    expect(shadow?.querySelector("style")?.textContent).toContain(".maplibregl-map");
    expect(container.querySelector("style")).toBeNull();
    expect(virtualViewSpy).not.toHaveBeenCalled();
    const lastCall = mapViewSpy.mock.lastCall![0];
    expect(lastCall.layers).toHaveLength(1);
    expect(lastCall.theme).toBe("dark");
    expect(lastCall.mapStyle).toBe("dark");
  });

  it("renders VirtualView when mode is virtual", async () => {
    await initialiseDefaults("virtual", [
      {
        type: "CityJSONLayer",
        data: "demo-data",
        format: "cityjson",
      },
    ]);

    render(<WidgetView />);

    await waitFor(() => {
      expect(virtualViewSpy).toHaveBeenCalled();
    });

    expect(mapViewSpy).not.toHaveBeenCalled();
    const lastCall = virtualViewSpy.mock.lastCall![0];
    expect(lastCall.layers).toHaveLength(1);
    expect(lastCall.theme).toBe("light");
  });

  it("commits selected click payloads to the model", async () => {
    await initialiseDefaults("map", [
      {
        type: "CityJSONLayer",
        data: "demo-data",
        format: "cityjson",
      },
    ]);

    const anywidget = await import("@anywidget/react");
    const setModelState = (anywidget as any).__setModelState as (
      key: string,
      value: any,
      setter?: (value: any) => void,
    ) => (value: any) => void;

    const clickSetter = vi.fn();
    setModelState("click", null, clickSetter);

    render(<WidgetView />);

    await waitFor(() => {
      expect(mapViewSpy).toHaveBeenCalled();
    });

    const lastCall = mapViewSpy.mock.lastCall![0];

    const geometry = new BufferGeometry();
    geometry.userData = { selected: true, identifier: "feature-1" };
    // Only the widget's click payload is relevant; no WebGL event is emitted here.
    const event = {
      geometries: [geometry],
      batchId: 4,
      geometryId: 0,
    } satisfies Pick<
      threeCityjson.CityObjectEvent<MouseEvent>,
      "geometries" | "batchId" | "geometryId"
    >;

    await act(async () => {
      lastCall.onClick?.(event as threeCityjson.CityObjectEvent<MouseEvent>);
      lastCall.onClick?.({
        ...event,
        geometryId: undefined,
      } as threeCityjson.CityObjectEvent<MouseEvent>);
    });

    expect(clickSetter).toHaveBeenCalledExactlyOnceWith({
      identifier: "feature-1",
    });
    expect(geometry.userData.selected).toBe(true);
  });
});

it("restores the shared Python payload and accepts an empty layer", async () => {
  const { default: payload } = await import("../tests/layer.json");
  if (payload.format !== "cityjson")
    throw new Error("Expected CityJSON fixture");
  const layer = deserializeLayer({ ...payload, format: payload.format });
  expect(layer).toMatchObject(payload);
  expect(deserializeLayer({ data: null }).data).toBeNull();
  expect(() => deserializeLayer({ type: "unknown", data: "" })).toThrow(
    /Unsupported/,
  );
});

it("combines only the referenced source and style slots", async () => {
  const { readLayer } = await import("./widget");
  const get = vi.fn((key: string) =>
    key === "_source_3"
      ? { data: "large", format: "cityjsonseq" }
      : { visible: false, opacity: 0.4 },
  );
  const layer = readLayer({ id: "a", slot: 3, type: "CityJSONLayer" }, get);
  expect(layer).toMatchObject({
    id: "a",
    data: "large",
    visible: false,
    opacity: 0.4,
    format: "cityjsonseq",
  });
  expect(get.mock.calls).toEqual([["_source_3"], ["_style_3"]]);
});
