"""Evaluate local, checksum-verified inputs under the frozen torso plan.

A run emits only ordinal ranks, categories, counts and digests. Run it twice
in separate processes. Do not serve this directory or the image cache.
"""
from __future__ import annotations

import argparse
from dataclasses import dataclass
from hashlib import sha256
import json
import math
from pathlib import Path
import platform
import time

import cv2
import numpy as np
import onnxruntime as ort

if __package__:
    from . import torso_data as d
else:
    import torso_data as d

PLAN = "f19040b81b6d6f28a9cc7aa9346b42dbf6336e0ce7e29bc2c07486cf2b46fa9c"
MODELS = ("fall", "multi", "rf")
CONDITIONS = ("native", "half")
SHIFTS = ((0, 0), (4, 0), (-4, 0), (0, 4), (0, -4))
JOINTS = d.JOINTS
check = d.require


@dataclass
class Pose:
    box: tuple
    points: tuple
    score: float
    index: int
    trace: float = 0.0

    def minimum(self):
        return min(self.points[k][2] for k in JOINTS)


def axis(size, n, shift):
    pos = np.clip((np.arange(n, dtype=np.float64) + .5) * size / n - .5, 0, size - 1)
    index = np.floor(pos).astype(np.int32)
    return (index - shift + 4, np.minimum(index + 1, size - 1) - shift + 4, pos - index)


def prepare(rgb, key, shift):
    """Use the same taps, source edges and gray fill as the browser lab."""
    h, w, _ = rgb.shape
    dx, dy = shift
    rf = key == "rf"
    side = 576 if rf else 640
    scale = side / max(h, w)
    sx, sy = (side, side) if rf else (int(w * scale + .5), int(h * scale + .5))
    px, py = (side - sx) // 2, (side - sy) // 2
    padded = np.pad(rgb, ((4, 4), (4, 4), (0, 0)), constant_values=114)
    x0, x1, fx = axis(w, sx, dx)
    y0, y1, fy = axis(h, sy, dy)
    source = padded.astype(np.float64)
    horiz = source[:, x0] + (source[:, x1] - source[:, x0]) * fx[None, :, None]
    values = horiz[y0] + (horiz[y1] - horiz[y0]) * fy[:, None, None]
    if rf:
        tensor = ((values / 255 - [.485, .456, .406]) / [.229, .224, .225]).astype("f4")
    else:
        tensor = np.full((side, side, 3), 114 / 255, dtype="f4")
        tensor[py:py+sy, px:px+sx] = np.floor(values + .5) / 255
    return np.ascontiguousarray(tensor.transpose(2, 0, 1)[None]), (w, h, dx, dy, scale, px, py)


def iou(a, b):
    w = max(0, min(a[2], b[2]) - max(a[0], b[0]))
    h = max(0, min(a[3], b[3]) - max(a[1], b[1]))
    aa, ab = [(t[2] - t[0]) * (t[3] - t[1]) for t in (a, b)]
    return w * h / (aa + ab - w * h) if w * h else 0.


def yolo(outputs, geom):
    _, _, dx, dy, scale, px, py = geom
    arr = outputs[0]
    check(arr.shape == (1, 56, 8400) and np.isfinite(arr).all(), "Unexpected YOLO output")
    x = lambda u: (u - (px + dx * scale)) / scale
    y = lambda v: (v - (py + dy * scale)) / scale
    kept = []
    for i in sorted(np.nonzero(arr[0, 4] >= .25)[0], key=lambda j: (-arr[0, 4, j], j)):
        a = arr[0, :, i].tolist()
        cx, cy, w, h, score = a[:5]
        box = (x(cx - w / 2), y(cy - h / 2), x(cx + w / 2), y(cy + h / 2))
        if w <= 0 or h <= 0 or any(iou(box, p.box) > .5 for p in kept):
            continue
        pts = tuple((x(a[s]), y(a[s+1]), a[s+2]) for s in range(5, 56, 3))
        kept.append(Pose(box, pts, score, int(i)))
    return kept


def sigmoid(x):
    if x >= 0:
        return 1. / (1. + math.exp(-x))
    v = math.exp(x)
    return v / (1. + v)


def rf_pose(outputs, geom):
    """Decode class 1 using the released precision-Cholesky trace fusion."""
    w, h, dx, dy, *_ = geom
    boxes, logits, kp = outputs
    check([a.shape for a in outputs] == [(1, 100, 4), (1, 100, 2), (1, 100, 34, 8)]
          and all(np.isfinite(a).all() for a in outputs), "Unexpected RF output")
    raw = [sigmoid(float(v)) for v in logits.reshape(-1)]
    poses = []
    for j in sorted(range(200), key=lambda k: (-raw[k], k))[:100]:
        if j % 2 != 1:
            continue
        i = j // 2
        pts, total, weight = [], 0., 0.
        for u, v, c, _, a, b, e, _ in kp[0, i, 17:34].tolist():
            p = sigmoid(c)
            pts.append((u * w - dx, v * h - dy, p))
            q = max(1e-12, p)
            total += q * (math.exp(-2 * a) + math.exp(-2 * e)
                          + max(abs(b), 1e-12) ** 2 * math.exp(-2 * (a + e)))
            weight += q
        trace = total / weight
        score = sigmoid(math.log(raw[j]) - .2 * math.log(trace)) if raw[j] else 0.
        cx, cy, bw, bh = boxes[0, i].tolist()
        box = ((cx - bw / 2) * w - dx, (cy - bh / 2) * h - dy,
               (cx + bw / 2) * w - dx, (cy + bh / 2) * h - dy)
        poses.append(Pose(box, tuple(pts), score, i, trace))
    return sorted(poses, key=lambda p: (-p.score, p.index))


def gate(poses, w, h):
    kept = []
    for p in poses:
        x, y, r, b = p.box
        if (p.score >= .25 and r > x and b > y and 0 <= x + r < 2 * w
                and 0 <= y + b < 2 * h and p.minimum() >= .30):
            kept.append(p)
    return kept


def pairs(left, right):
    """Greedy IoU matching. Both inputs have deterministic tie order."""
    entries = []
    for i, a in enumerate(left):
        for j, b in enumerate(right):
            overlap = iou(a.box, b.box)
            if overlap >= .5:
                entries.append((-overlap, i, j))
    used, mapping = set(), {}
    for _, i, j in sorted(entries):
        if i not in mapping and j not in used:
            used.add(j)
            mapping[i] = j
    return mapping


def error(guess, reference):
    x, y, r, b = reference.box
    rms = math.sqrt(sum((guess.points[k][0] - reference.points[k][0]) ** 2
                        + (guess.points[k][1] - reference.points[k][1]) ** 2 for k in JOINTS) / 4)
    return rms / max(r - x, b - y)


def votes(views):
    base = views[0]
    n = [0] * len(base)
    for shifted in views[1:]:
        for i, j in pairs(base, shifted).items():
            n[i] += int(error(shifted[j], base[i]) <= .10)
    return n


def labels(annotations):
    targets, groups, partial = [], [], []
    for a in annotations:
        x, y, w, h = a["bbox"]
        box = (x, y, x + w, y + h)
        if d.complete(a):
            k = a["keypoints"]
            targets.append(Pose(box, tuple(zip(k[::3], k[1::3], k[2::3])), 1, len(targets)))
            groups.append(1 + 2 * int(h < 120) + int(d.occluded(a)))
        else:
            partial.append(box)
    return targets, groups, partial


def grade(views, truth):
    targets, groups, partial = truth
    base = views[0]
    assignment = pairs(base, targets)
    bucket, ignored = [], 0
    for i, (a, count) in enumerate(zip(base, votes(views))):
        group, level = 0, 0
        if i in assignment:
            j = assignment[i]
            group = groups[j]
            dist = error(a, targets[j])
            level = int(dist <= .10) + int(dist <= .05)
        elif (any(iou(a.box, b) >= .50 for b in partial)
              and not any(iou(a.box, t.box) >= .50 for t in targets)):
            ignored += 1
            continue
        bucket.append([group, level, count, -a.score, -a.minimum(), a.trace])
    return [ignored, bucket]


def ranks(rows, rf):
    # Sorting is stable. Original order for exact ties is photo then base pose.
    poses = [a for _, bucket in rows for a in bucket]
    for col in range(3, 6 if rf else 5):
        for position, item in enumerate(sorted(poses, key=lambda a: a[col])):
            item[col] = position
    if not rf:
        for item in poses:
            item.pop()


def open_model(path, key, plan):
    check(d.digest(path.read_bytes()) == plan["models"][key]["onnxSHA256"], "Different graph")
    settings = ort.SessionOptions()
    settings.intra_op_num_threads = 2
    settings.inter_op_num_threads = 1
    settings.log_severity_level = 3
    return ort.InferenceSession(str(path), sess_options=settings, providers=["CPUExecutionProvider"])


def picture(path, im):
    a = cv2.imread(str(path), cv2.IMREAD_COLOR | cv2.IMREAD_IGNORE_ORIENTATION)
    check(a is not None and a.shape[:2] == (im["height"], im["width"]), "Check image axes")
    return cv2.cvtColor(a, cv2.COLOR_BGR2RGB)


def half(rgb):
    h, w = rgb.shape[:2]
    cut = cv2.resize(rgb, (w // 2, h // 2), interpolation=cv2.INTER_AREA)
    return cv2.resize(cut, (w, h), interpolation=cv2.INTER_LINEAR_EXACT)


def verified_plan():
    raw = d.DESIGN.read_bytes()
    check(d.digest(raw) == PLAN, "Preregistered plan changed")
    spec = json.loads(raw)
    for path, sha in spec["pins"].items():
        check(d.digest((d.ROOT / path).read_bytes()) == sha, "Frozen dependency changed")
    check(spec["inputs"]["shifts"] == list(map(list, SHIFTS)), "Shift mismatch")
    return spec


def run(args):
    check(not args.output.exists(), "Use a new output file")
    plan = verified_plan()
    rows, _ = d.prepare(args.cache)
    cv2.setNumThreads(1)
    cv2.ocl.setUseOpenCL(False)
    sessions = {k: open_model(args.rf if k == "rf" else args.yolo / (k + ".onnx"), k, plan)
                for k in MODELS}
    data = {c: {k: [] for k in MODELS} for c in CONDITIONS}
    names = {k: net.get_inputs()[0].name for k, net in sessions.items()}
    hashes = {k: sha256() for k in sessions}
    gt = []
    calls = 0
    start = time.monotonic()
    for n, (im, annotations) in enumerate(rows):
        native = picture(args.cache / "val2017" / im["file_name"], im)
        truth = labels(annotations)
        gt.append([truth[1].count(g) for g in range(1, 5)])
        for cond in CONDITIONS:
            rgb = native if cond == "native" else half(native)
            views = {k: [] for k in sessions}
            for shift in SHIFTS:
                for keys in [("fall", "multi"), ("rf",)]:
                    tensor, geom = prepare(rgb, keys[0], shift)
                    for k in keys:
                        names_out = ["dets", "labels", "keypoints"] if k == "rf" else None
                        raw = sessions[k].run(names_out, {names[k]: tensor})
                        calls += 1
                        for arr in raw:
                            hashes[k].update(arr.tobytes())
                        dec = rf_pose if k == "rf" else yolo
                        views[k].append(gate(dec(raw, geom), *geom[:2]))
            for k in views:
                data[cond][k].append(grade(views[k], truth))
        if not n or (n + 1) % 20 == 0:
            print(n + 1, "photos", calls, "forward passes", round(time.monotonic()-start), "s", flush=True)

    for group in data.values():
        for k, results in group.items():
            ranks(results, k == "rf")
    record = dict(schema=1, plan=PLAN, collector=d.digest(Path(__file__).read_bytes()),
                  platform=[platform.python_version(), platform.system(), platform.machine(),
                            np.__version__, cv2.__version__, ort.__version__], calls=calls,
                  outputs={k: h.hexdigest() for k, h in hashes.items()}, targets=gt, rows=data)
    with args.output.open("x") as f:
        json.dump(record, f, sort_keys=True, separators=(",", ":"))
        f.write("\n")
    print(calls, "forward passes", d.digest(args.output.read_bytes()))


if __name__ == "__main__":
    parser = argparse.ArgumentParser(description=__doc__)
    parser.add_argument("output", type=Path)
    parser.add_argument("--cache", type=Path, default=d.ROOT / "work/torso")
    parser.add_argument("--yolo", type=Path, default=d.ROOT / "work/offline")
    parser.add_argument("--rf", type=Path, required=True)
    run(parser.parse_args())
