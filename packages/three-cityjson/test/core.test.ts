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
  } = parseMeshes(JSON.stringify(input), "cityjson", "geographic", (v) => v);
  expect(mesh.object.id).toBe("a");
  expect(mesh.normals).toEqual(new Float32Array([0, 0, 1, 0, 0, 1, 0, 0, 1]));
  expect(mesh.indices).toBeInstanceOf(Uint32Array);
});

it("uses metric axes and shared offsets for projected data", async () => {
  const { offset } = await import("../src/core");
  const data = {
    metadata: { referenceSystem: "EPSG:6677" },
    vertices: [
      [2000, 5000, 7],
      [2003, 5000, 7],
      [2000, 5003, 7],
    ],
    CityObjects: {
      a: {
        type: "Building",
        geometry: [{ type: "MultiSurface", lod: 1, boundaries: [[[0, 1, 2]]] }],
      },
    },
  };
  const { origin, meshes } = parseMeshes(
    JSON.stringify(data),
    "cityjson",
    "local",
  );
  expect(origin).toEqual([2001, 5001, 7]);
  expect([...meshes[0].positions]).toEqual([-1, 7, 1, 2, 7, 1, -1, 7, -2]);
  expect(offset(origin, [2000, 5000, 0], "local")).toEqual([1, 0, -1]);
});
