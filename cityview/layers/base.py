from __future__ import annotations

from typing import Any, ClassVar
from uuid import uuid4

import traitlets


class BaseLayer(traitlets.HasTraits):
    type: ClassVar[str]
    id = traitlets.Unicode(allow_none=True, default_value=None)
    visible = traitlets.Bool(True)
    opacity = traitlets.Float(1.0, min=0.0, max=1.0)

    def __init__(self, **kwargs: Any) -> None:
        self._uid = uuid4().hex
        super().__init__(**kwargs)

    @property
    def layer_id(self) -> str:
        return self.id or self._uid

    def serialize(self) -> dict[str, Any]:
        """Return the widget's JSON-compatible layer payload."""
        raise NotImplementedError
