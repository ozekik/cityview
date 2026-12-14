from __future__ import annotations

from abc import ABC, abstractmethod
from typing import Any, ClassVar


class BaseLayer(ABC):
    type: ClassVar[str]

    @abstractmethod
    def serialize(self) -> dict[str, Any]:
        """Return the widget's JSON-compatible layer payload."""
