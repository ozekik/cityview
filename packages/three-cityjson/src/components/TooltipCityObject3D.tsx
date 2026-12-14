import type { FillColor } from "../layers/styles";
import type { Result } from "../CityJSONLoader";
import { useCallback, useState } from "react";

import { Html } from "@react-three/drei";

import BatchedCityObject3D, {
  type CityObjectEvent,
} from "./BatchedCityObject3D";

export default function TooltipCityObject3D({
  model,
  colors,
  ...props
}: {
  model: Result;
  fill?: FillColor;
  opacity?: number;
  visible?: boolean;
  selected?: ReadonlySet<string>;
  colors: { default: string; select: string };
  onClick?: (ev: CityObjectEvent<MouseEvent>) => void;
}) {
  const [hovered, hover] = useState<number>();
  const [displayValue, setDisplayValue] = useState<string>();
  const [pointer, updatePointer] = useState<[number, number, number]>();

  const handleHover = useCallback((ev: CityObjectEvent<PointerEvent>) => {
    ev.stopPropagation();
    const geometryId = ev.geometryId;
    const geometry =
      geometryId === undefined ? undefined : ev.geometries[geometryId];
    updatePointer(ev.eventObject.worldToLocal(ev.point.clone()).toArray());
    hover(geometryId);
    const value =
      geometry?.userData.attributes?.name ??
      geometry?.userData.attributes?.buildingId;
    setDisplayValue(value == null ? undefined : String(value));
  }, []);

  return (
    <>
      <BatchedCityObject3D
        model={model}
        onPointerMove={handleHover}
        onPointerOut={() => hover(undefined)}
        colors={colors}
        {...props}
      />
      {props.visible !== false && hovered !== undefined && displayValue && (
        <Html
          position={pointer}
          style={{ pointerEvents: "none", userSelect: "none" }}
          className="tooltip"
        >
          <div
            style={{
              background: "#333",
              color: "#fff",
              borderRadius: "4px",
              fontSize: "0.7rem",
              fontFamily: "sans-serif",
              padding: "4px 8px",
              width: "max-content",
              maxWidth: "200px",
            }}
          >
            <span>{hovered !== undefined ? `${displayValue}` : null}</span>
          </div>
        </Html>
      )}
    </>
  );
}
