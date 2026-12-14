import type { ThreeEvent } from "@react-three/fiber";
import { type BufferGeometry } from "three";
import type { Result } from "../CityJSONLoader";
import { objectColor, useBatch, type Colors } from "./useBatch";

export type CityObjectEvent<TEvent> = ThreeEvent<TEvent> & {
  geometries: BufferGeometry[];
  geometryId?: number;
};

type CityObjectHandler<TEvent> = (event: CityObjectEvent<TEvent>) => void;

export default function BatchedCityObject3D({
  model,
  colors,
  fill,
  onClick,
  onPointerMove,
  onPointerOut,
}: {
  model: Result;
  fill?: string;
  colors: Colors;
  onClick?: CityObjectHandler<MouseEvent>;
  onPointerMove?: CityObjectHandler<PointerEvent>;
  onPointerOut?: CityObjectHandler<PointerEvent>;
}) {
  const mesh = useBatch(model, colors, fill);
  if (!mesh) return null;
  const { geometries } = model;
  const extend = <T,>(ev: ThreeEvent<T>): CityObjectEvent<T> => ({
    ...ev,
    geometries,
    geometryId:
      ev.batchId === undefined ? undefined : mesh.getGeometryIdAt(ev.batchId),
  });

  const handleClick = (ev: ThreeEvent<MouseEvent>) => {
    const event = extend(ev);
    if (event.geometryId === undefined || ev.batchId === undefined) return;
    const geometry = geometries[event.geometryId];
    if (!geometry) return;
    const data = geometry.userData;
    data.selected = !data.selected;
    mesh.setColorAt(ev.batchId, objectColor(data, colors, fill));
    onClick?.(event);
  };

  return (
    <primitive
      object={mesh}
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
