import { coordsToVector3 } from "react-three-map/maplibre";

import { BufferGeometry, FileLoader, Loader } from "three";
import { buildGeometries } from "./geometry/buildGeometries";
import { inferFormat, readDocument, type Format } from "./parser/cityjson";

import { Point3D } from "./types/CityJSON";
import { getCentroid } from "./utils";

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
    const { decode, features } = readDocument(text, format);
    // Decoding is affine, so we can transform the centroid once per feature.
    const origin: Point3D = [0, 0, 0];
    let count = 0;
    for (const { vertices } of features()) {
      if (!vertices.length) continue;
      const center = decode(getCentroid(vertices));
      count++;
      for (let i = 0; i < 3; i++) origin[i] += center[i];
    }
    if (count) for (let i = 0; i < 3; i++) origin[i] /= count;
    const projectedOrigin = this.transform([origin], origin)[0];
    const geometries: BufferGeometry[] = [];
    for (const { vertices, CityObjects } of features()) {
      if (!vertices.length) continue;
      // These arrays belong to the parser, never to the caller.
      for (let i = 0; i < vertices.length; i++)
        vertices[i] = decode(vertices[i]);
      const projected = this.transform(vertices, origin);
      for (const geometry of buildGeometries(
        CityObjects,
        projected,
        projectedOrigin,
      )) {
        geometries.push(geometry);
      }
    }
    const vertexCount = geometries.reduce(
      (n, g) => n + g.attributes.position.count,
      0,
    );
    const indexCount = geometries.reduce(
      (n, g) => n + (g.index?.count ?? 0),
      0,
    );
    return { geometries, vertexCount, indexCount, origin };
  }
}

export { CityJSONLoader };
