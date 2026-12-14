import { coordsToVector3 } from "react-three-map/maplibre";

import { BufferGeometry, FileLoader, Loader } from "three";
import { inferFormat, type Format } from "./core/parser/cityjson";
import { parseMeshes, type Point3D } from "./core";
import { toThree } from "./three/toThree";

export type Result = {
  geometries: BufferGeometry[];
  vertexCount: number;
  indexCount: number;
  origin: Point3D;
};

class CityJSONLoader extends Loader<Result> {
  format: Format = "cityjson";

  load(
    url: string,
    onLoad: (object: Result) => void,
    onProgress?: (event: ProgressEvent) => void,
    onError?: (event: unknown) => void,
  ): void {
    const loader = new FileLoader(this.manager);
    loader.setPath(this.path);
    loader.setRequestHeader(this.requestHeader);
    loader.setWithCredentials(this.withCredentials);
    loader.load(
      url,
      (text) => {
        try {
          if (typeof text !== "string") {
            throw new TypeError("Expected CityJSON text");
          }
          onLoad(this.parse(text, inferFormat(url, this.format)));
        } catch (err) {
          if (onError) {
            onError(err);
          } else {
            console.error(err);
          }

          this.manager.itemError(url);
        }
      },
      onProgress,
      onError,
    );
  }

  transform(vertices: Point3D[], origin: Point3D): Point3D[] {
    const center = { latitude: origin[0], longitude: origin[1], altitude: 0 };
    return vertices.map(([latitude, longitude, altitude]) =>
      coordsToVector3({ latitude, longitude, altitude }, center),
    );
  }

  parse(text: string, format = this.format): Result {
    return toThree(parseMeshes(text, format, this.transform.bind(this)));
  }
}

export { CityJSONLoader };
