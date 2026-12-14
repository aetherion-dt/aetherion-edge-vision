"""One-class paired trial on the existing COCO slice. No RGB images are saved to git."""

import argparse
import hashlib
import json
from pathlib import Path
from time import perf_counter_ns

import cv2
import numpy as np
import onnxruntime as ort

from compare_data import CACHE, download, photo
from model_duel import iou
from scale_trial import cohort, URL, SHA


RT = Path("work/evidence/rtv4/rtv4-s.onnx")
RT_SHA = "377e66aff187f6b6b69d51932eebd7dc0303e914f470f05759eca929a8cd8360"
THRESHOLDS = [0.15, 0.25, 0.35, 0.45, 0.55, 0.65, 0.75, 0.85]
NAMES = ["YOLO26s", "RT-DETRv4-S"]
REPEAT = 3
BOOTSTRAPS = 2000
SEED = 26


def digest(path):
    return hashlib.sha256(path.read_bytes()).hexdigest()


def session(path):
    cfg = ort.SessionOptions()
    cfg.intra_op_num_threads = 4
    cfg.inter_op_num_threads = 1
    return ort.InferenceSession(str(path), cfg, providers=["CPUExecutionProvider"])


def infer(net, image, transformer, *, swap_geometry=False):
    height, width = image.shape[:2]
    square = transformer != swap_geometry
    if square:
        # Upstream deployment resizes directly to a square and scales xyxy by original size.
        pixels = cv2.resize(image, (640, 640), interpolation=cv2.INTER_LINEAR)
    else:
        ratio = 640 / max(height, width)
        w, h = round(width * ratio), round(height * ratio)
        x, y = (640 - w) // 2, (640 - h) // 2
        pixels = np.full((640, 640, 3), 114, dtype=np.uint8)
        pixels[y : y + h, x : x + w] = cv2.resize(image, (w, h))
    blob = cv2.dnn.blobFromImage(pixels, 1 / 255, swapRB=True)
    pred = net.run(None, {"images": blob})[0][0]
    if pred.shape != (300, 6) or not np.isfinite(pred).all():
        raise ValueError("Expected finite [300,6] xyxy, score, class")
    pred = pred[(pred[:, 5] == 0) & (pred[:, 4] >= min(THRESHOLDS))].astype(float)
    # RT exports normalized coordinates. YOLO exports pixels in the 640-square input.
    if square and not transformer:
        pred[:, :4] /= 640
    if not square:
        if transformer:
            pred[:, :4] *= 640
        pred[:, [0, 2]] = (pred[:, [0, 2]] - x) / w
        pred[:, [1, 3]] = (pred[:, [1, 3]] - y) / h
    pred[:, :4] = np.clip(pred[:, :4], 0, 1)
    return sorted(pred[:, :5].tolist(), key=lambda row: -row[-1])


def score(boxes, meta, annotations, cuts=THRESHOLDS):
    """Match once from highest to lowest score. Lower cutoffs cannot alter earlier matches."""
    w, h = meta["width"], meta["height"]
    pool = [
        ([x / w, y / h, (x + bw) / w, (y + bh) / h], bw * bh < 1024)
        for x, y, bw, bh in (a["bbox"] for a in annotations)
    ]
    hits = []
    for *box, confidence in sorted(boxes, key=lambda row: -row[-1]):
        overlap, j = max(
            ((iou(box, gt), j) for j, (gt, _) in enumerate(pool)), default=(0, -1)
        )
        small = pool.pop(j)[1] if overlap >= 0.50 else None
        hits.append((confidence, small))
    return [
        [
            sum(s is not None for p, s in hits if p >= t),
            sum(s is None for p, s in hits if p >= t),
            sum(bool(s) for p, s in hits if p >= t),
        ]
        for t in cuts
    ]


def summarize(rows):
    a = np.array([r[4] for r in rows], dtype=np.int64)
    totals = np.array([r[1:3] for r in rows])
    ms = np.array([r[3] for r in rows]).transpose(1, 0, 2)
    boot = np.random.default_rng(SEED).integers(
        0, len(rows), size=(BOOTSTRAPS, len(rows))
    )
    denom = totals[boot, 1].sum(1)
    result = []
    for i, t in enumerate(THRESHOLDS):
        changes = a[:, 1, i, 2] - a[:, 0, i, 2]
        pp = 100 * changes[boot].sum(1) / denom
        result.append(
            dict(
                threshold=t,
                counts=a[:, :, i].sum(0).tolist(),
                deltaCI=np.percentile(pp, [2.5, 97.5]).round(2).tolist(),
                winTieLoss=[
                    int((changes > 0).sum()),
                    int((changes == 0).sum()),
                    int((changes < 0).sum()),
                ],
            )
        )
    return dict(
        truth=totals.sum(0).tolist(),
        thresholds=result,
        # One median per image, so no image has a larger weight.
        latency=np.percentile(np.median(ms, axis=2), [50, 95], axis=1)
        .T.round(2)
        .tolist(),
    )


def run(output):
    cv2.setNumThreads(1)
    if digest(RT) != RT_SHA:
        raise ValueError("Unknown RT-DETRv4-S export. See docs/detector-trial.md")
    nets = [session(download(URL, CACHE / "26s.onnx", SHA)), session(RT)]
    data = cohort()
    reference = json.loads(Path("outputs/scale-trial.json").read_bytes())
    if [im["id"] for im, _ in data] != [r[0] for r in reference["rows"]]:
        raise ValueError("COCO image IDs differ from the frozen sample")
    paths = [photo(record) for record in data]
    for path in paths[:5]:
        frame = cv2.imread(str(path))
        for i in (0, 1):
            infer(nets[i], frame, i == 1)
    rows = []
    for j, ((im, anns), path) in enumerate(zip(data, paths)):
        frame = cv2.imread(str(path))
        if frame.shape[:2] != (im["height"], im["width"]):
            raise ValueError(path)
        timing, scores = [[], []], [None, None]
        for repeat in range(REPEAT):
            first = (j + repeat) % 2
            for index in (first, 1 - first):
                start = perf_counter_ns()
                pred = infer(nets[index], frame, index == 1)
                timing[index].append(round((perf_counter_ns() - start) / 1e6, 3))
                measured = score(pred, im, anns)
                if scores[index] is not None and scores[index] != measured:
                    raise RuntimeError(f"Unstable outputs on image {im['id']}")
                scores[index] = measured
        rows.append(
            [
                im["id"],
                len(anns),
                sum(a["bbox"][2] * a["bbox"][3] < 1024 for a in anns),
                timing,
                scores,
                digest(path),
            ]
        )
        if not (j + 1) % 50:
            print(f"{j + 1}/{len(data)}", flush=True)
    summary = summarize(rows)
    print(json.dumps(summary, indent=1))
    out = dict(
        models=NAMES,
        weights=[SHA, RT_SHA],
        runtime=ort.__version__,
        opencv=cv2.__version__,
        numpy=np.__version__,
        threads=4,
        repeats=REPEAT,
        warmup=5,
        seed=SEED,
        draws=BOOTSTRAPS,
        format=[
            "image_id",
            "people",
            "small",
            "ms[model][repeat]",
            "[model][threshold][TP,FP,smallTP]",
            "image_sha256",
        ],
        summary=summary,
        rows=rows,
    )
    output.write_text(json.dumps(out, separators=(",", ":")) + "\n")


if __name__ == "__main__":
    parser = argparse.ArgumentParser(description=__doc__)
    parser.add_argument("--output", type=Path, default=RT.parent / "recomputed.json")
    run(parser.parse_args().output)
