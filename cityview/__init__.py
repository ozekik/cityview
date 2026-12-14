import importlib.metadata

from .camera import MapViewState, VirtualViewState
from .layers.cityjson import CityJSONLayer
from .styles import CategoricalColor, ContinuousColor
from .view import MapView, VirtualView

try:
    __version__ = importlib.metadata.version("cityview")
except importlib.metadata.PackageNotFoundError:
    __version__ = "unknown"

__all__ = [
    "CategoricalColor",
    "CityJSONLayer",
    "ContinuousColor",
    "MapView",
    "MapViewState",
    "VirtualView",
    "VirtualViewState",
]
