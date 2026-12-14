import type { CameraProps, VirtualViewState } from "./camera";
import { Canvas } from "@react-three/fiber";
import type { CoordinateSystem } from "../core";
import { themes } from "../themes";
import CityScene, { type ViewProps } from "./CityScene";
import Controls from "./Controls";
import { useModels } from "./useModels";

export default function VirtualView({
  layers,
  coordinateSystem = "geographic",
  onStatus,
  theme = "light",
  background = themes[theme].background,
  initialViewState,
  navigation,
  onViewStateChange,
  ...props
}: ViewProps &
  CameraProps<VirtualViewState> & {
    coordinateSystem?: CoordinateSystem;
    background?: string;
  }) {
  const { models, origin } = useModels(layers, onStatus, coordinateSystem);
  return (
    <div style={{ background, width: "100%", height: "100%" }}>
      <Canvas
        camera={{ position: [0, 1000, 1000], near: 0.1, far: 40000 }}
        flat
      >
        <Controls
          models={models}
          system={coordinateSystem}
          origin={origin}
          initialViewState={initialViewState}
          navigation={navigation}
          onViewStateChange={onViewStateChange}
        />
        <CityScene
          models={models}
          origin={origin}
          theme={theme}
          coordinateSystem={coordinateSystem}
          {...props}
        />
      </Canvas>
    </div>
  );
}
