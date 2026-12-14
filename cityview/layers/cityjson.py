from __future__ import annotations

from copy import deepcopy
from dataclasses import KW_ONLY, dataclass
from typing import Any, ClassVar, Literal

from .base import BaseLayer


@dataclass
class CityJSONLayer(BaseLayer):
    """A CityJSON document or CityJSONSeq text with optional fill styling."""

    type: ClassVar[str] = "CityJSONLayer"
    id: str | None = None
    _: KW_ONLY
    data: str | dict[str, Any] | None = None
    format: Literal["cityjson", "cityjsonseq"] = "cityjson"
    get_fill_color: str | None = None

    def serialize(self) -> dict[str, Any]:
        if self.format not in ("cityjson", "cityjsonseq"):
            raise ValueError(f"Unsupported CityJSON format: {self.format}")
        if self.format == "cityjsonseq" and isinstance(self.data, dict):
            raise TypeError("CityJSONSeq data must be text")
        return {
            "type": self.type,
            "id": self.id,
            "format": self.format,
            "data": deepcopy(self.data),
            "getFillColor": self.get_fill_color,
        }
