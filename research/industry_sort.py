"""Extract one visible joint cap from a fixed excerpt. Requires FFmpeg, NumPy and OpenCV."""
import argparse
import hashlib
import json
import math
import statistics
import subprocess
from pathlib import Path

import cv2 as cv
import numpy as np

START, LENGTH, FPS = 9, 15, 10
SOURCE_HASH = "5b24b1382f76358076aa2993381969e19e596fefb270bdb391c9fec399011d03"
# Approximate visual readings from enlarged frame crops. Not held-out labels.
CHECKS = {0: (420, 204), 10: (373, 183), 20: (419, 206), 30: (387, 176),
          40: (418, 201), 60: (418, 201), 80: (430, 198), 90: (431, 198),
          100: (385, 174), 102: (392, 172), 115: (403, 172), 130: (372, 184)}


def encode(source, destination):
    if hashlib.sha256(source.read_bytes()).hexdigest() != SOURCE_HASH:
        raise ValueError("Expected the calibrated BRS2 Fanuc source")
    subprocess.run(["ffmpeg", "-y", "-v", "error", "-ss", str(START), "-i", str(source),
                    "-t", str(LENGTH), "-an", "-map", "0:v:0", "-map_metadata", "-1",
                    "-vf", "fps=30", "-c:v", "libx264", "-threads", "3", "-preset", "fast",
                    "-crf", "19", "-pix_fmt", "yuv420p", "-movflags", "+faststart",
                    str(destination)], check=True)


def locate(frame):
    """Red cap beside a dark motor housing. Reject competing red reflections."""
    b, g, r = cv.split(frame[120:250, 320:480].astype(np.int16))
    mask = ((r > 72) & (r-g > 40) & (r-b > 23) & (r > g*1.55) & (r > b*1.24))
    mask = cv.morphologyEx(mask.astype(np.uint8), cv.MORPH_CLOSE, np.ones((3, 3), np.uint8))
    _, _, stats, centers = cv.connectedComponentsWithStats(mask)
    candidates = []
    for (_, _, w, h, n), (u, v) in zip(stats[1:], centers[1:]):
        x, y = round(u)+320, round(v)+120
        if not (352 < x < 445 and 145 < y < 213 and n >= 50 and 5 <= w <= 32 and 12 <= h <= 40):
            continue
        dark = np.mean(frame[y-6:y+7, x+10:x+28].max(2) < 100)
        if dark >= 0.50:
            candidates.append([x, y, round(float(dark), 3)])
    return candidates[0] if len(candidates) == 1 else [None, None, 0]


def offset(frame, reference):
    # Estimate translation from a separate fixture to the left of the arm.
    match = cv.matchTemplate(frame[164:296, 180:281, 1], reference, cv.TM_CCOEFF_NORMED)
    _, quality, _, (x, y) = cv.minMaxLoc(match)
    return (x-30, y-34) if quality >= 0.80 else None


def hold_interval(points):
    """A full second within 5 px per axis, then two readings over 10 px away."""
    start = None
    streak = 0
    for i, point in enumerate(points):
        if point is None:
            start, streak = None, 0
            continue
        if start is None:
            recent = points[i-FPS:i+1]
            if i < FPS or None in recent:
                continue
            axes = list(zip(*recent))
            if all(max(axis)-min(axis) <= 5 for axis in axes):
                start = i-FPS
                center = tuple(statistics.median(axis) for axis in axes)
        else:
            streak = streak+1 if math.dist(point, center) > 10 else 0
            if streak == 2:
                return dict(start=start/FPS, confirmed=(start+FPS)/FPS, recovered=i/FPS)
    return None


def extract(path):
    video = cv.VideoCapture(str(path))
    frames, shifts, points = [], [], []
    try:
        if video.get(cv.CAP_PROP_FPS) != 30:
            raise ValueError("Expected 30 fps")
        for i in range(30*LENGTH):
            ok, frame = video.read()
            if not ok or frame.shape != (480, 854, 3):
                raise ValueError("Missing or unexpected frame")
            if i % 3:
                continue
            if not i:
                reference = frame[198:266, 210:251, 1].copy()
            shift = offset(frame, reference)
            mark = locate(frame)
            point = None
            if shift is not None and mark[2]:
                point = (mark[0]-shift[0], mark[1]-shift[1])
                if points and points[-1] and math.dist(points[-1], point) > 24:
                    point = None
            frames.append(mark if point else [None, None, 0])
            shifts.append(shift)
            points.append(point)
        if video.read()[0]:
            raise ValueError("Clip exceeds expected duration")
    finally:
        video.release()
    errors = [math.dist(frames[i][:2], expected) for i, expected in CHECKS.items() if frames[i][2]]
    return dict(fps=FPS, start=START, width=854, height=480, frames=frames,
                hold=hold_interval(points), backgroundOffsets=shifts,
                checks=dict(visualPx=CHECKS, compared=len(errors),
                            medianErrorPx=round(statistics.median(errors), 2) if errors else None,
                            maxErrorPx=round(max(errors), 2) if errors else None),
                source=dict(title="BRS2 Fanuc", credit="Marc Auledas Noguera",
                            archive="Wikimedia Commons", license="CC BY 4.0",
                            licenseUrl="https://creativecommons.org/licenses/by/4.0/",
                            sha256=SOURCE_HASH, changes="Silent excerpt, transcoded and sampled."),
                notes=[
                    "Pixel center of the red joint cap beside the black housing, not the gripper tip. Confidence is dark housing support, not a calibrated probability.",
                    "Frame i is at clip second i/10. Missing, ambiguous or inconsistent observations are [null,null,0]. No interpolation.",
                    "Subtract backgroundOffsets from image points for motion analysis only. This compensates approximate translation, not perspective.",
                    "Hold: at most 5 px span per axis over 1 s. Recovery: two consecutive samples over 10 px from that window's median. All hold times are clip seconds.",
                    "A slow image feature does not establish a machine fault, downtime or physical recovery. Visual checks are approximate readings from the same clip."
                ])


if __name__ == "__main__":
    parser = argparse.ArgumentParser()
    parser.add_argument("source", type=Path)
    parser.add_argument("output", type=Path)
    args = parser.parse_args()
    args.output.mkdir(parents=True, exist_ok=True)
    clip = args.output / "sort.mp4"
    encode(args.source, clip)
    (args.output / "sort.json").write_text(json.dumps(extract(clip), separators=(",", ":"))+"\n",
                                         encoding="utf-8")
