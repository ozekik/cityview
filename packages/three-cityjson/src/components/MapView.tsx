import { mapDistance, type Viewport } from "../layers/viewport";
import { bounds, type MapViewState, type CameraProps } from "./camera";
import { useEffect, useState, useRef } from "react";
import Map, { type MapRef, NavigationControl } from "react-map-gl/maplibre";
import { Canvas } from "react-three-map/maplibre";
import "maplibre-gl/dist/maplibre-gl.css";
import CityScene, { type ViewProps } from "./CityScene";
import { useModels } from "./useModels";

const MAP_STYLES = {
  light: "https://basemaps.cartocdn.com/gl/positron-gl-style/style.json",
  dark: "https://basemaps.cartocdn.com/gl/dark-matter-gl-style/style.json",
};

export default function MapView({
  layers,
  onStatus,
  theme = "dark",
  mapStyle = "dark",
  initialViewState,
  navigation,
  onViewStateChange,
  ...props
}: ViewProps & CameraProps<MapViewState> & { mapStyle?: string }) {
  const [viewport, setViewport] = useState<Viewport>({
    distance: 0,
    bounds: undefined,
  });
  const { models, origin } = useModels(
    layers,
    onStatus,
    "geographic",
    viewport,
  );
  const tile = layers.find((layer) => layer.bounds)?.bounds;
  const anchor =
    initialViewState ??
    (tile
      ? {
          longitude: (tile[0] + tile[2]) / 2,
          latitude: (tile[1] + tile[3]) / 2,
          zoom: 13,
          pitch: 40,
          bearing: 0,
        }
      : undefined);
  const [map, setMap] = useState<MapRef | null>(null);
  useEffect(() => {
    if (!map) return;
    const update = () => {
      const b = map.getBounds();
      setViewport({
        bounds: [b.getWest(), b.getSouth(), b.getEast(), b.getNorth()],
        distance: mapDistance(
          map.getCenter().lat,
          map.getZoom(),
          map.getContainer().clientHeight,
          map.getVerticalFieldOfView(),
        ),
      });
    };
    update();
    map.on("moveend", update);
    map.on("resize", update);
    return () => {
      map.off("moveend", update);
      map.off("resize", update);
    };
  }, [map]);
  const last = useRef(-1);
  useEffect(() => {
    if (!map) return;
    const seq = navigation?.seq ?? 0;
    if (seq === last.current) return;
    if (navigation?.action === "fit" || navigation?.action === "focus") {
      if (!origin) return;
      const box = bounds(
        models,
        origin,
        "map",
        navigation.action === "focus" ? navigation : undefined,
      );
      if (!box) return;
      map.fitBounds(
        [
          [box.min.x, box.min.y],
          [box.max.x, box.max.y],
        ],
        { padding: 32, maxZoom: 20, duration: 0 },
      );
    } else if (navigation?.action === "fly") {
      const { latitude, longitude, zoom, pitch, bearing } = navigation;
      map.flyTo({
        center: [longitude, latitude],
        zoom: zoom ?? map.getZoom(),
        pitch: pitch ?? map.getPitch(),
        bearing: bearing ?? map.getBearing(),
      });
    } else {
      if (!anchor && !origin) return;
      const state = anchor ?? {
        latitude: origin![0],
        longitude: origin![1],
        zoom: 13,
        pitch: 40,
        bearing: 0,
      };
      if (!anchor && !navigation?.action) {
        // Keep any zoom, pitch and bearing changes made during the initial load.
        map.setCenter([state.longitude, state.latitude]);
      } else {
        map.jumpTo({ ...state, center: [state.longitude, state.latitude] });
        onViewStateChange?.(state);
      }
    }
    last.current = seq;
  }, [map, origin, models, anchor, navigation, onViewStateChange]);

  return (
    <Map
      ref={setMap}
      onMoveEnd={({
        viewState: { latitude, longitude, zoom, bearing, pitch },
      }) => onViewStateChange?.({ latitude, longitude, zoom, bearing, pitch })}
      initialViewState={
        anchor ?? {
          latitude: 0,
          longitude: 0,
          zoom: 13,
          pitch: 40,
        }
      }
      maxPitch={85}
      mapStyle={
        mapStyle === "light" || mapStyle === "dark"
          ? MAP_STYLES[mapStyle]
          : mapStyle
      }
      cursor="default"
      boxZoom={false}
      doubleClickZoom={false}
      canvasContextAttributes={{ antialias: true }}
      style={{
        width: "100%",
        height: "100%",
      }}
    >
      <Canvas latitude={0} longitude={0} flat={true}>
        <CityScene
          map
          models={models}
          origin={origin}
          theme={theme}
          {...props}
        />
      </Canvas>
      <NavigationControl />
    </Map>
  );
}
