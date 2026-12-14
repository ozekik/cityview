import { createRender, useModelState, useModel } from "@anywidget/react";
import { useCallback, useMemo } from "react";

import root from "react-shadow";

import {
  CityJSONLayer,
  type CityObjectEvent,
  type LayerStatus,
  type ObjectRef,
  MapView,
  VirtualView,
} from "three-cityjson";

import "maplibre-gl/dist/maplibre-gl.css";

export type SerializedLayer = {
  id?: string | null;
  data: string | object | null;
  format?: "cityjson" | "cityjsonseq" | null;
  type?: string;
  getFillColor?: string | null;
};

export function deserializeLayer({
  id,
  type,
  data,
  format,
  getFillColor,
}: SerializedLayer) {
  if (type && type !== "CityJSONLayer")
    throw new Error(`Unsupported layer: ${type}`);
  const layer = new CityJSONLayer(data, format ?? undefined);
  layer.id = id ?? undefined;
  layer.getFillColor = getFillColor ?? undefined;
  return layer;
}

export function WidgetView() {
  const model = useModel();
  const [selected, setSelected] =
    useModelState<ObjectRef[]>("selected_objects");
  const [mode] = useModelState<string>("mode");

  const [system] = useModelState<"geographic" | "local">("coordinate_system");
  const [width] = useModelState<number | string>("width");
  const [height] = useModelState<number | string>("height");

  const [theme] = useModelState<"light" | "dark">("theme");
  const [mapStyle] = useModelState<string>("map_style");

  const [_layers] = useModelState<SerializedLayer[]>("_layers");
  const [, setStatus] = useModelState<LayerStatus>("layer_status");
  const [, setClick] = useModelState<Record<string, unknown> | null>("click");

  const layers = useMemo(() => _layers.map(deserializeLayer), [_layers]);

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
      style={{
        width: Number.isFinite(width) ? `${width}px` : width,
        height: Number.isFinite(height) ? `${height}px` : height,
      }}
    >
      {mode === "map" ? (
        <MapView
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
