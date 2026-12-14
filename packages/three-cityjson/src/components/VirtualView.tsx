import { ReactNode, useMemo } from "react";

import { AdaptiveDpr } from "@react-three/drei";
import type { CityObjectEvent } from "./BatchedCityObject3D";
import { Canvas } from "@react-three/fiber";
import { DirectionalLight } from "three";

import { useModels, type LayerStatus } from "./useModels";
import { offset, type CoordinateSystem } from "../core/coordinates";

import { CityJSONLayer } from "../layers/CityJSONLayer";
import { themes } from "../themes";
import Controls from "./Controls";
import TooltipCityObject3D from "./TooltipCityObject3D";

export default function VirtualView({
  layers,
  coordinateSystem = "geographic",
  onStatus,
  theme: themeName = "light",
  background: _background,
  onClick,
  children,
}: {
  layers: CityJSONLayer[];
  coordinateSystem?: CoordinateSystem;
  onStatus?: (status: LayerStatus) => void;
  theme: "light" | "dark";
  background?: string;
  onClick?: (ev: CityObjectEvent<MouseEvent>) => void;
  children?: ReactNode;
}) {
  const { models, origin } = useModels(layers, onStatus, coordinateSystem);

  const colors = useMemo(() => {
    const theme = themes[themeName];
    return {
      default: theme.primary,
      select: theme.secondary,
    };
  }, [themeName]);

  const background = _background ?? themes[themeName].background;

  const light = useMemo(() => {
    const light = new DirectionalLight(0xffffff, 0.8);
    light.position.set(0, 20000, 20000);
    return light;
  }, []);

  return (
    <div style={{ background, width: "100%", height: "100%" }}>
      <Canvas
        camera={{
          position: [0, 1000, 1000],
          near: 0.1,
          far: 1000 * 40,
        }}
        flat={true}
        onCreated={({ camera, scene }) => {
          camera.add(light);
          scene.add(camera);
        }}
      >
        <AdaptiveDpr pixelated />
        <Controls />
        <ambientLight intensity={2} />
        {origin &&
          models.map(({ key, result, layer }) => (
            <group
              key={key}
              position={offset(result.origin, origin, coordinateSystem)}
            >
              <TooltipCityObject3D
                model={result}
                colors={colors}
                fill={layer.getFillColor}
                onClick={onClick}
              />
            </group>
          ))}
        {children}
      </Canvas>
    </div>
  );
}
