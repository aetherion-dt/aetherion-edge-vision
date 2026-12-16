"""Run the frozen nine-scene construction pilot on local inputs and local models.

Person matches use eligible person labels. The helmet models produce signals
with no corresponding per-person truth. Never score a scene flag as a label.
"""
import argparse
import json
import math
import platform
import sys
from time import perf_counter_ns

if __package__:
    from . import aerial_metrics as metrics, aerial_trial as reference, site_inputs as source
else:
    import aerial_metrics as metrics
    import aerial_trial as reference
    import site_inputs as source

ROOT, local, check, sha = source.ROOT, source.local, source.check, source.sha
VIEWS, CUTS = metrics.VIEWS, metrics.CUTS
EQUIPMENT = {"ppe": (14, 2, .5), "newppe": (9, 1, .7)}
SIGNALS = ("helmetOnly", "noHelmetOnly", "both", "neither")
PERSON = ("matched", "addedFull", "missingFull", "addedHalf", "missingHalf")
GROUPS = ("small", "all")


def models():
    config = json.loads((ROOT/"browser-models.json").read_bytes())
    items = list(local.PLAN["models"])
    for key, name in (("ppe", "YOLO11n PPE"), ("newppe", "YOLO26s PPE")):
        items.append(dict(id=key, name=name, file="work/offline/"+key+".onnx",
                          geometry="letterbox", sha256=config[key][1]))
    return items


def signatures():
    inputs = ["browser-models.json"]+["research/"+key for key in
        ("scene_scan.py", "scene-plan.json", "site_labels.py", "site_inputs.py", "site_trial.py",
         "site-trial-plan.json", "site-trial-selection.json")]
    return {**reference.signatures(), **{key: sha((ROOT/key).read_bytes()) for key in inputs}}


def partition(view, width, height):
    """Crop bounds and the interval of horizontal centers retained by each pass."""
    def split(i, n, limit):
        return (2*i*limit+n)//(2*n)

    check(min(width, height) >= 3, "Frame too small for the reference grid")
    middle = split(1, 2, width)
    if view == "full":
        return [(0, 0, width, height, 0, width)]
    if view in ("halves", "squares"):
        end = middle if view == "halves" else split(9, 16, width)
        start = middle if view == "halves" else split(7, 16, width)
        return [(0, 0, end, height, 0, middle), (start, 0, width, height, middle, width)]
    check(view == "grid", "Unexpected layout")
    xs = [split(i, 3, width) for i in range(4)]
    ys = [split(i, 3, height) for i in range(4)]
    return [(x1, y1, x2, y2, x1, x2) for y1, y2 in zip(ys, ys[1:])
            for x1, x2 in zip(xs, xs[1:])]


class Detector(reference.Detector):
    def __init__(self, spec, path):
        super().__init__(spec, path)
        self.settings = EQUIPMENT.get(spec["id"])
        if self.settings:
            self.end_to_end = False

    def decode_legacy(self, rows):
        if not self.settings:
            yield from super().decode_legacy(rows)
            return
        n, bare, nms = self.settings
        check(rows.shape == (n, 8400), "Unexpected equipment output")
        pred = rows.T.astype(float)
        labels = pred[:, 4:].argmax(axis=1)
        for group, label in enumerate((0, bare)):
            keep = pred[(labels == label) & (pred[:, 4+label] >= min(CUTS))]
            if not len(keep):
                continue
            rects = keep[:, :4].copy()
            rects[:, :2] -= rects[:, 2:]*.5
            scores = keep[:, 4+label].tolist()
            for i in self.cv.dnn.NMSBoxes(rects.tolist(), scores, 0., nms):
                x, y, w, h = rects[i].tolist()
                # The shared crop method routes its two channels by index in
                # PLAN["coco"]. They represent the two signal groups in this branch.
                yield x, y, x+w, y+h, scores[i], local.PLAN["coco"][group]

    def predict(self, img, layout):
        result = [[], []]
        for rect in partition(layout, img.shape[1], img.shape[0]):
            self.crop(img, rect, result)
        return result


def assign_signal(refs, candidates):
    """One detection per class per box. Class conflicts are retained."""
    used = set()
    sequence = []
    for score, (a, b, c, d) in sorted(candidates, key=lambda pair: -pair[0]):
        check(math.isfinite(score) and 0 <= score <= 1 and a < c and b < d,
              "Bad candidate")
        if score < min(CUTS):
            break
        x, y = (a+c)*.5, (b+d)*.5
        possible = []
        for i, (left, top, right, bottom) in enumerate(refs):
            if i in used or x < left or x >= right or y < top or y >= top+.4*(bottom-top):
                continue
            dx = (x-left)/(right-left)-.5
            dy = (y-top)/(bottom-top)-.18
            possible.append((dx*dx+dy*dy, i))
        best = None
        if possible:
            _, best = min(possible)
            used.add(best)
        sequence.append((score, best))
    return [({i for s, i in sequence if s >= k and i is not None},
             sum(1 for s, i in sequence if s >= k and i is None)) for k in CUTS]


def summarize(labels, by_view, equipment):
    refs = [rect for _, rect in labels]
    groups = [{i for i, (small, _) in enumerate(labels) if small}, set(range(len(labels)))]
    counts = {}
    if equipment:
        for view in VIEWS:
            with_hat, without = [assign_signal(refs, output) for output in by_view[view]]
            items = []
            for (a, ua), (b, ub) in zip(with_hat, without):
                cells = [[len((a-b)&g), len((b-a)&g), len(a&b&g), len(g-(a|b))] for g in groups]
                items.append(dict(groups=cells, candidates=[len(a)+ua, len(b)+ub],
                                  unassigned=[ua, ub]))
            counts[view] = items
    else:
        matches = {view: metrics.assign(refs, by_view[view][0]) for view in VIEWS}
        for view in VIEWS:
            items = []
            for i, (hit, unverified) in enumerate(matches[view]):
                h = matches["halves"][i][0]
                f = matches["full"][i][0]
                cells = [[len(g&hit), len(g&(hit-f)), len(g&(f-hit)), len(g&(hit-h)),
                          len(g&(h-hit))] for g in groups]
                items.append(dict(groups=cells, candidates=len(hit)+unverified,
                                  unverified=unverified))
            counts[view] = items
    return [counts[v] for v in VIEWS]


def measure(model, series, image, labels):
    first = {}
    timings = {v: [] for v in VIEWS}
    for r in range(reference.REPEATS):
        for view in reference.order(series, r):
            start = perf_counter_ns()
            output = model.predict(image, view)
            timings[view].append(round((perf_counter_ns()-start)/1000))
            if r == 0:
                first[view] = output
            else:
                check(first[view] == output, "Repeated predictions differ")
    return dict(scene=series, durationUS=[timings[v] for v in VIEWS],
                counts=summarize(labels, first, model.settings is not None))


def pixels(box, w, h):
    return [x*k for x, k in zip(box, (w, h, w, h), strict=True)]


def run(name):
    import cv2
    import numpy as np
    import onnxruntime as ort
    cv2.setNumThreads(0)
    cv2.ocl.setUseOpenCL(False)
    check(cv2.getNumThreads() == 1, "One OpenCV thread required")
    folder = local.workspace(name)
    dest = folder/"runs.json"
    check(not dest.exists(), "Runs already exist. Use a new directory.")
    pins, targets = source.verified(name)
    versions = dict(system=platform.system(), arch=platform.machine(), python=platform.python_version(),
                    numpy=np.__version__, opencv=cv2.__version__, onnxruntime=ort.__version__,
                    provider="CPUExecutionProvider", opencvThreads=1, inferenceThreads=1)
    report = dict(schema=1, versions=versions, sourceSHA256=signatures(),
                  inputsSHA256=sha(source.PINS.read_bytes()), layouts=VIEWS, thresholds=CUTS,
                  repeats=reference.REPEATS, warmupCalls=2, person=list(PERSON),
                  signals=list(SIGNALS), groups=list(GROUPS), runs=[])
    specs = models()
    paths = [reference.model_path(spec) for spec in specs]
    for spec, path in zip(specs, paths):
        model = Detector(spec, path)
        print("Starting", spec["name"], flush=True)
        for _ in range(report["warmupCalls"]):
            model.predict(np.zeros((1080, 1920, 3), dtype=np.uint8), "full")
        rows = []
        for i, (item, labels) in enumerate(zip(pins["images"], targets, strict=True), 1):
            raw = local.raw_file(folder/f"scene-{i}.jpeg", source.LIMIT)
            check(sha(raw) == item["sha256"], "Different still image")
            image = cv2.imdecode(np.frombuffer(raw, np.uint8), cv2.IMREAD_COLOR | cv2.IMREAD_IGNORE_ORIENTATION)
            w, h = item["width"], item["height"]
            check(image is not None and image.shape == (h, w, 3), "JPEG decode changed")
            refs = [(small, pixels(box, w, h)) for small, box in labels]
            rows.append(measure(model, i, image, refs))
            print("Checked scene", i, flush=True)
        report["runs"].append(dict(model=spec["id"], sha256=spec["sha256"], scenes=rows))
        del model
    check(report["sourceSHA256"] == signatures() and report["inputsSHA256"] == sha(source.PINS.read_bytes()),
          "The measurement inputs changed")
    local.save(dest, (json.dumps(report, separators=(",", ":"), allow_nan=False)+"\n").encode())
    print("Saved local counts without boxes or images")


if __name__ == "__main__":
    cli = argparse.ArgumentParser(description=__doc__)
    cli.add_argument("--run", required=True, metavar="NAME")
    try:
        run(cli.parse_args().run)
    except (OSError, KeyError, ImportError, ValueError) as error:
        sys.exit(str(error))
