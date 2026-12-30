"""Encode independently seekable RGB frames and their matching depth samples.

The header lists the three byte counts per frame. All indices refer to source
frames, never to a rescaled movie clock. Optional context images and depth
planes can be absent. WebP carries no audio or original EXIF data.
"""

from __future__ import annotations

import json
import struct
import zlib
from hashlib import sha256
from pathlib import Path

import cv2
import numpy as np


def webp(image, quality):
    if image is None:
        return b""
    assert image.dtype == np.uint8 and image.ndim == 3 and image.shape[2] == 3
    ok, data = cv2.imencode(".webp", image, [cv2.IMWRITE_WEBP_QUALITY, quality])
    if not ok:
        raise ValueError("WebP encoding failed")
    return data.tobytes()


def thin(depth, stride=4):
    """Strided native samples. Retain holes. No inpainting or unit changes."""
    h, w = depth.shape
    assert h % stride == 0 and w % stride == 0 and depth.dtype == np.uint16
    return depth[stride // 2 :: stride, stride // 2 :: stride].copy()


def pack(path, meta, observations):
    rows, blobs = [], []
    shape = None
    for row, rgb, overview, grid in observations:
        assert not rows or row["f"] > rows[-1]["f"]
        if grid is not None:
            assert grid.dtype == np.uint16
            raw = grid.astype("<u2").tobytes()
            plane = zlib.compress(raw, 6)
            assert zlib.decompress(plane) == raw
        else:
            plane = b""
        sizes = [*rgb.shape[1::-1], *(grid.shape[::-1] if grid is not None else (0, 0))]
        if shape is None:
            shape = sizes
        assert shape == sizes
        parts = (webp(rgb, 83), webp(overview, 74), plane)
        blobs.extend(parts)
        rows.append({**row, "bytes": list(map(len, parts))})
    assert rows
    header = json.dumps(
        dict(version=1, **meta, shape=shape, frames=rows),
        allow_nan=False,
        separators=(",", ":"),
    ).encode()
    output = Path(path)
    output.parent.mkdir(parents=True, exist_ok=True)
    output.write_bytes(struct.pack("<I", len(header)) + header + b"".join(blobs))
    print(
        output.name,
        len(rows),
        output.stat().st_size,
        sha256(output.read_bytes()).hexdigest(),
    )
