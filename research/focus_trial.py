"""Matched automatic crops with three helmet models. No weights or images exported.

Run from the checkout with Python 3.12. See docs/focus.md for the pinned
archives and rights. This command only reads local files. A trace including
boxes is kept exclusively under a private work/ directory for independent QA.
"""
import argparse
from collections import Counter
from hashlib import sha256
import json
import math
from pathlib import Path
import platform
from time import perf_counter_ns
from zipfile import ZipFile

if __package__:
    from . import focus_core as core, site_trial as site
else:
    import focus_core as core
    import site_trial as site

ROOT, check = site.ROOT, site.check
PLAN_FILE = Path(__file__).with_name("focus-plan.json")
HASH = "49a57950d9fd67bf4e63608748ab40d36320b6dc848fd2d1aac7061b60aea083"
PLAN = json.loads(PLAN_FILE.read_bytes())
METHODS = ("ppe", "newppe", "rf")
SOURCES = ("focus_core.py", "focus_trial.py", "site_trial.py", "aerial_trial.py",
           "aerial_metrics.py", "site_inputs.py", "focus-plan.json")


def file_hash(path):
    h = sha256()
    with path.open("rb") as src:
        for block in iter(lambda: src.read(2**20), b""):
            h.update(block)
    return h.hexdigest()


def signatures():
    return {name: file_hash(PLAN_FILE.with_name(name)) for name in SOURCES}


def checked_archive(path):
    check(path.is_file() and file_hash(path) == PLAN["ppe"]["sha256"],
          "Use the November 2026 Ultralytics Construction-PPE archive at the pinned SHA-256")
    return ZipFile(path)


def models(model_dir):
    out = {}
    for item in site.models():
        key = item["id"]
        if key in PLAN["models"]:
            check(PLAN["models"][key][1] == item["sha256"], "Unexpected detector revision")
            out[key] = site.Detector(item, site.reference.model_path(item))
    out["rf"] = HeadPair(model_dir)
    return out


class HeadPair:
    """RF-DETR head proposals plus the DINOv2 classifier.

    This arm shares the external person detector, ROI ownership and abstention
    protocol with the YOLO arms. It does not estimate synthetic head boxes.
    """
    def __init__(self, model_dir):
        import onnxruntime as ort
        options = ort.SessionOptions()
        options.intra_op_num_threads = options.inter_op_num_threads = 1
        options.execution_mode = ort.ExecutionMode.ORT_SEQUENTIAL

        def session(filename):
            path = model_dir / filename
            check(path.is_file() and file_hash(path) == PLAN["rf"]["files"][filename],
                  "Unexpected RF-DETR or head classifier weights")
            return ort.InferenceSession(str(path), options, providers=["CPUExecutionProvider"])

        self.detect = session("ppe_rfdetr_small_v1.onnx")
        self.classify = session("ppe_head_cls_v1.onnx")

    def heads(self, image, rect):
        import cv2
        import numpy as np
        left, top, right, bottom = rect[:4]
        crop = cv2.resize(image[top:bottom, left:right], (512, 512), interpolation=cv2.INTER_LINEAR)
        tensor = np.ascontiguousarray(crop[:, :, ::-1].transpose(2, 0, 1)[None], dtype=np.float32)
        raw, = self.detect.run(["dets6"], {"image": tensor})
        check(raw.shape == (1, 300, 6) and np.isfinite(raw).all(), "Bad head detections")
        heads = []
        for x, y, r, d, score, label in raw[0].tolist():
            if score < .30 or label != 1:
                continue
            box = site.metrics.restore(rect, (x, y, r, d))
            if box is not None:
                heads.append((score, box))
        keep = []
        for score, box in sorted(heads, key=lambda row: -row[0]):
            if not any(core.iou(box, prev) > .5 for _, prev in keep):
                keep.append((score, box))
        return keep

    def probabilities(self, image, heads):
        import numpy as np
        from PIL import Image
        if not heads:
            return []
        rgb = Image.fromarray(image[:, :, ::-1].copy())
        regions = []
        for l, t, r, b in heads:
            half = max(r-l, b-t) * .65
            x, y = (l+r)/2, (t+b)/2
            crop = rgb.crop((int(x-half), int(y-half), int(x+half), int(y+half)))
            check(min(crop.size) > 0, "Empty classifier region")
            regions.append(np.asarray(crop.resize((224, 224), Image.Resampling.BICUBIC)))
        tensor = np.ascontiguousarray(np.stack(regions).transpose(0, 3, 1, 2), dtype=np.float32)
        out, = self.classify.run(["p_helmet"], {"image": tensor})
        check(out.size == len(heads) and np.isfinite(out).all(), "Invalid classifier output")
        return out.flatten().tolist()

    def infer(self, image, tiles, slots):
        eligible, observations = [], []
        for owner, rect in tiles:
            for conf, box in self.heads(image, rect):
                matches = core.locate(slots, box)
                if len(matches) == 1 and owner in (None, matches[0]):
                    eligible.append((owner, conf, box))
                else:
                    # The geometry-only reject counter does not need a class.
                    observations.append((owner, 0, conf, box))
        batch = 8
        for offset in range(0, len(eligible), batch):
            group = eligible[offset:offset+batch]
            probs = self.probabilities(image, [entry[2] for entry in group])
            for (owner, confidence, box), p in zip(group, probs, strict=True):
                check(0 <= p <= 1, "Invalid classifier score")
                observations.append((owner, int(p < .5), confidence, box))
        return observations, math.ceil(len(eligible)/batch), len(eligible)


def infer(model, image, view, slots):
    boxes = core.tiles(slots, image.shape[1], image.shape[0], view)
    cls_calls = heads = 0
    obs = []
    if isinstance(model, HeadPair):
        obs, cls_calls, heads = model.infer(image, boxes, slots)
    else:
        for owner, rect in boxes:
            results = [[], []]
            model.crop(image, rect, results)
            for cls, group in enumerate(results):
                obs.extend((owner, cls, score, box) for score, box in group if score >= core.CUT)
    evidence, ambiguous, outside = core.associate(slots, obs)
    return dict(detectorCalls=len(boxes), classifierCalls=cls_calls, heads=heads,
                ambiguous=ambiguous, outside=outside, evidence=evidence)


def warmup(detectors):
    import numpy as np
    image = np.zeros((1080, 1920, 3), dtype=np.uint8)
    box = (140., 180., 300., 400.)
    for _ in range(2):
        detectors["scale"].predict(image, "full")
        for key in METHODS:
            infer(detectors[key], image, "full", [(1., box)])
        detectors["rf"].probabilities(image, [box])


def sample_site(name):
    import cv2
    import numpy as np
    check(file_hash(site.source.PINS) == PLAN["site"]["inputs"], "Different nine scenes")
    grouping = PLAN_FILE.with_name("site-sensitivity-plan.json")
    check(file_hash(grouping) == PLAN["site"]["grouping"], "Different sensitivity plan")
    keep = json.loads(grouping.read_bytes())["keep"]
    pins, targets = site.source.verified(name)
    scene_rows = json.loads((ROOT/"outputs/site-trial.json").read_bytes())["scenes"]
    for n, (pin, target, row) in enumerate(zip(pins["images"], targets, scene_rows, strict=True), 1):
        raw = site.local.raw_file(site.local.workspace(name)/f"scene-{n}.jpeg", site.source.LIMIT)
        check(site.sha(raw) == pin["sha256"], "Unexpected scene")
        image = cv2.imdecode(np.frombuffer(raw, np.uint8),
                             cv2.IMREAD_COLOR | cv2.IMREAD_IGNORE_ORIENTATION)
        h, w = image.shape[:2]
        check((h, w) == (pin["height"], pin["width"]), "Incorrect image dimensions")
        refs = [(small, site.pixels(rect, w, h)) for small, rect in target]
        yield "site", n, image, dict(people=refs, keep=row["scene"] in keep)


def ppe_frames(z):
    import cv2
    import numpy as np
    root = "construction-ppe/"
    manifest = [json.loads(s) for s in z.read(root+"manifest.jsonl").splitlines()]
    rows = sorted((r for r in manifest if r["split"] == "val"), key=lambda r: r["file"])
    check(len(rows) == 200 and len({r["file"] for r in rows}) == 200, "Wrong split")
    for n, row in enumerate(rows, 1):
        name = row["file"]
        raw = z.read(root+"images/val/"+name)
        check(site.sha(raw) == row["sha256"], "Changed validation JPEG")
        label = z.read(root+"labels/val/"+name[:-4]+".txt").splitlines()
        check(len(label) == row["annotations"], "Label count changed")
        image = cv2.imdecode(np.frombuffer(raw, np.uint8),
                             cv2.IMREAD_COLOR | cv2.IMREAD_IGNORE_ORIENTATION)
        h, w = image.shape[:2]
        refs = [[], []]
        for line in label:
            k, x, y, a, b = map(float, line.split())
            if k not in (0, 6):
                continue
            box = (max(0., x-a/2), max(0., y-b/2), min(1., x+a/2), min(1., y+b/2))
            check(core.positive(box), "Invalid label")
            refs[int(k == 6)].append(box)
        native = [[site.pixels(rect, w, h) for rect in group] for group in refs]
        yield "native", n, image, dict(truth=native)
        iw, ih = (int(v*480/max(w, h)+.5) for v in (w, h))
        ox, oy = (1920-iw)//2, (1080-ih)//2
        stress = np.full((1080, 1920, 3), 114, dtype=np.uint8)
        stress[oy:oy+ih, ox:ox+iw] = cv2.resize(image, (iw, ih), interpolation=cv2.INTER_LINEAR)
        small = [[(ox+l*iw, oy+t*ih, ox+r*iw, oy+b*ih) for l, t, r, b in group] for group in refs]
        yield "stress", n, stress, dict(truth=small)


def process(image, detectors, index):
    start = perf_counter_ns()
    slots, excess = core.retain(detectors["scale"].predict(image, "squares")[0])
    shared = int((perf_counter_ns()-start)/1000)
    output = []
    for offset, key in enumerate(METHODS):
        pos = (index+offset) % len(core.VIEWS)
        for view in core.VIEWS[pos:] + core.VIEWS[:pos]:
            start = perf_counter_ns()
            row = infer(detectors[key], image, view, slots)
            row.update(model=key, view=view, elapsedUS=int((perf_counter_ns()-start)/1000))
            output.append(row)
    return dict(personUS=shared, overflow=excess, slots=slots, arms=output)


def main():
    import cv2
    import numpy as np
    import onnxruntime as ort
    import PIL
    parser = argparse.ArgumentParser(description=__doc__)
    parser.add_argument("--out", required=True, help="A new private folder name below work/")
    parser.add_argument("--site", default="construction-v2")
    parser.add_argument("--zip", type=Path, default=ROOT/"work/v1/ppe.zip")
    parser.add_argument("--rf", type=Path, default=ROOT/"work/focus-models")
    args = parser.parse_args()
    check(file_hash(PLAN_FILE) == HASH, "Unexpected focus plan")
    cv2.setNumThreads(1)
    cv2.ocl.setUseOpenCL(False)
    folder = site.local.workspace(args.out, create=True)
    check(not any(folder.iterdir()), "Choose a new study folder")
    meta = dict(plan=HASH, source=signatures(), cpu=platform.machine(), os=platform.system(),
                versions=dict(python=platform.python_version(), cv=cv2.__version__, PIL=PIL.__version__,
                              numpy=np.__version__, ort=ort.__version__), threads=1)
    from itertools import chain
    with checked_archive(args.zip) as z:
        detectors = models(args.rf)
        warmup(detectors)
        tally = Counter()
        print("Warmups complete", flush=True)
        with (folder/"private.jsonl").open("x", encoding="utf-8") as log:
            for i, (kind, number, img, refs) in enumerate(chain(sample_site(args.site), ppe_frames(z))):
                order = number-1 if kind != "stress" else number+1
                row = process(img, detectors, order)
                row.update(kind=kind, n=number, refs=refs)
                log.write(json.dumps(row, allow_nan=False, separators=(",", ":"))+"\n")
                log.flush()
                tally[kind] += 1
                if i % 20 == 0 or kind == "site" or i == 408:
                    print(i+1, kind, number, len(row["slots"]), flush=True)
    check(tally == {"site": 9, "native": 200, "stress": 200}, "Incomplete study")
    check(signatures() == meta["source"], "Code changed during measurement")
    meta["trace"] = file_hash(folder/"private.jsonl")
    site.local.save(folder/"meta.json", (json.dumps(meta, indent=2)+"\n").encode())
    print("Study complete", dict(tally), flush=True)


if __name__ == "__main__":
    main()

