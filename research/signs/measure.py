"""Track three AddArt panel sequences using only the first quadrilateral as a seed.

Run with the original JPEGs and metadata sidecars in a local directory.
All subsequent annotations are kept out of the tracking loop and used for scoring.
"""

import argparse
import hashlib
import json
from pathlib import Path
import subprocess
import urllib.request

import cv2 as cv
import numpy as np

REVISION = "5ed4324ced2fe163fcf9a11c7b9ffba2e5b982e7"
URL = (
    "https://huggingface.co/datasets/vogloblinsky/addart-billboards/resolve/"
    + REVISION
    + "/"
)
CLIPS = {
    "2426": ("train", range(16)),
    "2428": ("train", range(16)),
    "9928": ("validation", range(60, 451, 30)),
}
cv.setNumThreads(1)
cv.setRNGSeed(626)
cv.ocl.setUseOpenCL(False)


def corners(p):
    return np.asarray(p, dtype=np.float32).reshape(4, 2)


def iou(p, q):
    common, _ = cv.intersectConvexConvex(p, q)
    union = cv.contourArea(p) + cv.contourArea(q) - common
    return min(1.0, max(0.0, common / union))


def estimate(prev, image, last, exterior=False):
    """Estimate motion around the frame of the sign, excluding most of its creative."""
    mask = np.zeros(prev.shape[:2], dtype=np.uint8)
    center = last.mean(axis=0)
    ring = ((1.22, 255), (1.04, 0)) if exterior else ((1.13, 255), (0.88, 0))
    for factor, color in ring:
        cv.fillConvexPoly(
            mask, np.rint(center + (last - center) * factor).astype(np.int32), color
        )
    pts = cv.goodFeaturesToTrack(
        prev, maxCorners=440, qualityLevel=0.003, minDistance=5, mask=mask, blockSize=5
    )
    if pts is None or len(pts) < 8:
        raise ValueError("Insufficient image features")
    args = dict(
        winSize=(23, 23),
        maxLevel=4,
        criteria=(cv.TERM_CRITERIA_EPS | cv.TERM_CRITERIA_COUNT, 35, 0.01),
    )
    nxt, ok, _ = cv.calcOpticalFlowPyrLK(prev, image, pts, None, **args)
    back, good, _ = cv.calcOpticalFlowPyrLK(image, prev, nxt, None, **args)
    keep = (
        (ok[:, 0] > 0)
        & (good[:, 0] > 0)
        & (np.linalg.norm(back - pts, axis=2)[:, 0] < 1.5)
    )
    if keep.sum() < 8:
        raise ValueError("Forward-backward check failed")
    h, inliers = cv.findHomography(
        pts[keep], nxt[keep], cv.RANSAC, 2.4, maxIters=3000, confidence=0.997
    )
    if h is None or int(inliers.sum()) < 8:
        raise ValueError("Insufficient geometric support")
    predicted = cv.perspectiveTransform(last[None], h)[0]
    if (
        not cv.isContourConvex(predicted)
        or not 0.60 < cv.contourArea(predicted) / cv.contourArea(last) < 1.6
    ):
        raise ValueError("Degenerate panel")
    return predicted, [int(inliers.sum()), int(keep.sum())]


def guarded(near, outside, support, previous):
    """Keep a second track on the housing, with no access to later labels."""
    divergence = np.linalg.norm(near - outside, axis=1).max() / np.sqrt(
        cv.contourArea(near)
    )
    weak = support[0] < 0.70 * support[1]
    return bool(previous or (weak and divergence > 0.15))


def texture(image, quad):
    transform = cv.getPerspectiveTransform(
        quad, corners([[0, 0], [119, 0], [119, 179], [0, 179]])
    )
    face = cv.warpPerspective(image, transform, (120, 180), flags=cv.INTER_LINEAR)
    return cv.GaussianBlur(face, (5, 5), 1.4)[12:-12, 8:-8]


def changed(a, b):
    if a is None:
        return None
    difference = np.mean(cv.absdiff(a, b).astype(np.float32), axis=2)
    return round(float((difference > 32).mean() * 100), 2)


def obtain(root, name, url, fetch):
    dest = root / name
    if not dest.exists() and fetch:
        with urllib.request.urlopen(URL + url, timeout=60) as src:
            body = src.read(16000000)
        dest.write_bytes(body)
    return dest


def compute(root, output, fetch=False, assets=False):
    clips = {}
    for key, (split, numbers) in CLIPS.items():
        sidecar = obtain(
            root, split + ".metadata.jsonl", "data/" + split + "/metadata.jsonl", fetch
        )
        meta = {
            r["file_name"]: r
            for r in (json.loads(line) for line in sidecar.read_text().splitlines())
        }
        rows, previous, before, initial = [], None, None, None
        for n in numbers:
            file = "IMG_" + key + "-frame-" + str(n).zfill(4) + ".jpg"
            path = obtain(root, file, "data/" + split + "/" + file, fetch)
            data = meta[file]
            assert (
                data["author"] == "Vincent Ogloblinsky"
                and data["license"] == "CC-BY-4.0"
            )
            assert data["source"] == "phone_video_frame" and len(data["panels"]) == 1
            assert data["panels"][0]["occlusion"] == "none"
            img = cv.imread(str(path), cv.IMREAD_COLOR | cv.IMREAD_IGNORE_ORIENTATION)
            assert img.shape[:2] == (data["height"], data["width"])
            gray = cv.cvtColor(img, cv.COLOR_BGR2GRAY)
            if previous is None:
                first = track = basic = housing = corners(data["panels"][0]["corners"])
                support = None
                fallback = False
            else:
                basic, close_support = estimate(previous, gray, basic)
                housing, outer_support = estimate(
                    previous, gray, housing, exterior=True
                )
                fallback = guarded(basic, housing, close_support, fallback)
                track, support = (
                    (housing, outer_support) if fallback else (basic, close_support)
                )
            patch = texture(img, track)
            if initial is None:
                initial = patch.copy()
            # Downstream annotations are exclusively for evaluation.
            annotation = corners(data["panels"][0]["corners"])
            rows.append(
                dict(
                    n=n,
                    truth=annotation.astype(float).tolist(),
                    track=np.round(track.astype(np.float64), 3).tolist(),
                    iou=round(iou(track, annotation) * 100, 3),
                    near=np.round(basic.astype(np.float64), 3).tolist(),
                    nearIou=round(iou(basic, annotation) * 100, 3),
                    exterior=fallback,
                    fixed=round(iou(first, annotation) * 100, 3),
                    drift=round(
                        float(np.linalg.norm(track - annotation, axis=1).mean()), 3
                    ),
                    support=support,
                    delta=changed(before, patch),
                    initial=changed(initial, patch),
                    sha256=hashlib.sha256(path.read_bytes()).hexdigest(),
                )
            )
            before, previous = patch, gray
            if assets:
                destination = output / "frames" / file.replace(".jpg", ".webp")
                destination.parent.mkdir(exist_ok=True)
                subprocess.run(
                    [
                        "cwebp",
                        "-quiet",
                        "-q",
                        "86",
                        "-m",
                        "5",
                        str(path),
                        "-o",
                        str(destination),
                    ],
                    check=True,
                )
        clips[key] = dict(
            width=data["width"], height=data["height"], split=split, frames=rows
        )
        print(
            key,
            len(rows),
            "subsequent mean IoU / fixed, lowest IoU, mean corner px",
            *[
                round(v, 2)
                for v in [
                    np.mean([r["iou"] for r in rows[1:]]),
                    np.mean([r["fixed"] for r in rows[1:]]),
                    min(r["iou"] for r in rows[1:]),
                    np.mean([r["drift"] for r in rows[1:]]),
                ]
            ],
        )
        print("delta", *[r["delta"] for r in rows])
    (output / "observations.json").write_text(
        json.dumps(dict(source=REVISION, clips=clips), separators=(",", ":")) + "\n"
    )


if __name__ == "__main__":
    ap = argparse.ArgumentParser()
    ap.add_argument("root", type=Path)
    ap.add_argument("output", type=Path)
    ap.add_argument("--fetch", action="store_true")
    ap.add_argument("--assets", action="store_true")
    args = ap.parse_args()
    args.root.mkdir(exist_ok=True, parents=True)
    args.output.mkdir(exist_ok=True, parents=True)
    compute(args.root, args.output, args.fetch, args.assets)
