from __future__ import annotations

from copy import deepcopy
from math import isfinite
from typing import Any, Literal

import traitlets

from ..styles import CategoricalColor, ContinuousColor, FillColor
from .base import BaseLayer


class CityJSONLayer(BaseLayer):
    """A CityJSON document or CityJSONSeq text with observable styling."""

    type = "CityJSONLayer"
    bounds = traitlets.Tuple(
        *(traitlets.Float() for _ in range(4)), default_value=None, allow_none=True
    )
    lod_by_distance = traitlets.Dict(default_value={})
    url = traitlets.Unicode(default_value=None, allow_none=True)
    data = traitlets.Union([traitlets.Unicode(), traitlets.Dict()], allow_none=True)
    format = traitlets.Enum(["cityjson", "cityjsonseq"], default_value="cityjson")
    fill_color = traitlets.Union(
        [
            traitlets.Unicode(),
            traitlets.Instance(CategoricalColor),
            traitlets.Instance(ContinuousColor),
        ],
        default_value=None,
        allow_none=True,
    )

    def __init__(
        self,
        id: str | None = None,
        *,
        bounds: tuple[float, float, float, float] | None = None,
        lod_by_distance: dict[float, float] | None = None,
        url: str | None = None,
        data: str | dict[str, Any] | None = None,
        format: Literal["cityjson", "cityjsonseq"] = "cityjson",
        get_fill_color: FillColor | None = None,
        fill_color: FillColor | None = None,
        visible: bool = True,
        opacity: float = 1.0,
    ) -> None:
        super().__init__(
            bounds=bounds,
            lod_by_distance=lod_by_distance or {},
            id=id,
            url=url,
            data=data,
            format=format,
            visible=visible,
            opacity=opacity,
            fill_color=fill_color if fill_color is not None else get_fill_color,
        )

    @property
    def get_fill_color(self):
        return self.fill_color

    @get_fill_color.setter
    def get_fill_color(self, value):
        self.fill_color = value

    @traitlets.validate("lod_by_distance")
    def _check_lods(self, proposal):
        for distance, lod in proposal["value"].items():
            if not all(isfinite(v) and v >= 0 for v in (distance, lod)):
                raise ValueError("Distances and LoDs must be finite and nonnegative")
        return proposal["value"]

    @traitlets.validate("bounds")
    def _check_bounds(self, proposal):
        bounds = proposal["value"]
        if bounds is not None:
            west, south, east, north = bounds
            if not (-180 <= west <= east <= 180 and -90 <= south <= north <= 90):
                raise ValueError("Expected (west, south, east, north) in degrees")
        return bounds

    def source(self) -> dict[str, Any]:
        if self.format == "cityjsonseq" and isinstance(self.data, dict):
            raise TypeError("CityJSONSeq data must be text")
        if self.url:
            if self.data is not None:
                raise ValueError("Specify only one of data and url")
            return {"format": self.format, "url": self.url, "data": None}
        return {"format": self.format, "data": deepcopy(self.data)}

    def style(self) -> dict[str, Any]:
        return {
            **({"bounds": list(self.bounds)} if self.bounds else {}),
            **(
                {"lodByDistance": sorted(self.lod_by_distance.items())}
                if self.lod_by_distance
                else {}
            ),
            "getFillColor": (
                self.fill_color.serialize()
                if isinstance(self.fill_color, (CategoricalColor, ContinuousColor))
                else self.fill_color
            ),
            "visible": self.visible,
            "opacity": self.opacity,
        }

    def serialize(self) -> dict[str, Any]:
        return {"type": self.type, "id": self.id, **self.source(), **self.style()}
