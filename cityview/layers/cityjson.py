from __future__ import annotations

from copy import deepcopy
from typing import Any, Literal

import traitlets

from .base import BaseLayer


class CityJSONLayer(BaseLayer):
    """A CityJSON document or CityJSONSeq text with observable styling."""

    type = "CityJSONLayer"
    data = traitlets.Union([traitlets.Unicode(), traitlets.Dict()], allow_none=True)
    format = traitlets.Enum(["cityjson", "cityjsonseq"], default_value="cityjson")
    fill_color = traitlets.Unicode(default_value=None, allow_none=True)

    def __init__(
        self,
        id: str | None = None,
        *,
        data: str | dict[str, Any] | None = None,
        format: Literal["cityjson", "cityjsonseq"] = "cityjson",
        get_fill_color: str | None = None,
        fill_color: str | None = None,
        visible: bool = True,
        opacity: float = 1.0,
    ) -> None:
        super().__init__(
            id=id, data=data, format=format, visible=visible, opacity=opacity,
            fill_color=fill_color if fill_color is not None else get_fill_color,
        )

    @property
    def get_fill_color(self):
        return self.fill_color

    @get_fill_color.setter
    def get_fill_color(self, value):
        self.fill_color = value

    def source(self) -> dict[str, Any]:
        if self.format == "cityjsonseq" and isinstance(self.data, dict):
            raise TypeError("CityJSONSeq data must be text")
        return {"format": self.format, "data": deepcopy(self.data)}

    def style(self) -> dict[str, Any]:
        return {
            "getFillColor": self.fill_color,
            "visible": self.visible,
            "opacity": self.opacity,
        }

    def serialize(self) -> dict[str, Any]:
        return {
            "type": self.type, "id": self.id, **self.source(), **self.style()
        }
