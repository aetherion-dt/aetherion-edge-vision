"""Post-study alignment diagnostic. Needs the pinned local data, no weights.

Parse original labels for both renders without the study label converter.
Compare a new OpenCV seek with each stored sequential-decode hash. Also
decode the same timestamp through PyAV and report color conversion differences.
No pixel threshold is used to remove observations or tune a model.
"""
from __future__ import annotations

from argparse import ArgumentParser
from hashlib import sha256
import json
from pathlib import Path
from statistics import median

if __package__:
    from . import zoom_source as z
else:
    import zoom_source as z


def verify_boxes(root, rows):
    checked = 0
    for i, pair in enumerate(z.SETS):
        for role in z.RENDERS:
            name = pair[role] + "/ground_truth.json"
            target = z.path(root, name)
            z.src.verify_file(target, z.INPUTS[name])
            raw = json.loads(target.read_bytes())
            for j, camera, frame, boxes, _ in rows:
                if i != j:
                    continue
                result = []
                for actor in raw[str(frame)]:
                    if actor["object type"] != "Person":
                        continue
                    box = actor["2d bounding box visible"].get(f"Camera_{camera:04d}")
                    if box is not None:
                        x, y, right, bottom = box
                        result.append([x, y, right + 1, bottom + 1])
                z.check(boxes == sorted(result), f"Box mismatch at {i}/{role}/{camera}/{frame}")
                checked += len(result)
            del raw
    z.check(checked == 14520, "Missing reference")
    return checked


def compare(root, index, key):
    import av
    import cv2
    i, camera, render = key
    name = z.movie(*key)
    path = z.path(root, name)
    z.src.verify_file(path, z.INPUTS[name])
    capture = cv2.VideoCapture(str(path), cv2.CAP_FFMPEG, [
        cv2.CAP_PROP_HW_ACCELERATION, cv2.VIDEO_ACCELERATION_NONE, cv2.CAP_PROP_N_THREADS, 2,
    ])
    z.check(capture.isOpened(), "OpenCV cannot open pinned stream")
    metrics = []
    try:
        with av.open(str(path), mode="r") as container:
            stream = container.streams.video[0]
            stream.codec_context.thread_count = 2
            z.check(stream.time_base * 15360 == 1 and stream.start_time == 0,
                    "Unexpected stream clock")
            for frame in z.FRAMES:
                earlier = frame - z.LAG
                pins = index[i, camera, frame][render][0]
                z.check(capture.set(cv2.CAP_PROP_POS_FRAMES, earlier), "OpenCV seek failed")
                container.seek(earlier * 512, stream=stream, backward=True)
                decoded = []
                for picture in container.decode(stream):
                    if picture.pts in (earlier * 512, frame * 512):
                        decoded.append(picture.to_ndarray(format="bgr24"))
                    if picture.pts >= frame * 512:
                        break
                z.check(len(decoded) == 2, f"Missing timestamp at {key}/{frame}")
                for t in range(earlier, frame + 1):
                    z.check(capture.grab(), "OpenCV seek decode failed")
                    if t in (earlier, frame):
                        j = int(t == frame)
                        ok, image = capture.retrieve()
                        z.check(ok and capture.get(cv2.CAP_PROP_PTS) == t and
                                sha256(image).hexdigest() == pins[j],
                                f"Frame mismatch at {key}/{t}")
                        diff = cv2.absdiff(decoded[j], image)
                        metrics.append((float(diff.mean()), int(diff.max())))
    finally:
        capture.release()
    return metrics


def main(root, file):
    data = json.loads(file.read_bytes())
    z.check(data["plan"] == z.PLAN_HASH, "Wrong plan")
    rows = data["rows"]
    index = {(i, camera, t): views for i, camera, t, _, views in rows}
    z.check(len(index) == len(rows) == 1140, "Missing or duplicate time")
    print("Reference boxes", verify_boxes(root, rows), flush=True)
    values = []
    for k, key in enumerate(z.keys(), 1):
        values.extend(compare(root, index, key))
        if k % 8 == 0:
            print("Views checked", k, "frames", len(values), flush=True)
    z.check(len(values) == 4560, "Incomplete frame check")
    print("SHA matches", len(values), "median of frame mean absolute channel differences",
          median(d[0] for d in values), "max absolute difference", max(d[1] for d in values))


if __name__ == "__main__":
    cli = ArgumentParser(description=__doc__)
    cli.add_argument("root", type=Path)
    cli.add_argument("--file", type=Path,
                     default=z.HERE.parent / "outputs" / "zoom-proposals.json")
    args = cli.parse_args()
    main(args.root.resolve(), args.file)
