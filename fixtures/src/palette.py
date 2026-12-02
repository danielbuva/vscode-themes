from __future__ import annotations

import colorsys
from dataclasses import dataclass, field
from typing import Iterator

HUE_STEP = 30  # degrees


@dataclass(frozen=True)
class Swatch:
    """A named color with an optional weight."""

    name: str
    hex: str
    weight: float = 1.0
    tags: list[str] = field(default_factory=list)

    @property
    def rgb(self) -> tuple[int, int, int]:
        value = int(self.hex.lstrip("#"), 16)
        return (value >> 16) & 0xFF, (value >> 8) & 0xFF, value & 0xFF

    @classmethod
    def from_hue(cls, name: str, hue: float) -> "Swatch":
        r, g, b = colorsys.hls_to_rgb(hue / 360, 0.65, 1.0)
        return cls(name, f"#{int(r * 255):02x}{int(g * 255):02x}{int(b * 255):02x}")


def wheel(start: float = 0, *, count: int = 12) -> Iterator[Swatch]:
    for i in range(count):
        hue = (start + i * HUE_STEP) % 360
        if hue in (60, 180) and not i:
            continue
        yield Swatch.from_hue(f"hue-{hue:.0f}", hue)


if __name__ == "__main__":
    print([s.rgb for s in wheel(330, count=3)], None, True)
