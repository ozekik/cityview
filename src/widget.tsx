import { createRender, useModelState, useModel } from "@anywidget/react";
import { useCallback, useMemo } from "react";

import root from "react-shadow";

import {
  CityJSONLayer,
  type CityObjectEvent,
  type LayerStatus,
  type FillColor,
  type Navigation,
  type MapViewState,
  type VirtualViewState,
  type ObjectRef,
  MapView,
  VirtualView,
} from "three-cityjson";

import cityviewCss from "three-cityjson/style.css?raw";

export type SerializedLayer = {
  url?: string;
  bounds?: [number, number, number, number];
  lodByDistance?: [number, number][];
  id?: string | null;
  data: string | object | null;
  format?: "cityjson" | "cityjsonseq" | null;
  type?: string;
  visible?: boolean;
  opacity?: number;
  getFillColor?: FillColor | null;
};

export function deserializeLayer({
  id,
  url,
  bounds,
  lodByDistance,
  type,
  data,
  format,
  getFillColor,
  visible,
  opacity,
}: SerializedLayer) {
  if (type && type !== "CityJSONLayer")
    throw new Error(`Unsupported layer: ${type}`);
  const layer = new CityJSONLayer(data, format ?? undefined);
  layer.visible = visible ?? true;
  layer.opacity = opacity ?? 1;
  layer.url = url;
  layer.bounds = bounds;
  layer.lodByDistance = lodByDistance;
  layer.id = id ?? undefined;
  layer.getFillColor = getFillColor ?? undefined;
  return layer;
}

type LayerDescriptor =
  SerializedLayer | { id: string; slot: number; type: string };
export function readLayer(
  item: LayerDescriptor,
  get: (key: string) => unknown,
) {
  if (!("slot" in item)) return deserializeLayer(item);
  const source = get(`_source_${item.slot}`) as SerializedLayer;
  const style = get(`_style_${item.slot}`) as Partial<SerializedLayer>;
  return deserializeLayer({ ...item, ...source, ...style });
}

export function WidgetView() {
  const model = useModel();
  const [selected, setSelected] =
    useModelState<ObjectRef[]>("selected_objects");
  const [mode] = useModelState<string>("mode");

  const [initial] = useModelState<MapViewState | VirtualViewState | null>(
    "initial_view_state",
  );
  const [navigation] =
    useModelState<Navigation<MapViewState | VirtualViewState>>("_navigation");
  const [, setViewState] = useModelState<MapViewState | VirtualViewState>(
    "view_state",
  );
  const [system] = useModelState<"geographic" | "local">("coordinate_system");
  const [width] = useModelState<number | string>("width");
  const [height] = useModelState<number | string>("height");

  const [theme] = useModelState<"light" | "dark">("theme");
  const [mapStyle] = useModelState<string>("map_style");

  const [revision] = useModelState<number>("_revision");
  const [_layers] = useModelState<LayerDescriptor[]>("_layers");
  const [, setStatus] = useModelState<LayerStatus>("layer_status");
  const [, setClick] = useModelState<Record<string, unknown> | null>("click");

  const layers = useMemo(
    () => _layers.map((item) => readLayer(item, (key) => model.get(key))),
    [_layers, revision, model],
  );

  const handleObjectClick = useCallback(
    (ev: CityObjectEvent<MouseEvent>) => {
      const geometryId = ev.geometryId ?? ev.batchId;
      if (geometryId === undefined) return;
      const value = ev.geometries[geometryId]?.userData;
      if (!value) return;
      const cityObject = { ...value };
      delete cityObject.selected;
      if (ev.layerId !== undefined) cityObject.layerId = ev.layerId;
      setClick(cityObject);
      model.send({ event: "click", object: cityObject, selected: ev.selected });
    },
    [setClick, model],
  );

  return (
    <root.div
      className="cityview-widget"
      style={{
        width: Number.isFinite(width) ? `${width}px` : width,
        height: Number.isFinite(height) ? `${height}px` : height,
      }}
    >
      <style>{cityviewCss}</style>
      {mode === "map" ? (
        <MapView
          initialViewState={(initial as MapViewState) ?? undefined}
          navigation={navigation as Navigation<MapViewState>}
          onViewStateChange={setViewState}
          layers={layers}
          selectedObjects={selected}
          onSelectionChange={setSelected}
          onStatus={setStatus}
          theme={theme}
          mapStyle={mapStyle}
          onClick={handleObjectClick}
        />
      ) : (
        <VirtualView
          initialViewState={(initial as VirtualViewState) ?? undefined}
          navigation={navigation as Navigation<VirtualViewState>}
          onViewStateChange={setViewState}
          coordinateSystem={system}
          layers={layers}
          selectedObjects={selected}
          onSelectionChange={setSelected}
          onStatus={setStatus}
          theme={theme}
          onClick={handleObjectClick}
        />
      )}
    </root.div>
  );
}

const render = createRender(() => {
  return <WidgetView />;
});

export default { render };
