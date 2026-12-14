import { useEffect, useMemo, useState } from "react";

import { AdaptiveDpr } from "@react-three/drei";
import type { CityObjectEvent } from "./BatchedCityObject3D";
import { useThree } from "@react-three/fiber";
import { DirectionalLight } from "three";

import Map, { type MapRef, NavigationControl } from "react-map-gl/maplibre";
import { Canvas, Coordinates } from "react-three-map/maplibre";

import TooltipCityObject3D from "./TooltipCityObject3D";

import { useModels, type LayerStatus } from "./useModels";

import "maplibre-gl/dist/maplibre-gl.css";
import { CityJSONLayer } from "../layers/CityJSONLayer";
import { themes } from "../themes";

function Lighting() {
  const { camera } = useThree();

  const light = useMemo(() => {
    const light = new DirectionalLight(0xffffff, 0.8);
    light.position.set(0, 20000, 20000);
    return light;
  }, []);

  useEffect(() => {
    camera.add(light);
    return () => {
      camera.remove(light);
    };
  }, [camera, light]);

  return null;
}

const MAP_STYLES = {
  light: "https://basemaps.cartocdn.com/gl/positron-gl-style/style.json",
  dark: "https://basemaps.cartocdn.com/gl/dark-matter-gl-style/style.json",
};

export default function MapView({
  layers,
  onStatus,
  theme: themeName = "dark",
  mapStyle: _mapStyle = "dark",
  onClick,
  children,
}: {
  layers: CityJSONLayer[];
  onStatus?: (status: LayerStatus) => void;
  children?: React.ReactNode;
  theme: "light" | "dark";
  mapStyle?: string;
  onClick?: (ev: CityObjectEvent<MouseEvent>) => void;
}) {
  const { models, origin } = useModels(layers, onStatus);
  const [map, setMap] = useState<MapRef | null>(null);
  useEffect(() => {
    if (origin) map?.setCenter([origin[1], origin[0]]);
  }, [map, origin]);

  const colors = useMemo(() => {
    const theme = themes[themeName];
    return {
      default: theme.primary,
      select: theme.secondary,
    };
  }, [themeName]);

  const mapStyle = useMemo(() => {
    return _mapStyle === "light" || _mapStyle === "dark"
      ? MAP_STYLES[_mapStyle]
      : _mapStyle;
  }, [_mapStyle]);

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
      mapStyle={mapStyle}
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
        <AdaptiveDpr pixelated />
        {models.map(({ key, result, layer }) => (
          <Coordinates
            key={key}
            latitude={result.origin[0]}
            longitude={result.origin[1]}
          >
            <ambientLight intensity={2} />
            <Lighting />
            <TooltipCityObject3D
              model={result}
              colors={colors}
              fill={layer.getFillColor}
              onClick={onClick}
            />
          </Coordinates>
        ))}
        {children && (
          <Coordinates latitude={origin?.[0] ?? 0} longitude={origin?.[1] ?? 0}>
            <ambientLight intensity={2} />
            <Lighting />
            {children}
          </Coordinates>
        )}
      </Canvas>
      <NavigationControl />
    </Map>
  );
}
