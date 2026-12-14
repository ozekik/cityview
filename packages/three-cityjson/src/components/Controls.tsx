import { type ComponentRef, useRef, useEffect, useCallback } from "react";
import { MapControls } from "@react-three/drei";
import { useFrame, useThree } from "@react-three/fiber";
import { Vector3, type PerspectiveCamera } from "three";
import { bounds, type CameraProps, type VirtualViewState } from "./camera";
import type { Model } from "./useModels";
import type { Point3D, CoordinateSystem } from "../core";

const defaults: VirtualViewState = {
  position: [0, 1000, 1000],
  target: [0, 0, 0],
};

export default function Controls({
  models,
  origin,
  system,
  initialViewState,
  navigation,
  onViewStateChange,
}: CameraProps<VirtualViewState> & {
  models: Model[];
  origin?: Point3D;
  system: CoordinateSystem;
}) {
  const ref = useRef<ComponentRef<typeof MapControls>>(null);
  const camera = useThree((state) => state.camera) as PerspectiveCamera;
  const last = useRef(-1);
  const transition = useRef<{
    time: number;
    from: Vector3;
    target: Vector3;
    to: Vector3;
    look: Vector3;
  } | null>(null);
  const report = useCallback(() => {
    if (ref.current)
      onViewStateChange?.({
        position: camera.position.toArray(),
        target: ref.current.target.toArray(),
      });
  }, [camera, onViewStateChange]);
  useEffect(() => {
    const controls = ref.current;
    if (!controls) return;
    const seq = navigation?.seq ?? 0;
    if (last.current === seq) return;
    const initial = initialViewState ?? defaults;
    let to = new Vector3(...initial.position),
      look = new Vector3(...initial.target);
    if (navigation?.action === "fly") {
      to.fromArray(navigation.position);
      look.fromArray(navigation.target);
    } else if (navigation?.action === "fit" || navigation?.action === "focus") {
      if (!origin) return;
      const box = bounds(
        models,
        origin,
        system,
        navigation.action === "focus" ? navigation : undefined,
      );
      if (!box) return;
      box.getCenter(look);
      const half = Math.atan(
        Math.tan((camera.fov * Math.PI) / 360) * Math.min(camera.aspect, 1),
      );
      const distance = Math.max(
        1,
        (box.getSize(new Vector3()).length() * 0.6) / Math.sin(half),
      );
      to.copy(camera.position)
        .sub(controls.target)
        .normalize()
        .multiplyScalar(distance)
        .add(look);
    }
    last.current = seq;
    camera.far = Math.max(40000, to.distanceTo(look) * 4);
    camera.updateProjectionMatrix();
    if (navigation?.action === "fly") {
      transition.current = {
        time: 0,
        from: camera.position.clone(),
        target: controls.target.clone(),
        to,
        look,
      };
    } else {
      transition.current = null;
      camera.position.copy(to);
      controls.target.copy(look);
      controls.update();
      report();
    }
  }, [models, origin, system, navigation, camera, initialViewState, report]);
  useFrame((_, dt) => {
    const move = transition.current;
    if (!move || !ref.current) return;
    const t = Math.min(1, (move.time += dt * 2));
    const eased = t * t * (3 - 2 * t);
    camera.position.lerpVectors(move.from, move.to, eased);
    ref.current.target.lerpVectors(move.target, move.look, eased);
    ref.current.update();
    if (t === 1) {
      transition.current = null;
      report();
    }
  });
  return (
    <MapControls
      ref={ref}
      enableDamping={false}
      maxPolarAngle={Math.PI / 2}
      onStart={() => {
        transition.current = null;
      }}
      onEnd={report}
    />
  );
}
