import { coordsToVector3 } from "react-three-map/maplibre";

import {
  BufferGeometry,
  FileLoader,
  Float32BufferAttribute,
  Loader,
  Vector3Like,
} from "three";
import { Earcut } from "three/src/extras/Earcut.js";

import { CityJSON, Point3D } from "./types/CityJSON";
import { computeMatrix, getCentroid, getNewellsNormal, to2d } from "./utils";

type Result = {
  geometries: BufferGeometry[];
  vertexCount: number;
  indexCount: number;
  origin: Point3D;
};

class CityJSONLoader extends Loader<Result> {
  format: "cityjson" | "cityjsonseq" = "cityjson";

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
          const path = url.split(/[?#]/, 1)[0].toLowerCase();
          const format =
            path.endsWith("jsonl") || url.endsWith("#format=seq")
              ? "cityjsonseq"
              : this.format;
          onLoad(this.parse(text, format));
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
    const clat = origin[0];
    const clon = origin[1];
    vertices = vertices.map(
      (v) =>
        coordsToVector3(
          { longitude: v[1], latitude: v[0], altitude: v[2] },
          { latitude: clat, longitude: clon, altitude: 0 },
        ),
      // [v[1], 0, -v[0]], // JGD
      // [v[0], 0, -v[1]],
    );
    // console.log("transformed", vertices);
    return vertices;
  }

  _CityObjectsToGeometries(
    cityObjects: CityJSON["CityObjects"],
    vertices: Point3D[],
    origin: Point3D | null = null,
  ): BufferGeometry[] {
    // TODO: Fix
    origin = origin || getCentroid(vertices);

    let projectedOrigin;
    if (this.transform) {
      vertices = this.transform(vertices, origin);
      projectedOrigin = this.transform([origin], origin)[0];
    }

    const matrix = computeMatrix(vertices, projectedOrigin);
    // console.log(vertices);
    // return;

    const geometries = [];

    // Convert CityJSON to Three.js BufferGeometry and create a mesh for each city object
    for (const cityObjectId in cityObjects) {
      const geometryVertices = [];
      const faces = [];
      // Select highest lod value of geometry
      const bestLOD = cityObjects[cityObjectId].geometry.reduce(
        (acc, geometry) => {
          const lod = parseInt(geometry.lod);
          if (lod > acc) return lod;
          return acc;
        },
        0,
      );
      // console.log(bestLOD);
      for (const geometry of cityObjects[cityObjectId].geometry) {
        if (parseInt(geometry.lod) < bestLOD) continue;

        if (geometry.type === "Solid") {
          // continue;
          for (const shell of geometry.boundaries) {
            for (const surface of shell) {
              for (const vertexKey of surface) {
                // console.log(vertexKey);
                const surfaceVertices = vertexKey.reduce((acc, key) => {
                  acc.push({
                    x: vertices[key][0],
                    y: vertices[key][1],
                    z: vertices[key][2],
                  });
                  return acc;
                }, [] as Vector3Like[]);

                const normal = getNewellsNormal(surfaceVertices);
                // console.log("normal", normal);

                const pv = [];
                for (const v of surfaceVertices) {
                  const re = to2d(v, normal);
                  pv.push(re.x);
                  pv.push(re.y);
                }

                // console.log("pv", pv);

                const triangles = Earcut.triangulate(pv, undefined, 2);

                // console.log(surfaceVertices, triangles);

                const base = geometryVertices.length / 3;
                faces.push(...triangles.map((v) => v + base));
                const flatSurfaceVertices = surfaceVertices.reduce((acc, v) => {
                  acc.push(v.x, v.y, v.z);
                  return acc;
                }, [] as number[]);
                geometryVertices.push(...flatSurfaceVertices);
                // for (let triangle of triangles) {
                //     geometryVertices.push(...vertices[vertexKey[triangle]]);
                // }
              }
            }
          }
        } else if (geometry.type === "MultiSurface") {
          for (const surface of geometry.boundaries) {
            for (const vertexKey of surface) {
              // console.log(vertexKey);
              const surfaceVertices = vertexKey.reduce((acc, key) => {
                acc.push({
                  x: vertices[key][0],
                  y: vertices[key][1],
                  z: vertices[key][2],
                });
                return acc;
              }, [] as Vector3Like[]);

              const normal = getNewellsNormal(surfaceVertices);
              // console.log("normal", normal);

              const pv = [];
              for (const v of surfaceVertices) {
                const re = to2d(v, normal);
                pv.push(re.x);
                pv.push(re.y);
              }

              // console.log("pv", pv);

              const triangles = Earcut.triangulate(pv, undefined, 2);

              // console.log(surfaceVertices, triangles);

              const base = geometryVertices.length / 3;
              faces.push(...triangles.map((v) => v + base));
              const flatSurfaceVertices = surfaceVertices.reduce((acc, v) => {
                acc.push(v.x, v.y, v.z);
                return acc;
              }, [] as number[]);
              geometryVertices.push(...flatSurfaceVertices);
              // for (let triangle of triangles) {
              //     geometryVertices.push(...vertices[vertexKey[triangle]]);
              // }
            }
          }
        }
      }

      if (geometryVertices.length === 0) continue;

      const geometry = new BufferGeometry();
      // console.log(geometryVertices);
      // console.log(faces);
      geometry.setAttribute(
        "position",
        new Float32BufferAttribute(geometryVertices, 3),
      );
      // geometry.setFromPoints(geometryVertices);
      geometry.setIndex(faces);
      geometry.applyMatrix4(matrix);
      geometry.computeVertexNormals();

      // Compute UV
      const uv = [];
      for (let i = 0; i < geometryVertices.length; i += 3) {
        uv.push(geometryVertices[i]);
        uv.push(geometryVertices[i + 1]);
      }
      geometry.setAttribute("uv", new Float32BufferAttribute(uv, 2));

      geometry.userData = {
        // lod: cityObjects[cityObjectId].geometry[0].lod,
        id: cityObjectId,
        type: cityObjects[cityObjectId].type,
        attributes: cityObjects[cityObjectId].attributes,
      };
      geometries.push(geometry);
    }

    return geometries;
  }

  _parse_seq(text: string): {
    geometries: BufferGeometry[];
    vertexCount: number;
    indexCount: number;
    origin: Point3D;
  } {
    function* features(): Generator<CityJSON> {
      let isHeader = true;
      for (let start = 0; start < text.length; ) {
        const newline = text.indexOf("\n", start);
        const end = newline === -1 ? text.length : newline;
        const line = text.slice(start, end).trim();
        start = end + 1;
        if (!line) continue;
        if (isHeader) {
          isHeader = false;
          continue;
        }
        yield JSON.parse(line);
      }
    }

    // Use one origin for every feature rather than shifting each mesh separately.
    const origins: Point3D[] = [];
    for (const { vertices } of features()) {
      if (vertices.length) origins.push(getCentroid(vertices));
    }
    const origin: Point3D = origins.length ? getCentroid(origins) : [0, 0, 0];

    const geometries: BufferGeometry[] = [];
    for (const { CityObjects, vertices } of features()) {
      if (!vertices.length) continue;
      for (const geometry of this._CityObjectsToGeometries(
        CityObjects,
        vertices,
        origin,
      )) {
        geometries.push(geometry);
      }
    }

    const vertexCount = geometries.reduce((acc, geometry) => {
      return acc + geometry.attributes.position.count;
    }, 0);
    const indexCount = geometries.reduce((acc, geometry) => {
      return acc + (geometry.index?.count || 0);
    }, 0);

    return { geometries, vertexCount, indexCount, origin };
  }

  _parse(text: string): {
    geometries: BufferGeometry[];
    vertexCount: number;
    indexCount: number;
    origin: Point3D;
  } {
    const cityjson: CityJSON = JSON.parse(text);

    const cityObjects = cityjson.CityObjects;

    // Get CityJSON vertices
    let vertices = cityjson.vertices;

    // TODO: Fix
    const origin = getCentroid(vertices);

    let projectedOrigin;
    if (this.transform) {
      vertices = this.transform(vertices, origin);
      projectedOrigin = this.transform([origin], origin)[0];
    }

    const matrix = computeMatrix(vertices, projectedOrigin);
    // console.log(vertices);
    // return;

    const geometries = [];

    // Convert CityJSON to Three.js BufferGeometry and create a mesh for each city object
    for (const cityObjectId in cityObjects) {
      const geometryVertices = [];
      const faces = [];
      // Select highest lod value of geometry
      const bestLOD = cityObjects[cityObjectId].geometry.reduce(
        (acc, geometry) => {
          const lod = parseInt(geometry.lod);
          if (lod > acc) return lod;
          return acc;
        },
        0,
      );
      // console.log(bestLOD);
      for (const geometry of cityObjects[cityObjectId].geometry) {
        if (parseInt(geometry.lod) < bestLOD) continue;

        if (geometry.type === "Solid") {
          // continue;
          for (const shell of geometry.boundaries) {
            for (const surface of shell) {
              for (const vertexKey of surface) {
                // console.log(vertexKey);
                const surfaceVertices = vertexKey.reduce((acc, key) => {
                  acc.push({
                    x: vertices[key][0],
                    y: vertices[key][1],
                    z: vertices[key][2],
                  });
                  return acc;
                }, [] as Vector3Like[]);

                const normal = getNewellsNormal(surfaceVertices);
                // console.log("normal", normal);

                const pv = [];
                for (const v of surfaceVertices) {
                  const re = to2d(v, normal);
                  pv.push(re.x);
                  pv.push(re.y);
                }

                // console.log("pv", pv);

                const triangles = Earcut.triangulate(pv, undefined, 2);

                // console.log(surfaceVertices, triangles);

                const base = geometryVertices.length / 3;
                faces.push(...triangles.map((v) => v + base));
                const flatSurfaceVertices = surfaceVertices.reduce((acc, v) => {
                  acc.push(v.x, v.y, v.z);
                  return acc;
                }, [] as number[]);
                geometryVertices.push(...flatSurfaceVertices);
                // for (let triangle of triangles) {
                //     geometryVertices.push(...vertices[vertexKey[triangle]]);
                // }
              }
            }
          }
        } else if (geometry.type === "MultiSurface") {
          for (const surface of geometry.boundaries) {
            for (const vertexKey of surface) {
              // console.log(vertexKey);
              const surfaceVertices = vertexKey.reduce((acc, key) => {
                acc.push({
                  x: vertices[key][0],
                  y: vertices[key][1],
                  z: vertices[key][2],
                });
                return acc;
              }, [] as Vector3Like[]);

              const normal = getNewellsNormal(surfaceVertices);
              // console.log("normal", normal);

              const pv = [];
              for (const v of surfaceVertices) {
                const re = to2d(v, normal);
                pv.push(re.x);
                pv.push(re.y);
              }

              // console.log("pv", pv);

              const triangles = Earcut.triangulate(pv, undefined, 2);

              // console.log(surfaceVertices, triangles);

              const base = geometryVertices.length / 3;
              faces.push(...triangles.map((v) => v + base));
              const flatSurfaceVertices = surfaceVertices.reduce((acc, v) => {
                acc.push(v.x, v.y, v.z);
                return acc;
              }, [] as number[]);
              geometryVertices.push(...flatSurfaceVertices);
              // for (let triangle of triangles) {
              //     geometryVertices.push(...vertices[vertexKey[triangle]]);
              // }
            }
          }
        }
      }

      if (geometryVertices.length === 0) continue;

      const geometry = new BufferGeometry();
      // console.log(geometryVertices);
      // console.log(faces);
      geometry.setAttribute(
        "position",
        new Float32BufferAttribute(geometryVertices, 3),
      );
      // geometry.setFromPoints(geometryVertices);
      geometry.setIndex(faces);
      geometry.applyMatrix4(matrix);
      geometry.computeVertexNormals();

      // Compute UV
      const uv = [];
      for (let i = 0; i < geometryVertices.length; i += 3) {
        uv.push(geometryVertices[i]);
        uv.push(geometryVertices[i + 1]);
      }
      geometry.setAttribute("uv", new Float32BufferAttribute(uv, 2));

      geometry.userData = {
        // lod: cityObjects[cityObjectId].geometry[0].lod,
        id: cityObjectId,
        type: cityObjects[cityObjectId].type,
        attributes: cityObjects[cityObjectId].attributes,
      };
      geometries.push(geometry);
    }

    const vertexCount = geometries.reduce((acc, geometry) => {
      return acc + geometry.attributes.position.count;
    }, 0);
    const indexCount = geometries.reduce((acc, geometry) => {
      return acc + (geometry.index?.count || 0);
    }, 0);

    return { geometries, vertexCount, indexCount, origin } as Result;
  }

  parse(text: string, format = this.format): {
    geometries: BufferGeometry[];
    vertexCount: number;
    indexCount: number;
    origin: Point3D;
  } {
    if (format === "cityjsonseq") {
      return this._parse_seq(text);
    } else {
      return this._parse(text);
    }
  }
}

export { CityJSONLoader };
