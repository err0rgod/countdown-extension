"""Generate extension icons: dark rounded square with a white clock face.

Pure stdlib (zlib + struct) PNG writer — no Pillow dependency.
Run: python scripts/generate_icons.py
"""

import struct
import zlib
from pathlib import Path

SIZES = [16, 32, 48, 128]
BG = (20, 20, 20, 255)
FG = (242, 242, 242, 255)


def make_png(size: int) -> bytes:
    cx = cy = (size - 1) / 2
    radius = size * 0.42
    ring_w = max(1.2, size * 0.07)
    hand_w = max(1.0, size * 0.06)

    def dist_to_segment(px, py, x1, y1, x2, y2):
        dx, dy = x2 - x1, y2 - y1
        length_sq = dx * dx + dy * dy
        if length_sq == 0:
            return ((px - x1) ** 2 + (py - y1) ** 2) ** 0.5
        t = max(0, min(1, ((px - x1) * dx + (py - y1) * dy) / length_sq))
        return ((px - (x1 + t * dx)) ** 2 + (py - (y1 + t * dy)) ** 2) ** 0.5

    rows = []
    for y in range(size):
        row = bytearray([0])  # filter byte
        for x in range(size):
            d = ((x - cx) ** 2 + (y - cy) ** 2) ** 0.5
            pixel = BG
            if radius - ring_w <= d <= radius:
                pixel = FG
            # hour hand: center -> 12 o'clock
            if dist_to_segment(x, y, cx, cy, cx, cy - radius * 0.55) <= hand_w / 2:
                pixel = FG
            # minute hand: center -> 3 o'clock
            if dist_to_segment(x, y, cx, cy, cx + radius * 0.75, cy) <= hand_w / 2:
                pixel = FG
            row.extend(pixel)
        rows.append(bytes(row))

    def chunk(tag: bytes, data: bytes) -> bytes:
        return struct.pack(">I", len(data)) + tag + data + struct.pack(">I", zlib.crc32(tag + data))

    ihdr = struct.pack(">IIBBBBB", size, size, 8, 6, 0, 0, 0)
    idat = zlib.compress(b"".join(rows), 9)
    return b"\x89PNG\r\n\x1a\n" + chunk(b"IHDR", ihdr) + chunk(b"IDAT", idat) + chunk(b"IEND", b"")


def main():
    out = Path(__file__).resolve().parent.parent / "icons"
    out.mkdir(exist_ok=True)
    for size in SIZES:
        (out / f"icon-{size}.png").write_bytes(make_png(size))
        print(f"wrote icons/icon-{size}.png")


if __name__ == "__main__":
    main()
