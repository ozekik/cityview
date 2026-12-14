import { CityJSONLoader } from "./CityJSONLoader";
import MapView from "./components/MapView";
import VirtualView from "./components/VirtualView";
import { CityJSONLayer } from "./layers/CityJSONLayer";

// export default CityJSONLoader;
export { CityJSONLayer, CityJSONLoader, MapView, VirtualView };

export type { CityObjectEvent } from "./components/BatchedCityObject3D";

export type { LayerStatus } from "./components/useModels";
export * from "./core";
export type { ObjectRef } from "./components/selection";
export type {
  Navigation,
  MapViewState,
  VirtualViewState,
} from "./components/camera";
export type { FillColor } from "./layers/styles";
export { parseAsync } from "./parseAsync";
