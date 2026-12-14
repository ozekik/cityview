import { useLayoutEffect, useState } from "react";
import { BatchedMesh, Color, MeshLambertMaterial } from "three";
import type { Result } from "../CityJSONLoader";

import { objectColor, type FillColor, type Colors } from "../layers/styles";
export function useBatch(
  model: Result,
  colors: Colors,
  fill?: FillColor,
  selected?: ReadonlySet<string>,
  opacity = 1,
) {
  const [active, setActive] = useState<{ model: Result; mesh: BatchedMesh }>();
  const batch = active?.model === model ? active.mesh : undefined;

  useLayoutEffect(() => {
    const { geometries, vertexCount, indexCount } = model;
    const material = new MeshLambertMaterial();
    const mesh = new BatchedMesh(
      geometries.length,
      vertexCount,
      indexCount,
      material,
    );
    for (const geometry of geometries) {
      mesh.addInstance(mesh.addGeometry(geometry));
    }
    setActive({ model, mesh });
    return () => {
      mesh.dispose();
      material.dispose();
    };
  }, [model]);

  useLayoutEffect(() => {
    if (!batch) return;
    model.geometries.forEach((geometry, index) => {
      batch.setColorAt(
        index,
        selected?.has(geometry.userData.id)
          ? new Color(colors.select)
          : objectColor(geometry.userData, colors, fill),
      );
    });
  }, [batch, colors, fill, model, selected]);

  useLayoutEffect(() => {
    if (!batch) return;
    const material = batch.material as MeshLambertMaterial;
    material.opacity = opacity;
    material.transparent = opacity < 1;
    material.depthWrite = opacity === 1;
    material.needsUpdate = true;
  }, [batch, opacity]);
  return batch;
}
