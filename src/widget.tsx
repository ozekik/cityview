import { createRender, useModelState } from "@anywidget/react";
import { useCallback, useEffect, useState } from "react";

import root from "react-shadow";

import { CityJSONLayer, type CityObjectEvent, MapView, VirtualView } from "three-cityjson";

import "maplibre-gl/dist/maplibre-gl.css";

type SerializedLayer = {
  data: string | object;
  format?: "cityjson" | "cityjsonseq" | null;
  type?: string;
  getFillColor?: string | null;
};

export function deserializeLayer({ data, format }: SerializedLayer) {
  return new CityJSONLayer(data, format ?? undefined);
}

export function WidgetView() {
  // const [initialViewState] = useModelState<any>("_initial_view_state");
  const [mode] = useModelState<string>("mode");

  const [width] = useModelState<number | string>("width");
  const [height] = useModelState<number | string>("height");

  const [theme] = useModelState<"light" | "dark">("theme");
  const [mapStyle] = useModelState<string>("map_style");

  // const [data] = useModelState<string>("data");
  const [_layers] = useModelState<SerializedLayer[]>("_layers");
  const [, setClick] = useModelState<Record<string, unknown> | null>("click");

  const [layers, updateLayers] = useState<CityJSONLayer[]>([]);

  useEffect(() => {
    const deserializedLayers = _layers.map((layer) => deserializeLayer(layer));
    updateLayers(deserializedLayers);
  }, [_layers]);

  const handleObjectClick = useCallback((ev: CityObjectEvent<MouseEvent>) => {
    const geometryId = ev.geometryId ?? ev.batchId;
    if (geometryId === undefined) return;
    const value = ev.geometries[geometryId]?.userData;
    if (!value?.selected) return;
    const cityObject = { ...value };
    delete cityObject.selected;
    setClick(cityObject);
  }, [setClick]);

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
          theme={theme}
          mapStyle={mapStyle}
          onClick={handleObjectClick}
        />
      ) : (
        <VirtualView
          layers={layers}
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
