from __future__ import annotations

import warnings
from collections.abc import Callable, Iterable
from pathlib import Path
from typing import Literal

import anywidget
import traitlets

from .layers import BaseLayer
from .layers.sync import LayerSync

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
    selected_objects = traitlets.List(traitlets.Dict()).tag(sync=True)
    layer_status = traitlets.Dict().tag(sync=True)
    click = traitlets.Dict(allow_none=True).tag(sync=True)
    layers = traitlets.List()
    _revision = traitlets.Int().tag(sync=True)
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
        super().__init__()
        self._sync_layers = LayerSync(self)
        self.update()
        self.observe(self._refresh_layers, names="layers")
        self._click_handlers: list[Callable] = []
        self.on_msg(self._handle_event)

    def _handle_event(self, widget, content, buffers) -> None:
        if content.get("event") == "click":
            for handler in tuple(self._click_handlers):
                handler(content["object"])

    def on_click(self, handler: Callable, *, remove: bool = False) -> None:
        """Notify the handler on each click, including deselection."""
        if remove and handler in self._click_handlers:
            self._click_handlers.remove(handler)
        elif not remove and handler not in self._click_handlers:
            self._click_handlers.append(handler)

    def _layer_id(self, layer: str | None) -> str:
        ids = [item.get("id") or str(i) for i, item in enumerate(self._layers)]
        if layer is None and len(ids) == 1:
            return ids[0]
        if layer is None or layer not in ids:
            raise ValueError("Specify a valid layer ID")
        return layer

    def select(self, object_id: str, *, layer: str | None = None) -> None:
        ref = {"layerId": self._layer_id(layer), "objectId": object_id}
        if ref not in self.selected_objects:
            self.selected_objects = [*self.selected_objects, ref]

    def clear_selection(self) -> None:
        self.selected_objects = []

    def update(self) -> None:
        """Synchronize the current layer list with the frontend."""
        self._sync_layers.update()

    def _refresh_layers(self, change) -> None:
        self.update()

    def batch_update(self):
        """Coalesce layer edits into one synchronization."""
        return self._sync_layers.batch()

    def close(self) -> None:
        if hasattr(self, "_sync_layers"):
            self._sync_layers.detach()
            self.unobserve(self._refresh_layers, names="layers")
            del self._sync_layers
        super().close()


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
