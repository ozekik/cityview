export type Point3D = [number, number, number];

export interface BaseGeometry {
  lod: string | number;
  type: string;
}

export interface MultiPointGeometry extends BaseGeometry {
  type: "MultiPoint";
  boundaries: number[];
}

export interface MultiLineStringGeometry extends BaseGeometry {
  type: "MultiLineString";
  boundaries: number[][];
}

export interface MultiSurfaceGeometry extends BaseGeometry {
  type: "MultiSurface";
  boundaries: number[][][];
}

export interface CompositeSurfaceGeometry extends BaseGeometry {
  type: "CompositeSurface";
  boundaries: number[][][];
}

export interface SolidGeometry extends BaseGeometry {
  type: "Solid";
  boundaries: number[][][][];
}

export interface MultiSolidGeometry extends BaseGeometry {
  type: "MultiSolid";
  boundaries: number[][][][][];
}

export interface CompositeSolidGeometry extends BaseGeometry {
  type: "CompositeSolid";
  boundaries: number[][][][][];
}

export type Geometry =
  | MultiPointGeometry
  | MultiLineStringGeometry
  | MultiSurfaceGeometry
  | CompositeSurfaceGeometry
  | SolidGeometry
  | MultiSolidGeometry
  | CompositeSolidGeometry;

export type CityObject = {
  type: string;
  attributes?: Record<string, unknown>;
  geometry?: Geometry[];
};

export type CityJSON = {
  CityObjects: Record<string, CityObject>;
  vertices: Point3D[];
};
