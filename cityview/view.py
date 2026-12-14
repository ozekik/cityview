from __future__ import annotations

import warnings
from collections.abc import Iterable
from pathlib import Path
from typing import Literal

import anywidget
import traitlets

from .layers import BaseLayer

Theme = Literal["light", "dark"]


class BaseView(anywidget.AnyWidget):
    _esm = Path(__file__).parent / "static/widget.js"
    _css = Path(__file__).parent / "static/widget.css"

    mode = traitlets.Unicode().tag(sync=True)
    theme = traitlets.Unicode("light").tag(sync=True)
    width = traitlets.Union([traitlets.Unicode(), traitlets.Int()]).tag(sync=True)
    height = traitlets.Union([traitlets.Unicode(), traitlets.Int()]).tag(sync=True)
    data = traitlets.Unicode().tag(sync=True)
    coordinate_system = traitlets.Enum(["geographic", "local"], default_value="geographic").tag(sync=True)
    layer_status = traitlets.Dict().tag(sync=True)
    click = traitlets.Dict(allow_none=True).tag(sync=True)
    layers = traitlets.List()
    _layers = traitlets.List().tag(sync=True)

    def __init__(
        self,
        *,
        mode: Literal["map", "virtual"],
        layers: Iterable[BaseLayer] = (),
        theme: Theme,
        width: int | str,
        height: int | str,
    ) -> None:
        self.mode = mode
        self.theme = theme
        self.width = width
        self.height = height
        self.layers = list(layers)
        self.update()
        super().__init__()

    def update(self) -> None:
        """Synchronize the current layer list with the frontend."""
        self._layers = [layer.serialize() for layer in self.layers]


class MapView(BaseView):
    map_style = traitlets.Unicode().tag(sync=True)
    map_provider = traitlets.Unicode("carto").tag(sync=True)

    def __init__(
        self,
        *,
        layers: Iterable[BaseLayer] = (),
        width: int | str = "100%",
        height: int | str = 500,
        theme: Theme = "dark",
        map_style: str | None = None,
        map_provider: str = "carto",
        api_keys: dict[str, str] | None = None,
    ) -> None:
        if api_keys is not None or map_provider != "carto":
            warnings.warn(
                "api_keys and custom map_provider values are deprecated and "
                "have no effect. Use map_style with a style URL.",
                DeprecationWarning,
                stacklevel=2,
            )
        self.map_style = map_style or theme
        self.map_provider = map_provider
        super().__init__(
            mode="map", layers=layers, theme=theme, width=width, height=height
        )


class VirtualView(BaseView):
    def __init__(
        self,
        *,
        layers: Iterable[BaseLayer] = (),
        theme: Theme = "light",
        coordinate_system: Literal["geographic", "local"] = "geographic",
        width: int | str = "100%",
        height: int | str = 500,
    ) -> None:
        self.coordinate_system = coordinate_system
        super().__init__(
            mode="virtual", layers=layers, theme=theme, width=width, height=height
        )
