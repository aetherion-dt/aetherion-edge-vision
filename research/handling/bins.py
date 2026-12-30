"""Extract photographed stages and the independent, ordered tool paths for one cycle.

Use the extracted 08_2025 directory. bins.json pins the 35 files by SHA256.
No inference of contact, motion between photos or task outcome.
"""

import argparse
import json
from hashlib import sha256
from pathlib import Path

import cv2
import numpy as np
from frames import pack, thin
from numeric import decode

CASES = {"pouch": 29358, "narrow": 29359, "blue": 29360, "ribbon": 29363, "knot": 29366}
FILES = json.loads(Path(__file__).with_name("bins.json").read_text())
STAGES = ["pre", "mid", "post"]
ACTIONS = [
    "BX_CLEAR_BIN_BEFORE_APPROACH",
    "ITEM_PUSH",
    "PREPARE_TO_SEEK_WALL",
    "WALL_SEEK",
    "FOLLOW_WALL",
    "EXTEND_BLADE",
]


def points(rows):
    xyz = np.array([[r[k] for k in "xyz"] for r in rows])
    assert xyz.ndim == 2 and xyz.shape[1] == 3 and np.isfinite(xyz).all()
    return xyz


def tracks(cycle):
    arm = points(cycle["single_cycle_arm_motion"]["arm_translation"])
    blade = cycle["single_cycle_blade_motion"]["blade_translation"]
    assert blade.shape == arm.shape and np.isfinite(blade).all()
    spans = []
    steps = [v["action"] for v in cycle["action_sequence"]]
    assert steps[1:] == ACTIONS[1:] and steps[0] in (ACTIONS[0], "APPROACH")
    for step in cycle["action_sequence"]:
        group = points(step["blade_translations"])
        other = points(step["arm_translations"])
        matches = [
            int(j)
            for j in np.flatnonzero(np.all(blade == group[0], axis=1))
            if np.array_equal(blade[j : j + len(group)], group)
            and np.array_equal(arm[j : j + len(group)], other)
        ]
        assert len(matches) == 1
        start = matches[0]
        assert not spans or spans[-1][1] <= start
        spans.append([start, start + len(group)])
    # Capture all samples, including unannotated gaps in the action list.
    return {
        "arm": arm.round(6).tolist(),
        "blade": blade.round(6).tolist(),
        "actions": spans,
        "approach": steps[0] == "APPROACH",
    }


def read(folder, relative):
    raw = (folder / relative).read_bytes()
    if sha256(raw).hexdigest() != FILES[folder.name][relative]:
        raise ValueError("Unknown release or incomplete input")
    return raw


def inspect(folder, cycle, stage):
    def photo(name):
        return cv2.imdecode(
            np.frombuffer(read(folder, name), np.uint8), cv2.IMREAD_UNCHANGED
        )

    z = photo(f"bin_depth_images/ped_{stage}.png")
    rgb = photo(f"bin_images/ped_{stage}.jpg")
    assert z.shape == rgb.shape[:2] and z.dtype == np.uint16
    left, top, right, bottom = cycle["bin_crop"][stage]
    assert z.shape == (bottom - top, right - left)
    # Approximate one camera model for all three frames. Use the supplied
    # mid-stow intrinsics. Rebase the principal point separately at each crop.
    cal = cycle["calibration"]["mid"]
    camera = cal["camera_matrix"].copy()
    camera[:2, 2] -= [left, top]
    h, w = z.shape
    k = min(640 / w, 480 / h)
    target = camera.copy()
    target[:2, :] *= k
    target[:2, 2] += [(640 - k * w) * 0.5, (480 - k * h) * 0.5]
    x, y = cv2.initUndistortRectifyMap(
        camera, cal["distortion"], None, target, (640, 480), cv2.CV_32FC1
    )
    image = cv2.remap(rgb, x, y, cv2.INTER_LINEAR, borderValue=(20, 26, 32))
    nearest = cv2.remap(z, x, y, cv2.INTER_NEAREST, borderValue=0)
    mask = (x >= 0) & (x <= w - 1) & (y >= 0) & (y <= h - 1)
    nearest[~mask] = 0
    model = target[0, 0], target[1, 1], target[0, 2], target[1, 2]
    row = {
        "f": STAGES.index(stage),
        "stage": stage,
        "intrinsic": model,
        "available": int(mask[2::4, 2::4].sum()),
    }
    return row, image, None, thin(nearest)


def build(root, output):
    for key, n in CASES.items():
        folder = root / f"ENGAGE_WALL_INSERT_run_{n}"
        cycle = decode(read(folder, "cycle_data/cycle_data.pkl"))
        poses = tracks(cycle)
        rows = [inspect(folder, cycle, k) for k in STAGES]
        samples = np.concatenate([g[g > 0] for *_, g in rows])
        lo, pivot, hi = np.percentile(samples, [3, 50, 97]).astype(int).tolist()
        assert lo < pivot < hi
        meta = {
            "source": "Vulcan",
            "key": key,
            "trial": n,
            "hz": 1,
            "trajectory": poses,
            "pivot": pivot,
            "zRange": [lo, hi],
        }
        pack(output / (key + ".bin"), meta, rows)


if __name__ == "__main__":
    parser = argparse.ArgumentParser(description=__doc__)
    parser.add_argument("input", type=Path)
    parser.add_argument("output", type=Path)
    args = parser.parse_args()
    build(args.input, args.output)
