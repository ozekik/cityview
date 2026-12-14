import type { FillColor } from "../layers/styles";
import type { ThreeEvent } from "@react-three/fiber";
import { type BufferGeometry } from "three";
import type { Result } from "../CityJSONLoader";
import type { Colors } from "../layers/styles";
import { useBatch } from "./useBatch";

export type CityObjectEvent<TEvent> = ThreeEvent<TEvent> & {
  geometries: BufferGeometry[];
  geometryId?: number;
  layerId?: string;
  selected?: boolean;
};

type CityObjectHandler<TEvent> = (event: CityObjectEvent<TEvent>) => void;

export default function BatchedCityObject3D({
  model,
  colors,
  fill,
  opacity,
  visible = true,
  selected,
  onClick,
  onPointerMove,
  onPointerOut,
}: {
  model: Result;
  fill?: FillColor;
  opacity?: number;
  visible?: boolean;
  selected?: ReadonlySet<string>;
  colors: Colors;
  onClick?: CityObjectHandler<MouseEvent>;
  onPointerMove?: CityObjectHandler<PointerEvent>;
  onPointerOut?: CityObjectHandler<PointerEvent>;
}) {
  const mesh = useBatch(model, colors, fill, selected, opacity);
  if (!mesh) return null;
  const { geometries } = model;
  const extend = <T,>(ev: ThreeEvent<T>): CityObjectEvent<T> => ({
    ...ev,
    geometries,
    geometryId:
      ev.batchId === undefined ? undefined : mesh.getGeometryIdAt(ev.batchId),
  });

  const handleClick = (ev: ThreeEvent<MouseEvent>) => {
    if (!visible) return;
    const event = extend(ev);
    if (event.geometryId === undefined || ev.batchId === undefined) return;
    const geometry = geometries[event.geometryId];
    if (!geometry) return;
    ev.stopPropagation();
    onClick?.(event);
  };

  return (
    <primitive
      object={mesh}
      visible={visible}
      onClick={handleClick}
      onPointerMove={
        onPointerMove &&
        ((ev: ThreeEvent<PointerEvent>) => onPointerMove(extend(ev)))
      }
      onPointerOut={
        onPointerOut &&
        ((ev: ThreeEvent<PointerEvent>) => onPointerOut(extend(ev)))
      }
    />
  );
}
