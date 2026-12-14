from __future__ import annotations

from collections.abc import Iterator
from contextlib import contextmanager

import traitlets

from .cityjson import CityJSONLayer


class LayerSync:
    """Use independent widget traits for each payload and style.

    Reuse slots when a layer leaves. The full state remains available to new
    notebook outputs while normal updates only send modified traits.
    """

    def __init__(self, view) -> None:
        self.view = view
        self.slots: dict[CityJSONLayer, int] = {}
        self.depth = 0

    @contextmanager
    def batch(self) -> Iterator[None]:
        self.depth += 1
        try:
            yield
        finally:
            self.depth -= 1
            if not self.depth:
                self.update()

    def detach(self) -> None:
        for layer in self.slots:
            layer.unobserve(self.changed)
        self.slots.clear()

    def changed(self, change: dict) -> None:
        if self.depth:
            return
        layer = change["owner"]
        name = change["name"]
        if name == "id":
            self.update()
            return
        with self.view.hold_sync():
            slot = self.slots[layer]
            if name in ("format", "data", "url"):
                setattr(self.view, f"_source_{slot}", layer.source())
            else:
                setattr(self.view, f"_style_{slot}", layer.style())
            self.view._revision += 1

    def update(self) -> None:
        if self.depth:
            return
        view = self.view
        layers = [x for x in view.layers if isinstance(x, CityJSONLayer)]
        ids = [x.layer_id for x in layers]
        if len(set(ids)) != len(ids):
            raise ValueError("Layer IDs must be unique")
        with view.hold_sync():
            for layer in set(self.slots).difference(layers):
                slot = self.slots.pop(layer)
                layer.unobserve(self.changed)
                setattr(view, f"_source_{slot}", {})
                setattr(view, f"_style_{slot}", {})
            free = iter(sorted(set(range(len(layers))) - set(self.slots.values())))
            for layer in layers:
                if layer not in self.slots:
                    slot = next(free)
                    self.slots[layer] = slot
                    if not view.has_trait(f"_source_{slot}"):
                        view.add_traits(
                            **{
                                f"_{key}_{slot}": traitlets.Dict().tag(sync=True)
                                for key in ("source", "style")
                            }
                        )
                    layer.observe(self.changed)
                slot = self.slots[layer]
                setattr(view, f"_source_{slot}", layer.source())
                setattr(view, f"_style_{slot}", layer.style())
            view._layers = [
                {"id": x.layer_id, "slot": self.slots[x], "type": x.type}
                if isinstance(x, CityJSONLayer)
                else x.serialize()
                for x in view.layers
            ]
            active = {item.get("id") for item in view._layers}
            view.selected_objects = [
                ref for ref in view.selected_objects if ref["layerId"] in active
            ]
            view._revision += 1
