"""Build silent diagnostic excerpts and matched person detections. Run from repo root."""

import ast
import json
from pathlib import Path
import subprocess
import sys
from time import perf_counter
import cv2
import numpy as np
import detector_trial as trial

CASES = [
    ("G424", "court", 93),
    ("bridge", "75155627", 32),
    ("G423", "passage", 160),
    ("G340", "lot", 270),
]
ROOT = Path("media/watch")
CUTS = [0.35, 0.51]


def references(folder, key, start):
    if key == "bridge":
        return None

    def records(kind):
        path = next(folder.glob("*" + key + "." + kind + ".yml"))
        for row in path.read_text().splitlines():
            if row.startswith("- {"):
                yield ast.literal_eval(row[2:])[kind]

    ids = {x["id1"] for x in records("types") if "person" in x["cset3"]}
    out = [[] for _ in range(50)]
    for x in records("geom"):
        f = x["ts0"] - 30 * start
        if x["id1"] in ids and 0 <= f < 300 and f % 6 == 0:
            out[f // 6].append(
                [
                    round(float(n) / d, 6)
                    for n, d in zip(x["g0"].split(), [1920, 1080] * 2)
                ]
                + [x["id1"]]
            )
    result = []
    for frame in out:
        unique = {}
        for *box, actor in frame:
            k = tuple(box)
            unique[k] = actor if k not in unique else None
        result.append([list(k) + [actor] for k, actor in unique.items()])
    return result


def build(src, folder):
    ROOT.mkdir(exist_ok=True)
    for key, name, start in CASES:
        source = src / (
            "commons/75155627.webm"
            if key == "bridge"
            else "meva/original/" + name + ".avi"
        )
        dest = ROOT / (key + ".mp4")
        subprocess.run(
            [
                "ffmpeg",
                "-loglevel",
                "error",
                "-y",
                "-ss",
                str(start),
                "-i",
                str(source),
                "-t",
                "10",
                "-an",
                "-map_metadata",
                "-1",
                "-vf",
                "pad=iw:1080:0:0,fps=15,scale=1280:720",
                "-c:v",
                "libx264",
                "-pix_fmt",
                "yuv420p",
                "-crf",
                "18",
                "-g",
                "15",
                "-movflags",
                "+faststart",
                str(dest),
            ],
            check=True,
        )
        cap = cv2.VideoCapture(str(dest))
        cap.set(1, 90)
        cv2.imwrite(str(ROOT / (key + ".jpg")), cv2.resize(cap.read()[1], (640, 360)))
        cap.release()
        print(key, flush=True)
        folder[key] = dict(
            start=start,
            original=trial.digest(source),
            clip=trial.digest(dest),
            ref=references(src / "meva", key, start),
        )


def measure(folder):
    for model, (path, sha) in enumerate(
        [(Path("work/offline/scale.onnx"), trial.SHA), (trial.RT, trial.RT_SHA)]
    ):
        if trial.digest(path) != sha:
            raise ValueError(path)
        net = trial.session(path)
        for key, item in folder.items():
            cap = cv2.VideoCapture(str(ROOT / (key + ".mp4")))
            frames = []
            elapsed = []
            for f in range(150):
                ok, image = cap.read()
                if not ok:
                    raise ValueError(key)
                if f % 3:
                    continue
                if f == 0:
                    trial.infer(net, image, bool(model))
                t = perf_counter()
                rows = trial.infer(net, image, bool(model))
                elapsed.append((perf_counter() - t) * 1000)
                frames.append(
                    [
                        [round(n, 6) for n in row]
                        for row in rows
                        if row[4] >= CUTS[model]
                    ]
                )
            cap.release()
            item.setdefault("boxes", []).append(frames)
            item.setdefault("cpuMedianMs", []).append(
                round(float(np.median(elapsed)), 2)
            )
            print(key, model, sum(map(len, frames)), flush=True)


def evaluate(item):
    # Annotations are partial. Count matches, never classify unmatched proposals as errors.
    refs = item.pop("ref")
    if refs is None:
        return

    def iou(a, b):
        w, h = [max(0, min(a[i + 2], b[i + 2]) - max(a[i], b[i])) for i in (0, 1)]
        return (
            w
            * h
            / max(1e-10, sum((r[2] - r[0]) * (r[3] - r[1]) for r in [a, b]) - w * h)
        )

    item["labels"] = list(map(len, refs))
    item["matched"] = []
    labels = []
    for model, frames in enumerate(item["boxes"]):
        counts = []
        for frame, targets in zip(frames, refs):
            ids = []
            pool = targets.copy()
            for box in frame:
                ids.append(None)
                if not pool:
                    continue
                best = max(pool, key=lambda a: iou(a, box))
                if iou(best, box) >= 0.5:
                    ids[-1] = best[-1]
                    pool.remove(best)
            if not model:
                labels.append(ids)
            counts.append(len(targets) - len(pool))
        item["matched"].append(counts)
    # Compare the same labeled endpoints on either side of a deliberately omitted tick.
    # Never write source identities or per-person match maps.
    script = """const c=require('./watch-core.js'), rows=JSON.parse(require('fs').readFileSync(0,'utf8'));
    console.log(JSON.stringify([false,true].map(join=>c.series(rows,join,true).map(f=>f.map(p=>p.id)))));"""
    tracks = json.loads(
        subprocess.check_output(
            ["node", "-e", script], input=json.dumps(item["boxes"][0]).encode()
        )
    )
    pairs = 0
    correct = [0, 0]
    wrong = [0, 0]
    for i in range(2, len(labels) - 1, 5):
        before, after = labels[i - 1], labels[i + 1]
        for j, actor in enumerate(before):
            if actor is None:
                continue
            if actor in after:
                pairs += 1
            for m, seq in enumerate(tracks):
                prev = seq[i - 1][j]
                if prev not in seq[i + 1]:
                    continue
                linked = after[seq[i + 1].index(prev)]
                if linked is not None:
                    if linked == actor:
                        correct[m] += 1
                    else:
                        wrong[m] += 1
    item["links"] = dict(pairs=pairs, correct=correct, wrong=wrong)


if __name__ == "__main__":
    folder = {}
    build(Path(sys.argv[1]), folder)
    measure(folder)
    for item in folder.values():
        evaluate(item)
    Path("outputs/watch.json").write_text(
        json.dumps(
            dict(fps=5, models=trial.NAMES, cuts=CUTS, cases=folder),
            separators=(",", ":"),
        )
        + "\n"
    )
