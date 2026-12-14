import {
  type ComponentRef,
  useRef,
  useLayoutEffect,
  useEffect,
  useCallback,
} from "react";
import { MapControls, TrackballControls } from "@react-three/drei";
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
  const zoom = useRef<ComponentRef<typeof TrackballControls>>(null);
  const camera = useThree((state) => state.camera) as PerspectiveCamera;
  // Both controls update before our frame callback. A copied target would
  // make TrackballControls aim at the previous frame during a pan.
  useLayoutEffect(() => {
    if (ref.current && zoom.current) ref.current.target = zoom.current.target;
  }, [camera]);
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
  // Wheel end fires before the first zoom frame. Wait for damping to settle
  // before publishing the camera position or changing the active LoD.
  const settling = useRef<number | null>(null);
  const start = useCallback(() => {
    transition.current = null;
    settling.current = null;
  }, []);
  const end = useCallback(() => {
    settling.current = 0;
  }, []);
  const change = useCallback(() => {
    if (settling.current !== null) settling.current = 0;
  }, []);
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
    settling.current = null;
    controls.maxDistance = Math.max(10000, to.distanceTo(look));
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
    if (!ref.current) return;
    if (settling.current !== null && (settling.current += dt) >= 0.12) {
      settling.current = null;
      report();
    }
    const move = transition.current;
    if (!move) return;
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
    <>
      <MapControls
        ref={ref}
        enableDamping
        enableZoom={false}
        maxPolarAngle={Math.PI / 2}
        maxDistance={10000}
        onStart={start}
        onEnd={end}
        onChange={change}
      />
      <TrackballControls
        ref={zoom}
        noPan
        noRotate
        noZoom={false}
        zoomSpeed={0.5}
        onStart={start}
        onEnd={end}
        onChange={change}
      />
    </>
  );
}
