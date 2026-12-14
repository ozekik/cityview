from __future__ import annotations

from dataclasses import dataclass
from math import isfinite


@dataclass(frozen=True)
class MapViewState:
    latitude: float
    longitude: float
    zoom: float = 13
    pitch: float = 40
    bearing: float = 0

    def __post_init__(self) -> None:
        if not (-90 <= self.latitude <= 90 and -180 <= self.longitude <= 180):
            raise ValueError("Invalid geographic center")
        if not (
            0 <= self.pitch <= 85 and isfinite(self.zoom) and isfinite(self.bearing)
        ):
            raise ValueError("Invalid camera orientation or zoom")


Vector = tuple[float, float, float]


@dataclass(frozen=True)
class VirtualViewState:
    position: Vector = (0, 1000, 1000)
    target: Vector = (0, 0, 0)

    def __post_init__(self) -> None:
        for vector in (self.position, self.target):
            if len(vector) != 3 or not all(map(isfinite, vector)):
                raise ValueError("Expected three finite coordinates")
        if self.position == self.target:
            raise ValueError("Camera position and target must differ")
