import { expect, it, vi } from "vitest";
import { FileLoader } from "three";
import { CityJSONLoader } from "../packages/three-cityjson/src/CityJSONLoader";

vi.mock("react-three-map/maplibre", () => ({
  coordsToVector3: ({ longitude, latitude, altitude }: {
    longitude: number; latitude: number; altitude: number;
  }) => [longitude, altitude, latitude],
}));

const header = JSON.stringify({ type: "CityJSON", version: "2.0", vertices: [] });
const feature = {
  CityObjects: {
    triangle: {
      type: "TINRelief",
      geometry: [{ type: "MultiSurface", lod: "1", boundaries: [[[0, 1, 2]]] }],
    },
  },
  vertices: [[35, 139, 0], [35, 139.01, 0], [35.01, 139, 0]],
};

it("keeps the last feature without a newline and tolerates blank lines", () => {
  const loader = new CityJSONLoader();
  const data = [header, "", JSON.stringify(feature), JSON.stringify(feature)].join("\r\n");
  expect(loader.parse(data, "cityjsonseq").indexCount).toBe(6);
});

it("does not retain format hints from previous loads", () => {
  const loader = new CityJSONLoader();
  const fetchText = vi.spyOn(FileLoader.prototype, "load").mockImplementation(
    (url, onLoad) => {
      const payload = JSON.stringify(feature);
      onLoad?.(url.startsWith("/terrain") ? header + "\n" + payload : payload);
    },
  );
  try {
    const onSeq = vi.fn();
    const onJson = vi.fn();
    const onError = vi.fn();
    loader.load("/terrain.cityjsonl?version=2", onSeq, undefined, onError);
    loader.load("/buildings.json", onJson, undefined, onError);
    expect(onError).not.toHaveBeenCalled();
    expect(onSeq).toHaveBeenCalledWith(expect.objectContaining({ indexCount: 3 }));
    expect(onJson).toHaveBeenCalledWith(expect.objectContaining({ indexCount: 3 }));
  } finally {
    fetchText.mockRestore();
  }
});
