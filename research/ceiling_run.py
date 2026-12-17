"""Run fixed, paired assignment checks locally on a single warehouse camera sequence.

Only --run creates an output folder. Intermediate decisions stay under work/.
No saved images, person locations, landmarks, names or reusable identities.
"""
import argparse
from hashlib import sha256
import json
from math import isfinite
import os
from pathlib import Path
import platform
import sys

if __package__:
    from . import ceiling_input as source, ceiling_rules as rules, focus_trial as old
else:
    import ceiling_input as source
    import ceiling_rules as rules
    import focus_trial as old

core, check, encode = rules.crop, source.check, source.encode
SCRIPT = ("ceiling_input.py", "ceiling_rules.py", "ceiling_run.py")


def code():
    return {k: source.digest(source.PLAN.with_name(k)) for k in SCRIPT}


def offline(event, args):
    if event in ("socket.connect", "socket.getaddrinfo", "socket.sendto"):
        raise PermissionError("This run is offline")


def suppress(proposals):
    keep = []
    for p in sorted(proposals, key=lambda v: -v[0]):
        if not any(core.iou(p[1], prior[1]) > .50 for prior in keep):
            keep.append(p)
    return keep


def torso(row, side):
    """Read shoulder/hip keypoints only. The keypoint order is COCO 17."""
    check(len(row) == 56 and all(isfinite(float(x)) for x in row), "Malformed pose")
    x, y, w, h, confidence = map(float, row[:5])
    check(0 <= confidence <= 1, "Pose confidence out of range")
    if confidence < .35 or w <= 0 or h <= 0:
        return None
    rect = old.site.metrics.restore((0, 0, side, side, 0, side),
                                    [(x-w/2)/640, (y-h/2)/640, (x+w/2)/640, (y+h/2)/640])
    if not rect:
        return None
    points = []
    for joint in (5, 6, 11, 12):
        i = 5+3*joint
        u, v, c = map(float, row[i:i+3])
        points.append((u*side/640, v*side/640, c))
    return confidence, rect, points


class Orient:
    def __init__(self):
        import onnxruntime as ort
        options = ort.SessionOptions()
        options.intra_op_num_threads = options.inter_op_num_threads = 1
        options.execution_mode = ort.ExecutionMode.ORT_SEQUENTIAL
        self.net = ort.InferenceSession(str(source.WEIGHTS/"multi.onnx"), options,
                                        providers=["CPUExecutionProvider"])
        check(self.net.get_providers() == ["CPUExecutionProvider"], "Only the pinned CPU backend")

    def run(self, image):
        import cv2
        import numpy as np
        side = image.shape[0]
        check(image.shape == (side, side, 3), "Square inputs only")
        pixels = cv2.resize(image, (640, 640), interpolation=cv2.INTER_LINEAR)
        data = cv2.dnn.blobFromImage(pixels, 1/255, swapRB=True)
        result, = self.net.run(["output0"], {"images": data})
        check(result.shape == (1, 56, 8400) and np.isfinite(result).all(), "Unexpected pose output")
        matrix = result[0].T
        valid = [torso(q, side) for q in matrix[matrix[:, 4] >= .35]]
        return suppress([v for v in valid if v is not None])


def image_variant(image, view):
    import cv2
    if view == "roll":
        return cv2.rotate(image, cv2.ROTATE_90_CLOCKWISE)
    if view == "half":
        return cv2.resize(image, (320, 320), interpolation=cv2.INTER_AREA)
    check(view == "native", "Unknown transform")
    return image


def equipment(model, image, slots, view):
    """Generate all candidates before testing any gate. One head classifier pass per batch."""
    side = image.shape[0]
    tiles = core.tiles(slots, side, side, view)
    obs, heads = [], []
    for owner, bounds in tiles:
        if isinstance(model, old.HeadPair):
            heads.extend((owner, p, rect) for p, rect in model.heads(image, bounds))
        else:
            groups = [[], []]
            model.crop(image, bounds, groups)
            for label, rows in enumerate(groups):
                obs.extend((owner, label, p, rect) for p, rect in rows if p >= core.CUT)
    for start in range(0, len(heads), 8):
        batch = heads[start:start+8]
        probs = model.probabilities(image, [v[2] for v in batch])
        for (owner, p, rect), value in zip(batch, probs, strict=True):
            check(0 <= value <= 1, "Invalid helmet classifier result")
            obs.append((owner, int(value < .5), p, rect))
    return obs, len(tiles), (len(heads)+7)//8


def compatible(truth, candidates, minimum=.50):
    """Reference indices with at least one overlapping candidate, before one-to-one assignment."""
    return [j for j, box in enumerate(truth) if
            any(core.iou(box, rect) >= minimum for rect in candidates)]


def evaluate(view, detector, image, slots, areas, truth, verify):
    obs, calls, batches = equipment(detector, image, slots, view)
    data = {"candidates": len(obs), "calls": calls, "batches": batches, "rules": {}}
    for rule in rules.RULES:
        rows, gates = rules.assign(slots, areas, rule, obs)
        if rule == "band" and verify:
            earlier = old.infer(detector, image, view, slots)
            check(earlier["evidence"] == rows and earlier["outside"] == gates["outside"]+gates["owner"]
                  and earlier["ambiguous"] == gates["ambiguous"], "Earlier fixed-band output changed")
        outcomes = rules.matching(rows, truth)
        # Diagnostic tests never create, remove or re-rank predictions.
        for k, refs in enumerate(truth):
            before = [x[3] for x in obs if x[1] == k]
            surviving = []
            for owner, cls, p, box in obs:
                if cls != k:
                    continue
                fit = rules.locate(slots, areas, rule, box)
                if len(fit) == 1 and owner in (None, fit[0]):
                    surviving.append(box)
            top = [row[k][1] for row in rows if row[k] is not None]
            after = [row[k][1] for row in rows if core.state(row) == k]
            outcomes[k].update(loose=compatible(refs, before, .10),
                               raw=compatible(refs, before),
                               ranked=compatible(refs, top),
                               accepted=compatible(refs, surviving),
                               chosen=compatible(refs, after))
        data["rules"][rule] = dict(gates=gates, states=rules.count_states(rows), evidence=outcomes)
    return data, source_hash(obs)


def source_hash(obs):
    """The digest is transient and contributes to one local run signature only."""
    return sha256(encode(obs)).hexdigest()


def measure(img, truth, variant, models, pose, trace):
    image = image_variant(img, variant)
    refs = [[rules.transform(q, variant) for q in group] for group in truth]
    slots, overflow = core.retain(models["scale"].predict(image, "squares")[0])
    choices = pose.run(image)
    areas = rules.regions(slots, choices, image.shape[0])
    trace.update(encode(slots))
    table = dict(variant=variant, labels=list(map(len, refs)), slots=len(slots), overflow=overflow,
                 poses=len(choices), reasons=[sum(row[0] == code for row in areas) for code in rules.REASONS],
                 centers=rules.diagnostics(slots, areas, refs), methods={})
    for model in old.METHODS:
        run = table["methods"][model] = {}
        for view in core.VIEWS:
            row, h = evaluate(view, models[model], image, slots, areas, refs, variant == "native")
            trace.update(h.encode())
            run[view] = row
    return table


def run(tag):
    import cv2
    import numpy as np
    import onnxruntime as ort
    import PIL
    spec = source.plan()
    signature = code()
    cv2.setNumThreads(1)
    cv2.ocl.setUseOpenCL(False)
    for name, (_, h) in source.assets(spec).items():
        source.verify(name, h, 200 << 20)
    out = source.local(source.WORK/tag)
    check(tag in ("first", "second") and not out.exists(), "Use a new run folder")
    trace = sha256()
    with source.checked_archive(spec) as z:
        items = source.index(z, spec)
        models, pose = old.models(source.WEIGHTS), Orient()
        old.warmup(models)
        pose.run(np.zeros((640, 640, 3), dtype=np.uint8))
        out.mkdir(mode=0o700)
        print("Verified split, six local graphs and CPU settings", flush=True)
        with (out/"local.jsonl").open("xb") as stream:
            for i, (frame, key, truth) in enumerate(items):
                check(frame == 744+i, "Order changed")
                image = cv2.imdecode(np.frombuffer(z.read(key), np.uint8),
                                     cv2.IMREAD_COLOR | cv2.IMREAD_IGNORE_ORIENTATION)
                check(image is not None and image.shape == (640, 640, 3), "Unexpected JPEG")
                trace.update(image.tobytes())
                for variant in rules.VARIANTS:
                    row = measure(image, truth, variant, models, pose, trace)
                    stream.write(encode(row))
                if (i+1) % 6 == 0:
                    print("Completed", i+1, "of 72 frames", flush=True)
    check(code() == signature and spec == source.plan(), "Protocol changed during run")
    meta = dict(schema=1, plan=source.PIN, source=signature, trace=trace.hexdigest(),
                outcomes=source.digest(out/"local.jsonl"), python=platform.python_version(),
                ort=ort.__version__, cv=cv2.__version__, pillow=PIL.__version__, numpy=np.__version__)
    with (out/"meta.json").open("xb") as stream:
        stream.write(encode(meta))
    print("Finished", meta["outcomes"])


if __name__ == "__main__":
    args = argparse.ArgumentParser(description=__doc__)
    args.add_argument("--run", choices=("first", "second"), required=True)
    os.umask(0o077)
    sys.addaudithook(offline)
    run(args.parse_args().run)
