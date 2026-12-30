"""Motion in selected ARMBench defect clips, with one nominal comparison.

Frame numbers are decoded in presentation order. The crops and the two
inspection rectangles were chosen after viewing footage, not detected.
Optical flow gives image displacement only. No depth is inferred here.
"""

import argparse
from pathlib import Path

import av
import cv2
import numpy as np
from frames import pack

# Archive member ID, crop x, inclusive range, source onset(s),
# inspection windows on the 640-by-480 replay, in x, y, w, h order.
CASES = {
    "carton": (
        "002027001661355275585",
        464,
        24,
        93,
        [54],
        [[142, 118, 173, 167], [326, 212, 160, 142]],
    ),
    "book": (
        "009120001664973533276",
        460,
        6,
        73,
        [21, 32],
        [[220, 201, 105, 202], [329, 184, 130, 176]],
    ),
    "leaf": (
        "007005001655857460644",
        370,
        25,
        89,
        [36, 57],
        [[164, 135, 113, 158], [284, 154, 127, 137]],
    ),
    "flap": (
        "008134001656992144116",
        450,
        12,
        76,
        [28],
        [[58, 132, 127, 161], [197, 133, 125, 121]],
    ),
    "nominal": (
        "004094001652719445047",
        412,
        18,
        92,
        [],
        [[97, 146, 128, 147], [238, 137, 135, 130]],
    ),
}


def correspondences(before, after, box):
    x, y, w, h = box
    mask = np.zeros_like(before)
    mask[y : y + h, x : x + w] = 255
    args = {"winSize": (21, 21), "maxLevel": 3}
    a = cv2.goodFeaturesToTrack(
        before, maxCorners=56, qualityLevel=0.01, minDistance=9, mask=mask, blockSize=7
    )
    if a is None:
        return []
    b, ok, error = cv2.calcOpticalFlowPyrLK(before, after, a, None, **args)
    rev, good, _ = cv2.calcOpticalFlowPyrLK(after, before, b, None, **args)
    tracks = []
    for start, end, back, flag, flag_rev, err in zip(
        a[:, 0], b[:, 0], rev[:, 0], ok[:, 0], good[:, 0], error[:, 0], strict=True
    ):
        if not (flag and flag_rev and err < 30 and np.linalg.norm(start - back) < 1.2):
            continue
        if not (0 <= end[0] < 640 and 0 <= end[1] < 480):
            continue
        if np.linalg.norm(end - start) <= 82:
            tracks.append(np.rint(np.r_[start, end]).astype(int).tolist())
    return tracks


def motion(a, b, regions):
    values, vectors = [], []
    for box in regions:
        x, y, w, h = box
        tracks = correspondences(a, b, box)
        delta = cv2.absdiff(a[y : y + h, x : x + w], b[y : y + h, x : x + w])
        values.append(round(100 * float((delta >= 24).mean()), 2))
        vectors.append(tracks)
    return values, vectors


def frames(path, config):
    _, x, first, last, _, boxes = config
    previous = None
    with av.open(str(path)) as stream:
        for t, frame in enumerate(stream.decode(video=0)):
            if t > last:
                break
            if t < first:
                continue
            image = frame.to_ndarray(format="bgr24")
            assert image.shape == (560, 1280, 3)
            rgb = cv2.resize(
                image[:, x : x + 748], (640, 480), interpolation=cv2.INTER_AREA
            )
            overview = cv2.resize(image, (400, 175), interpolation=cv2.INTER_AREA)
            grey = cv2.cvtColor(rgb, cv2.COLOR_BGR2GRAY)
            if previous is None:
                values, vectors = [None, None], [[], []]
            else:
                values, vectors = motion(previous, grey, boxes)
            previous = grey
            yield (
                {
                    "f": t,
                    "ms": round(float(frame.time) * 1000),
                    "change": values,
                    "tracks": vectors,
                },
                rgb,
                overview,
                None,
            )
    assert t >= last


def build(source, output, key):
    config = CASES[key]
    pick, x, first, last, events, boxes = config
    assert all(first <= t <= last for t in events)
    meta = {
        "key": key,
        "source": "ARMBench",
        "pick": pick,
        "hz": 30,
        "stride": 1,
        "onset": events,
        "crop": [x, 0, 748, 560],
        "windows": boxes,
    }
    pack(output / (key + ".bin"), meta, frames(source, config))


if __name__ == "__main__":
    parser = argparse.ArgumentParser(description=__doc__)
    parser.add_argument("source", type=Path, help="Folder of <pick_id>.mp4 clips")
    parser.add_argument("output", type=Path)
    args = parser.parse_args()
    for name, (pick, *_) in CASES.items():
        build(args.source / (pick + ".mp4"), args.output, name)
