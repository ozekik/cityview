from __future__ import annotations

from dataclasses import dataclass
from math import isfinite
from typing import Literal


@dataclass(frozen=True)
class CategoricalColor:
    field: str
    colors: dict[str, str]
    default: str | None = None

    def serialize(self) -> dict:
        return {
            "type": "categorical",
            "field": self.field,
            "colors": dict(self.colors),
            "default": self.default,
        }


@dataclass(frozen=True)
class ContinuousColor:
    field: str
    domain: tuple[float, float]
    palette: Literal["viridis"] | tuple[str, ...] = "viridis"
    default: str | None = None

    def __post_init__(self) -> None:
        low, high = self.domain
        if not (isfinite(low) and isfinite(high) and low < high):
            raise ValueError("Expected a finite, increasing domain")
        if self.palette != "viridis" and (
            isinstance(self.palette, str) or len(self.palette) < 2
        ):
            raise ValueError("Use viridis or at least two colors")

    def serialize(self) -> dict:
        return {
            "type": "continuous",
            "field": self.field,
            "domain": list(self.domain),
            "palette": self.palette
            if isinstance(self.palette, str)
            else list(self.palette),
            "default": self.default,
        }


FillColor = str | CategoricalColor | ContinuousColor
