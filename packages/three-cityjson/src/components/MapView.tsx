import { useEffect, useState } from "react";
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
  ...props
}: ViewProps & { mapStyle?: string }) {
  const { models, origin } = useModels(layers, onStatus);
  const [map, setMap] = useState<MapRef | null>(null);
  useEffect(() => {
    if (origin) map?.setCenter([origin[1], origin[0]]);
  }, [map, origin]);

  return (
    <Map
      ref={setMap}
      initialViewState={{
        latitude: 0,
        longitude: 0,
        zoom: 13,
        pitch: 40,
      }}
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
