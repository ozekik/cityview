import importlib.metadata

from .camera import MapViewState, VirtualViewState
from .layers.cityjson import CityJSONLayer
from .view import MapView, VirtualView

try:
    __version__ = importlib.metadata.version("cityview")
except importlib.metadata.PackageNotFoundError:
    __version__ = "unknown"

__all__ = ["MapViewState", "VirtualViewState", "MapView", "VirtualView", "CityJSONLayer"]
