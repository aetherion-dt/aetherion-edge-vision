"""Align two approaches to one USB-A plug in REBOOT episode zero.

Run with the directory containing the published USB-A_recovery_install tree
and an output file. No weights or adaptive thresholds are fitted here.
"""
import argparse
from pathlib import Path

import cv2
import numpy as np

from frames import pack
from grip import BENCH, WRIST, Sessions

OFFSETS = list(range(-36, 73, 2))
DATASET = "USB-A_recovery_install"


def edges(image, threshold=51):
    """Three separate dark runs on one image row, only while tips are visible."""
    row = cv2.cvtColor(image, cv2.COLOR_BGR2GRAY)[300]
    switch = np.diff(np.r_[0, (row < threshold).astype(np.int32), 0])
    runs = [
        (int(i), int(j - 1))
        for i, j in zip(np.flatnonzero(switch > 0), np.flatnonzero(switch < 0), strict=True)
        if j - i >= 8 and 105 <= i and j <= 495
    ]
    if len(runs) != 3:
        return None
    # Windows follow the left and right jaws of this wrist camera only.
    left = [p for p in runs if 239 <= p[0] <= 335 and p[1] <= 347]
    right = [p for p in runs if 350 <= p[0] <= 442 and p[1] - p[0] < 27]
    if len(left) != 1 or len(right) != 1:
        return None
    plug = next(p for p in runs if p not in (left[0], right[0]))
    return [left[0][1], right[0][0], *plug]


def samples(reader):
    joint = reader.joint(0)
    crossings = np.flatnonzero((joint[:-1] > 10) & (joint[1:] <= 10)) + 1
    starts = [int(n) for n in crossings[:2]]
    if starts != [154, 267]:
        raise ValueError("Unexpected joint trace")
    indices = [f + delta for f in starts for delta in OFFSETS]
    keys = [(0, f) for f in indices]
    views = reader.read(WRIST, keys), reader.read(BENCH, keys)
    depth = reader.depth(WRIST, 0, indices)
    for i, (w, wrist), (b, bench), z in zip(indices, *views, depth, strict=True):
        if w != b or w != (0, i) or z.shape != (480, 640) or z.dtype != np.uint16:
            raise ValueError("Unmatched source images")
        reference = starts[int(i >= starts[1] + OFFSETS[0])]
        delta = i - reference
        # Sample native returns at the center of each 3 x 3 block. No filling.
        grid = z[1::3, 1:639:3].copy()
        grid[(grid < 460) | (grid > 3600)] = 0
        assert grid.shape == (160, 213)
        # Retain only the workstation in the context camera.
        context = cv2.resize(bench[28:412, 70:582], (400, 300), interpolation=cv2.INTER_AREA)
        # Outside this short interval the object can merge with a jaw on this row.
        segments = edges(wrist) if -24 <= delta <= 6 else None
        hints = [edges(wrist, q) for q in (45, 65)] if delta == 0 else None
        if delta == 0 and not (segments and all(hints)):
            raise ValueError("Check original wrist image")
        yield {
            "f": i,
            "delta": delta,
            "joint": round(float(joint[i]), 4),
            "edges": segments,
            "sensitivity": hints,
            "valid": int(np.count_nonzero(grid)),
        }, wrist, context, grid


def write(reader, path):
    pack(
        path,
        dict(source="REBOOT", key="usb-pair", hz=30, reference=[154, 267],
             revision="cfa3498a3982eb24554e88e77140247871eee3eb", offsets=OFFSETS),
        samples(reader),
    )


if __name__ == "__main__":
    parser = argparse.ArgumentParser()
    parser.add_argument("parent", type=Path)
    parser.add_argument("output", type=Path)
    options = parser.parse_args()
    write(Sessions(options.parent / DATASET), options.output)
