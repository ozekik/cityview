import { useMemo, type ReactNode } from "react";
import { AdaptiveDpr } from "@react-three/drei";
import { Coordinates } from "react-three-map/maplibre";
import type { CityJSONLayer } from "../layers/CityJSONLayer";
import { offset, type Point3D, type CoordinateSystem } from "../core";
import { themes } from "../themes";
import type { Model, LayerStatus } from "./useModels";
import type { CityObjectEvent } from "./BatchedCityObject3D";
import TooltipCityObject3D from "./TooltipCityObject3D";

export type ViewProps = {
  layers: CityJSONLayer[];
  onStatus?: (status: LayerStatus) => void;
  theme?: "light" | "dark";
  onClick?: (event: CityObjectEvent<MouseEvent>) => void;
  children?: ReactNode;
};

function Lights() {
  return (
    <>
      <ambientLight intensity={2} />
      <directionalLight intensity={0.8} position={[0, 20000, 20000]} />
    </>
  );
}

type SceneProps = Omit<ViewProps, "layers" | "onStatus"> & {
  models: Model[];
  origin?: Point3D;
  map?: boolean;
  coordinateSystem?: CoordinateSystem;
};

export default function CityScene({
  models,
  origin,
  map,
  coordinateSystem,
  theme = "light",
  onClick,
  children,
}: SceneProps) {
  const colors = useMemo(
    () => ({ default: themes[theme].primary, select: themes[theme].secondary }),
    [theme],
  );
  return (
    <>
      <AdaptiveDpr pixelated />
      {!map && <Lights />}
      {origin &&
        models.map(({ key, result, layer }) => {
          const object = (
            <TooltipCityObject3D
              model={result}
              colors={colors}
              fill={layer.getFillColor}
              onClick={onClick}
            />
          );
          // Coordinates creates a separate Three.js scene for each map anchor.
          return map ? (
            <Coordinates
              key={key}
              latitude={result.origin[0]}
              longitude={result.origin[1]}
            >
              <Lights />
              {object}
            </Coordinates>
          ) : (
            <group
              key={key}
              position={offset(result.origin, origin, coordinateSystem)}
            >
              {object}
            </group>
          );
        })}
      {map && children ? (
        <Coordinates latitude={origin?.[0] ?? 0} longitude={origin?.[1] ?? 0}>
          <Lights />
          {children}
        </Coordinates>
      ) : (
        children
      )}
    </>
  );
}
