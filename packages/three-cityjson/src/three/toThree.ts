import { BufferAttribute, BufferGeometry } from "three";
import type { MeshCollection } from "../core";
import type { Result } from "../CityJSONLoader";

export function toThree({ origin, meshes }: MeshCollection): Result {
  let vertexCount = 0,
    indexCount = 0;
  const geometries = meshes.map(
    ({ positions, normals, indices, uv, object }) => {
      const geometry = new BufferGeometry();
      geometry.setAttribute("position", new BufferAttribute(positions, 3));
      geometry.setAttribute("normal", new BufferAttribute(normals, 3));
      geometry.setAttribute("uv", new BufferAttribute(uv, 2));
      geometry.setIndex(new BufferAttribute(indices, 1));
      geometry.userData = object;
      vertexCount += positions.length / 3;
      indexCount += indices.length;
      return geometry;
    },
  );
  return { geometries, origin, vertexCount, indexCount };
}
