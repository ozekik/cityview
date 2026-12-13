import { useCallback, useState } from "react";

import { Html } from "@react-three/drei";

import BatchedCityObject3D, { type CityObjectEvent } from "./BatchedCityObject3D";

export default function TooltipCityObject3D({
  url,
  colors,
  ...props
}: {
  url: string;
  colors: { default: string; select: string };
  onClick?: (ev: CityObjectEvent<MouseEvent>) => void;
}) {
  const [hovered, hover] = useState<number>();
  const [displayValue, setDisplayValue] = useState<string>();
  const [pointer, updatePointer] = useState<{
    x: number;
    y: number;
    z: number;
  }>();

  const handleHover = useCallback((ev: CityObjectEvent<PointerEvent>) => {
    ev.stopPropagation();
    const geometryId = ev.geometryId;
    const geometry = geometryId === undefined ? undefined : ev.geometries[geometryId];
    updatePointer({ x: ev.point.x, y: ev.point.y, z: ev.point.z });
    hover(geometryId);
    const value = geometry?.userData.attributes?.name ?? geometry?.userData.attributes?.buildingId;
    setDisplayValue(value == null ? undefined : String(value));
  }, []);

  return (
    <>
      <BatchedCityObject3D
        url={url}
        onPointerMove={handleHover}
        onPointerOut={() => hover(undefined)}
        colors={colors}
        {...props}
      />
      {hovered !== undefined && displayValue && (
        <Html
          position={[pointer?.x || 0, pointer?.y || 0, pointer?.z || 0]}
          style={{ pointerEvents: "none", userSelect: "none" }}
          className="tooltip"
        >
          <div
            style={{
              background: "#333",
              color: "#fff",
              // border: "1px solid #eee",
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
