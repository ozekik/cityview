// @vitest-environment node
import { expect, it } from "vitest";
import { parseMeshes } from "../src/core";

it("creates transferable mesh data without a renderer", () => {
  const input = {
    vertices: [
      [0, 0, 0],
      [1, 0, 0],
      [0, 1, 0],
    ],
    CityObjects: {
      a: {
        type: "Building",
        geometry: [{ type: "MultiSurface", lod: 1, boundaries: [[[0, 1, 2]]] }],
      },
    },
  };
  const {
    meshes: [mesh],
  } = parseMeshes(JSON.stringify(input), "cityjson", (v) => v);
  expect(mesh.object.id).toBe("a");
  expect(mesh.normals).toEqual(new Float32Array([0, 0, 1, 0, 0, 1, 0, 0, 1]));
  expect(mesh.indices).toBeInstanceOf(Uint32Array);
});
