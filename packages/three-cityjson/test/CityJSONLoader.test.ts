import { expect, it, vi } from "vitest";
import { FileLoader } from "three";
import { CityJSONLoader } from "../src/CityJSONLoader";

vi.mock("react-three-map/maplibre", () => ({
  coordsToVector3: ({
    longitude,
    latitude,
    altitude,
  }: {
    longitude: number;
    latitude: number;
    altitude: number;
  }) => [longitude, altitude, latitude],
}));

const header = JSON.stringify({
  type: "CityJSON",
  version: "2.0",
  vertices: [],
});
const feature = {
  CityObjects: {
    triangle: {
      type: "TINRelief",
      geometry: [{ type: "MultiSurface", lod: "1", boundaries: [[[0, 1, 2]]] }],
    },
  },
  vertices: [
    [35, 139, 0],
    [35, 139.01, 0],
    [35.01, 139, 0],
  ],
};

it("keeps the last feature without a newline and tolerates blank lines", () => {
  const loader = new CityJSONLoader();
  const data = [
    header,
    "",
    JSON.stringify(feature),
    JSON.stringify(feature),
  ].join("\r\n");
  expect(loader.parse(data, "cityjsonseq").indexCount).toBe(6);
});

it("does not retain format hints from previous loads", () => {
  const loader = new CityJSONLoader();
  const fetchText = vi
    .spyOn(FileLoader.prototype, "load")
    .mockImplementation((url, onLoad) => {
      const payload = JSON.stringify(feature);
      onLoad?.(url.startsWith("/terrain") ? header + "\n" + payload : payload);
    });
  try {
    const onSeq = vi.fn();
    const onJson = vi.fn();
    const onError = vi.fn();
    loader.load("/terrain.cityjsonl?version=2", onSeq, undefined, onError);
    loader.load("/buildings.json", onJson, undefined, onError);
    expect(onError).not.toHaveBeenCalled();
    expect(onSeq).toHaveBeenCalledWith(
      expect.objectContaining({ indexCount: 3 }),
    );
    expect(onJson).toHaveBeenCalledWith(
      expect.objectContaining({ indexCount: 3 }),
    );
  } finally {
    fetchText.mockRestore();
  }
});

function parseBoth(input: typeof feature) {
  const loader = new CityJSONLoader();
  const text = JSON.stringify(input);
  return [
    loader.parse(text),
    loader.parse(header + "\n" + text, "cityjsonseq"),
  ];
}

it("builds equivalent indexed geometry and metadata for both formats", () => {
  const [json, seq] = parseBoth(feature);
  expect(seq.origin).toEqual(json.origin);
  for (const result of [json, seq]) {
    expect(result.vertexCount).toBe(3);
    expect(result.indexCount).toBe(3);
    const [geometry] = result.geometries;
    expect(geometry.userData).toMatchObject({
      id: "triangle",
      type: "TINRelief",
    });
    expect(geometry.index?.array).toEqual(json.geometries[0].index?.array);
    for (const key of ["position", "normal", "uv"]) {
      expect(geometry.attributes[key].array).toEqual(
        json.geometries[0].attributes[key].array,
      );
    }
  }
});

it("keeps all surfaces at the highest valid fractional LoD", () => {
  const triangle = feature.CityObjects.triangle;
  const geometry = ["2.1", "2.2", "bad", "2.2"].map((lod) => ({
    ...triangle.geometry[0],
    lod,
  }));
  for (const result of parseBoth({
    ...feature,
    CityObjects: { triangle: { ...triangle, geometry } },
  })) {
    expect(result.indexCount).toBe(6);
  }
});

it("handles empty inputs and objects without geometry", () => {
  const loader = new CityJSONLoader();
  for (const vertices of [[], feature.vertices]) {
    const data = JSON.stringify({
      vertices,
      CityObjects: { parent: { type: "Building" } },
    });
    for (const result of [
      loader.parse(data),
      loader.parse(header + "\n" + data, "cityjsonseq"),
    ]) {
      expect(result.origin.every(Number.isFinite)).toBe(true);
      expect(result.geometries).toEqual([]);
      if (!vertices.length) expect(result.origin).toEqual([0, 0, 0]);
    }
  }
});

it("triangulates inner rings as holes for surfaces and solids", () => {
  const vertices = [
    [0, 0, 0],
    [4, 0, 0],
    [4, 4, 0],
    [0, 4, 0],
    [1, 1, 0],
    [1, 3, 0],
    [3, 3, 0],
    [3, 1, 0],
  ];
  const surface = [
    [0, 1, 2, 3],
    [4, 5, 6, 7],
  ];
  for (const type of ["MultiSurface", "Solid"]) {
    const boundaries = type === "Solid" ? [[surface]] : [surface];
    const geometry = [{ type, boundaries, lod: 1 }];
    const CityObjects = { courtyard: { type: "Building", geometry } };
    expect(
      new CityJSONLoader().parse(JSON.stringify({ vertices, CityObjects }))
        .indexCount,
    ).toBe(24);
  }
});

it("decodes the document or sequence header before projection", () => {
  const transform = { scale: [0.01, 0.01, 2], translate: [35, 139, 7] };
  const input = {
    ...feature,
    vertices: [
      [0, 0, 0],
      [0, 1, 0],
      [1, 0, 0],
    ],
  };
  const loader = new CityJSONLoader();
  const json = loader.parse(JSON.stringify({ ...input, transform }));
  const seq = loader.parse(
    JSON.stringify({ transform }) + "\n" + JSON.stringify(input),
    "cityjsonseq",
  );
  for (const result of [json, seq]) {
    expect(result.origin[0]).toBeCloseTo(35 + 0.01 / 3, 8);
    expect(result.origin[1]).toBeCloseTo(139 + 0.01 / 3, 8);
    expect(result.geometries[0].attributes.position.getY(0)).toBe(7);
    expect(result.geometries[0].attributes.position.getX(1)).toBeCloseTo(
      0.02 / 3,
      6,
    );
  }
});

it("respects axis order and rejects projected coordinates", () => {
  const loader = new CityJSONLoader();
  const parse = (referenceSystem: string, vertices: number[][]) =>
    loader.parse(
      JSON.stringify({ ...feature, metadata: { referenceSystem }, vertices }),
    );
  const latlon = parse("EPSG:4326", feature.vertices);
  const lonlat = parse(
    "OGC:CRS84",
    feature.vertices.map(([a, b, c]) => [b, a, c]),
  );
  expect(lonlat.origin).toEqual(latlon.origin);
  expect(() => parse("EPSG:3857", feature.vertices)).toThrow(/Unsupported/);
});

it("keeps empty sequences finite and rejects malformed transforms", () => {
  const loader = new CityJSONLoader();
  expect(loader.parse(" \n", "cityjsonseq").origin).toEqual([0, 0, 0]);
  expect(() =>
    loader.parse(JSON.stringify({ ...feature, transform: { scale: [1, 2] } })),
  ).toThrow(/transform/);
});

it("preserves the relative position of sequence features", () => {
  const shifted = {
    ...feature,
    vertices: feature.vertices.map(([x, y, z]) => [x, y + 1, z]),
  };
  const text = [header, JSON.stringify(feature), JSON.stringify(shifted)].join(
    "\n",
  );
  const { geometries } = new CityJSONLoader().parse(text, "cityjsonseq");
  const x = geometries.map((g) => g.attributes.position.getX(0));
  expect(x[1] - x[0]).toBeCloseTo(1);
});
