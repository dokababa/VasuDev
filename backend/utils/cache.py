"""Tiny in-memory TTL cache.

Used everywhere we hit GDELT/USGS/etc. so we don't hammer free APIs
on every request. Keeps things simple — no Redis needed for v1.
"""

import time
from typing import Any, Optional


class TTLCache:
    def __init__(self, ttl: int = 900):
        self.ttl = ttl
        self._store: dict[str, tuple[float, Any]] = {}

    def get(self, key: str) -> Optional[Any]:
        entry = self._store.get(key)
        if not entry:
            return None
        expires_at, value = entry
        if time.time() > expires_at:
            self._store.pop(key, None)
            return None
        return value

    def set(self, key: str, value: Any, ttl: Optional[int] = None) -> None:
        expires_at = time.time() + (ttl if ttl is not None else self.ttl)
        self._store[key] = (expires_at, value)

    def clear(self) -> None:
        self._store.clear()
