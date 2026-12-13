"""Decode a local video and extract COCO-17 with RTMPose/ONNX Runtime."""
import argparse
import json
import math
import os
from pathlib import Path

import cv2
from rtmlib import Body


def main():
    parser = argparse.ArgumentParser(description=__doc__)
    parser.add_argument("video", type=Path)
    parser.add_argument("output", type=Path)
    parser.add_argument("--mask-bottom", type=float, default=0,
                        help="Mask this fraction of image rows before inference")
    args = parser.parse_args()
    if not 0 <= args.mask_bottom < 1:
        parser.error("--mask-bottom must be in [0, 1)")
    if args.video.resolve() == args.output.resolve():
        parser.error("Input and output must differ")
    os.environ.setdefault("XDG_CACHE_HOME", str(Path(__file__).resolve().parents[1] / "work" / "cache"))
    video = cv2.VideoCapture(str(args.video))
    fps = video.get(cv2.CAP_PROP_FPS)
    if not video.isOpened() or not math.isfinite(fps) or fps <= 0:
        parser.error("Cannot open video with a valid frame rate")
    model = Body(mode="lightweight", backend="onnxruntime", device="cpu")
    frames = []
    try:
        while True:
            ok, image = video.read()
            if not ok:
                break
            height, width = image.shape[:2]
            if args.mask_bottom:
                image[math.ceil(height * (1 - args.mask_bottom)):] = 0
            points, scores = model(image)
            # Leave ambiguous multi-person frames unassigned.
            pose = []
            if len(points) == len(scores) == 1 and len(points[0]) == 17:
                pose = [[float(x / width), float(y / height), float(score)]
                        for (x, y), score in zip(points[0], scores[0])]
                if not all(math.isfinite(value) for joint in pose for value in joint):
                    pose = []
            frames.append(pose)
    finally:
        video.release()
    if not frames:
        parser.error("No decoded frames")
    payload = dict(schema="coco17-v1", source="RTMPose-s + YOLOX-tiny", fps=fps,
                   width=width, height=height, frames=frames, rgb_mask_bottom=args.mask_bottom)
    with args.output.open("x", encoding="utf-8") as output:
        json.dump(payload, output, allow_nan=False, separators=(",", ":"))
    print(f"{sum(bool(frame) for frame in frames)}/{len(frames)} unambiguous pose frames at {fps:g} FPS")


if __name__ == "__main__":
    main()
