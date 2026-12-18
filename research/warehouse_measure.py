"""Measure four pinned ONNX detectors on the same paired synthetic frames.

Use one new output directory for each repeat. Records contain zero-based camera
and frame numbers, hashes, timings and per-frame proposals. They contain no IDs.
"""
from __future__ import annotations

from argparse import ArgumentParser
from hashlib import sha256
import json
from pathlib import Path
from time import perf_counter_ns

if __package__:
    from . import warehouse_source as src
else:
    import warehouse_source as src

check = src.check
MODELS = tuple(src.PLAN["models"])
PASSES = tuple(src.PLAN["passes"])
SIZE = 640
FLOOR = 150000


def model_path(model, home):
    k = model["key"]
    return (home / "evidence/rtv4/rtv4-s.onnx" if k == "rtv4" else
            home / "offline" / (k + ".onnx"))


def sessions(home):
    import onnxruntime as ort
    nets = []
    for model in MODELS:
        path = model_path(model, home)
        check(src.digest(path) == model["sha256"], model["name"] + " graph changed")
        cfg = ort.SessionOptions()
        cfg.intra_op_num_threads = 4
        cfg.inter_op_num_threads = 1
        cfg.execution_mode = ort.ExecutionMode.ORT_SEQUENTIAL
        s = ort.InferenceSession(str(path), cfg, providers=["CPUExecutionProvider"])
        check([i.name for i in s.get_inputs()] == ["images"] and len(s.get_outputs()) == 1,
              "Unexpected graph interface")
        nets.append(s)
    return nets


def prepare(bgr, pad, gray):
    import cv2
    import numpy as np
    if gray:
        bgr = cv2.cvtColor(cv2.cvtColor(bgr, cv2.COLOR_BGR2GRAY), cv2.COLOR_GRAY2BGR)
    w, h = SIZE, 360 if pad else SIZE
    top = (SIZE-h)//2
    pixels = cv2.resize(bgr, (w, h), interpolation=cv2.INTER_LINEAR)
    if pad:
        pixels = cv2.copyMakeBorder(pixels, top, top, 0, 0, cv2.BORDER_CONSTANT,
                                   value=(114, 114, 114))
    blob = np.ascontiguousarray(pixels[None, :, :, ::-1].transpose(0, 3, 1, 2),
                               dtype=np.float32)
    blob /= np.float32(255)
    return blob, (w, h, top)


def intersection(a, b):
    return (max(0, min(a[2], b[2]) - max(a[0], b[0])) *
            max(0, min(a[3], b[3]) - max(a[1], b[1])))


def area(a):
    return (a[2] - a[0]) * (a[3] - a[1])


def suppress(boxes):
    kept = []
    for row in boxes:
        # IoU > 1/2, evaluated exactly in thousandths of a pixel.
        if not any(3 * intersection(row, other) > area(row) + area(other) for other in kept):
            kept.append(row)
    return kept


def decode(raw, layout, transform):
    import numpy as np
    w, h, top = transform
    dense = layout == "dense"
    expected = (1, 84, 8400) if dense else (1, 300, 6)
    check(raw.shape == expected and np.isfinite(raw).all(), "Non-finite or changed detector output")
    # Only prefilter well below the rounding boundary.
    if dense:
        r = raw[0].T
        r = r[r[:, 4] > .14999]
        r = r[r[:, 4] >= r[:, 5:].max(axis=1)].astype(np.float64)
        center, half = r[:, :2], r[:, 2:4] / 2
        xy = np.column_stack((center - half, center + half))
    else:
        check(layout in ("selected", "normalized"), "Unknown output layout")
        r = raw[0]
        r = r[(r[:, 4] > .14999) & (r[:, 5] == 0)].astype(np.float64)
        xy = r[:, :4].copy()
        if layout == "normalized":
            xy *= SIZE
    xy[:, [0, 2]] /= w
    xy[:, [1, 3]] = (xy[:, [1, 3]] - top) / h
    bounds = [src.WIDTH*1000, src.HEIGHT*1000] * 2
    coords = np.rint(np.clip(xy, 0, 1) * bounds).astype(np.int64)
    scores = np.rint(r[:, 4] * 1_000_000).astype(np.int64)
    check(np.all(scores <= 1_000_000), "Score out of range")
    rows = np.column_stack((coords, scores)).tolist()
    boxes = [v for v in rows if v[4] >= FLOOR and v[0] < v[2] and v[1] < v[3]]
    boxes.sort(key=lambda v: -v[4])
    return suppress(boxes) if dense else boxes


def detect(bgr, net, model, setting):
    pad = (model["defaultInput"] == "pad") != (setting == "swap")
    tensor, layout = prepare(bgr, pad, setting == "gray")
    raw = net.run(None, {"images": tensor})[0]
    return decode(raw, model["layout"], layout)


def rotate(n, k):
    for i in range(n):
        yield (i+k) % n


def all_passes(image, nets, turn):
    boxes, times = [None]*12, [None]*12
    for p in rotate(len(PASSES), turn):
        for m in rotate(len(MODELS), turn+p):
            j = p*len(MODELS)+m
            start = perf_counter_ns()
            boxes[j] = detect(image, nets[m], MODELS[m], PASSES[p])
            times[j] = perf_counter_ns() - start
    return boxes, times


def run(root, home, out):
    import cv2
    import numpy as np
    import onnxruntime as ort

    check(not out.exists(), "Use a new output folder")
    cv2.setNumThreads(1)
    cv2.ocl.setUseOpenCL(False)
    src.verify(root)
    refs = src.references(root)
    nets = sessions(home)
    out.mkdir(parents=True)
    print("Verified all files and reference counts. Output:", out.name, flush=True)
    total, began = 0, perf_counter_ns()
    info = dict(plan=src.PLAN_HASH, opencv=cv2.__version__, numpy=np.__version__,
                onnxruntime=ort.__version__, provider="CPUExecutionProvider",
                threads=4, warmup=5)
    for i, camera in enumerate(src.CAMERAS):
        for version in rotate(2, i):
            name = src.movie(camera, version)
            rows, times = [], []
            for frame, bgr in src.decode(src.local(root, name)):
                if not total:
                    for _ in range(info["warmup"]):
                        for net, model in zip(nets, MODELS):
                            detect(bgr, net, model, "native")
                key = sha256(bgr).hexdigest()
                boxes, ns = all_passes(bgr, nets, total)
                check(key == sha256(bgr).hexdigest(), "Source frame was modified")
                rows.append([frame, key, boxes])
                times.append(ns)
                total += 1
            check([v[0] for v in rows] == list(src.FRAMES), "Incomplete run")
            stem = out / f"{camera:02d}-{version}"
            stem.with_suffix(".json").write_bytes(src.compact(rows))
            stem.with_suffix(".ns").write_bytes(src.compact(times))
            print(f"C{camera:02d} · {src.SCENES[version]} · {total*12:,} calls · "
                  f"{(perf_counter_ns()-began)/1e9:.1f} s", flush=True)
    check(total == len(refs)*2, "Incorrect frame count")
    (out / "complete.json").write_bytes(src.compact({**info, "calls": total*12}))


if __name__ == "__main__":
    cli = ArgumentParser(description=__doc__)
    cli.add_argument("root", type=Path, help="Directory with the two verified source folders")
    cli.add_argument("out", type=Path, help="New private working directory")
    cli.add_argument("--work", type=Path, default=src.HERE.parent / "work",
                     help="Parent of offline and evidence model folders")
    args = cli.parse_args()
    run(args.root.resolve(), args.work.resolve(), args.out.resolve())
