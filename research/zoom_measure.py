"""Collect a fixed grid of CPU detections before choosing a crop.

This stage never reads reference boxes. Score choices afterwards using
zoom_score.py. The RF-DETR query masks are qualitative examples only.
"""
from __future__ import annotations

from argparse import ArgumentParser
from hashlib import sha256
import json
from pathlib import Path
from time import perf_counter_ns

if __package__:
    from . import zoom_source as z
else:
    import zoom_source as z

check = z.check
WINDOWS = tuple((x, y) for y in z.PLAN["windows"]["y"] for x in z.PLAN["windows"]["x"])
SIDE = z.PLAN["windows"]["width"]
MODELS = tuple(z.PLAN["models"])
CUTS = tuple(round(m["score"]*1e6) for m in MODELS)
FLOOR = 250000
WIDTH, HEIGHT = z.src.WIDTH, z.src.HEIGHT
DISTANCE = tuple((x+SIDE//2-WIDTH//2)**2 + (y+SIDE//2-HEIGHT//2)**2 for x, y in WINDOWS)


def choose(sums):
    check(len(sums) == len(WINDOWS), "Expected the entire activity grid")
    return min(range(len(WINDOWS)), key=lambda j: (-sums[j], DISTANCE[j], j))


def luma(img):
    """Integer average of 6x6 blocks. Integral sums fit in a signed int32."""
    import cv2
    table = cv2.integral(img)[::6, ::6, :]
    rows = table[1:] - table[:-1]
    sums = rows[:, 1:] - rows[:, :-1]
    return ((29*sums[:, :, 0] + 150*sums[:, :, 1] + 77*sums[:, :, 2] + 4608)//9216)


def motion(before, now):
    import numpy as np
    return np.clip(np.abs(luma(before)-luma(now))-14, 0, 63)


def without_boxes(activity, boxes, threshold):
    a = activity.copy()

    def index(v, limit):
        # First block center (3000+6000*i millipixels) >= v.
        return min(limit, max(0, (v-3000+5999)//6000))
    for x, y, r, b, score in boxes:
        if score < threshold:
            break
        a[index(y-6000, 180):index(b+6000, 180),
          index(x-6000, 320):index(r+6000, 320)] = 0
    return a


def totals(activity):
    return [int(activity[y//6+4:y//6+76, x//6+4:x//6+76].sum()) for x, y in WINDOWS]


def sessions(cache):
    import onnxruntime as ort
    result = []
    for i, model in enumerate(MODELS):
        name = model["key"]+".onnx"
        path = cache / name
        check(path.resolve() == path, "Expected regular model files")
        z.src.verify_file(path, dict(path=name, **model))
        cfg = ort.SessionOptions()
        cfg.intra_op_num_threads, cfg.inter_op_num_threads = 4, 1
        cfg.execution_mode = ort.ExecutionMode.ORT_SEQUENTIAL
        net = ort.InferenceSession(str(path), cfg, providers=["CPUExecutionProvider"])
        spec, = net.get_inputs()
        check(spec.name == ("images", "input")[i] and
              spec.shape == [1, 3, model["input"], model["input"]], "Unexpected input")
        outputs = net.get_outputs()
        if i:
            check([(o.name, o.shape) for o in outputs] ==
                  [("dets", [1, 100, 4]), ("labels", [1, 100, 91]),
                   ("masks", [1, 100, 78, 78])], "Unexpected segmentation outputs")
        else:
            check(len(outputs) == 1 and outputs[0].shape[-1] == 6, "Expected selected boxes")
        result.append(net)
    return result


def tensor(bgr, i):
    import cv2
    import numpy as np
    size = MODELS[i]["input"]
    top = 140 if i == 0 and bgr.shape[0] != bgr.shape[1] else 0
    px = cv2.resize(bgr, (size, size-2*top), interpolation=cv2.INTER_LINEAR)
    if top:
        px = cv2.copyMakeBorder(px, top, top, 0, 0, cv2.BORDER_CONSTANT, value=(114, 114, 114))
    rgb = np.ascontiguousarray(px[None, :, :, ::-1].transpose(0, 3, 1, 2), dtype=np.float32)
    rgb /= np.float32(255)
    if i:
        rgb -= np.array((.485, .456, .406), dtype=np.float32).reshape(1, 3, 1, 1)
        rgb /= np.array((.229, .224, .225), dtype=np.float32).reshape(1, 3, 1, 1)
    return rgb


def unpack(raw, i, tile=None):
    """Return a list of (translated box, original row). Keep order on score ties."""
    import numpy as np
    x, y = WINDOWS[tile] if tile is not None else (0, 0)
    w, h = ((SIDE, SIDE) if tile is not None else (WIDTH, HEIGHT))
    if i:
        det, labels = raw[0][0], raw[1][0]
        check(np.isfinite(det).all() and np.isfinite(labels).all(), "Invalid transformer output")
        flat = labels.ravel()
        best = np.argsort(-flat, kind="stable")[:100]
        rows = best[best % 91 == 1]//91
        logits = flat[rows*91+1].astype(np.float64)
        values = 1.0/(1.0+np.exp(-np.clip(logits, -80, 80)))
        coords = det[rows].astype(np.float64)
        center, radius = coords[:, :2], coords[:, 2:]/2
        xy = np.column_stack((center-radius, center+radius))
    else:
        det = raw[0][0]
        check(np.isfinite(det).all(), "Invalid box output")
        rows = np.flatnonzero((det[:, 4] >= .24999) & (det[:, 5] == 0))
        values = det[rows, 4].astype(np.float64)
        xy = det[rows, :4].astype(np.float64)
        xy[:, [0, 2]] /= 640
        top = 140 if tile is None else 0
        xy[:, [1, 3]] = (xy[:, [1, 3]]-top)/(640-2*top)
    check(((values >= 0) & (values <= 1)).all(), "Invalid score")
    scale = [w*1000, h*1000]*2
    corners = np.rint(np.clip(xy, 0, 1)*scale).astype(np.int64) + [x*1000, y*1000]*2
    scores = np.rint(values*1e6).astype(np.int64)
    boxes = np.column_stack((corners, scores)).tolist()
    items = [(box, j) for box, j in zip(boxes, rows.tolist())
             if box[0] < box[2] and box[1] < box[3] and box[4] >= FLOOR]
    return sorted(items, key=lambda item: -item[0][4])


def call(net, i, curr, tile=None, masks=False):
    if tile is not None:
        x, y = WINDOWS[tile]
        curr = curr[y:y+SIDE, x:x+SIDE]
    image = tensor(curr, i)
    raw = net.run(None, {("images", "input")[i]: image})
    items = unpack(raw, i, tile)
    if masks:
        check(i == 1, "Only the segmenter produces masks")
        return [(b, raw[2][0, j]) for b, j in items]
    return [b for b, _ in items]


def capture(nets, earlier, curr, turn):
    tic = perf_counter_ns()
    activity = motion(earlier, curr)
    raw_sums = totals(activity)
    raw_choice = choose(raw_sums)
    delta = perf_counter_ns()-tic
    results, timings = [None, None], [None, None]
    for i in (turn % 2, 1 - turn % 2):
        net = nets[i]
        slots = [None]*16
        times = [None]*17
        tic = perf_counter_ns()
        slots[0] = call(net, i, curr)
        times[0] = perf_counter_ns()-tic
        tic = perf_counter_ns()
        sums = totals(without_boxes(activity, slots[0], CUTS[i]))
        choice = choose(sums)
        times[-1] = perf_counter_ns()-tic
        for k in range(15):
            j = (turn+k) % 15
            tic = perf_counter_ns()
            slots[j+1] = call(net, i, curr, j)
            times[j+1] = perf_counter_ns()-tic
        results[i] = [sums, choice, slots]
        timings[i] = times
    hashes = [sha256(frame).hexdigest() for frame in (earlier, curr)]
    return [hashes, raw_sums, raw_choice, results], [delta, *timings]


def signature():
    import cv2
    import numpy as np
    import onnxruntime as ort
    return dict(plan=z.PLAN_HASH, numpy=np.__version__, opencv=cv2.__version__,
                opencvBuild=sha256(cv2.getBuildInformation().encode()).hexdigest(),
                runtime=ort.__version__, backend="CPUExecutionProvider", intra=4, inter=1,
                code={p.name: z.src.digest(p) for p in (Path(__file__),
                      z.HERE/"zoom_source.py", z.HERE/"warehouse_source.py")})


def shard(folder, key):
    return folder / ("pair%d-c%02d-%d.json" % key)


def read_shard(folder, key, stamp):
    path = shard(folder, key)
    data = json.loads(path.read_bytes())
    check(data["runtime"] == stamp and data["camera"] == list(key)
          and data["sha256"] == z.INPUTS[z.movie(*key)]["sha256"]
          and [r[0] for r in data["observations"]] == list(z.FRAMES)
          and len(data["timingNS"]) == len(z.FRAMES), "Inconsistent recording")
    return data


def save_one(path, data):
    if path.exists():
        raise ValueError("Use a fresh destination")
    temp = path.with_suffix(".pending")
    with temp.open("xb") as handle:
        handle.write(z.compact(data))
    temp.rename(path)


def run(root, cache, folder, resume=False):
    import cv2
    import numpy as np
    cv2.setNumThreads(1)
    stamp = signature()
    if not resume:
        folder.mkdir(parents=True, exist_ok=False)
    else:
        check(folder.is_dir() and not (folder/"run.json").exists(), "Expected an incomplete run")
    colors = z.verify(root)
    nets = sessions(cache)
    blank = np.full((HEIGHT, WIDTH, 3), 114, dtype=np.uint8)
    for i, net in enumerate(nets):
        for _ in range(5):
            call(net, i, blank)
    receipts = []
    for k, key in enumerate(z.keys()):
        path = shard(folder, key)
        if resume and path.exists():
            read_shard(folder, key, stamp)
        else:
            timing, data = [], []
            for frame, earlier, curr in z.pictures(root, key):
                value, elapsed = capture(nets, earlier, curr, len(data) + k)
                data.append([frame, *value])
                timing.append(elapsed)
            check(len(data) == len(z.FRAMES), "Incomplete camera")
            check(signature() == stamp, "Source code changed during measurement")
            save_one(path, dict(camera=key, runtime=stamp, color=colors[k],
                                sha256=z.INPUTS[z.movie(*key)]["sha256"],
                                observations=data, timingNS=timing))
        receipts.append([path.name, z.src.digest(path)])
        print(f"{k+1}/{len(colors)} streams, {(k+1)*len(z.FRAMES)*32} calls",
              path.name, flush=True)
    save_one(folder/"run.json", dict(runtime=stamp, resumed=resume, files=receipts))


if __name__ == "__main__":
    cli = ArgumentParser(description=__doc__)
    cli.add_argument("root", type=Path)
    cli.add_argument("folder", type=Path)
    cli.add_argument("--cache", type=Path, default=z.HERE.parent/"work/offline")
    cli.add_argument("--resume", action="store_true", help="Reuse verified complete streams only")
    args = cli.parse_args()
    run(args.root.resolve(), args.cache.resolve(), args.folder.resolve(), args.resume)
