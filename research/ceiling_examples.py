"""Reproduce the three credited teaching scenes, never the warehouse frames.

CPU detections are stored once per detector/crop. The browser changes only
the association rule. Pose outputs are reduced to one eligibility code and
two circles per current person box before writing. No keypoints or tracks.
"""
import argparse
import json
from pathlib import Path
import sys

if __package__:
    from . import ceiling_run as run, focus_examples as examples
else:
    import ceiling_run as run
    import focus_examples as examples

src, core, rules, old = run.source, run.core, run.rules, run.old
DEST = src.ROOT/"outputs/ceiling-scenes.json"
ASSETS = src.ROOT/"outputs/ceiling-assets.json"


def anchors(net, image):
    """Same full image pose pass with letterboxing for non-square teaching scenes."""
    import cv2
    import numpy as np
    h, w = image.shape[:2]
    scale = 640/max(w, h)
    sw, sh = (max(1, round(n*scale)) for n in (w, h))
    l, t = (640-sw)//2, (640-sh)//2
    pixels = np.full((640, 640, 3), 114, dtype=np.uint8)
    pixels[t:t+sh, l:l+sw] = cv2.resize(image, (sw, sh), interpolation=cv2.INTER_LINEAR)
    data = cv2.dnn.blobFromImage(pixels, 1/255, swapRB=True)
    out, = net.run(["output0"], {"images": data})
    src.check(out.shape == (1, 56, 8400) and np.isfinite(out).all(), "Unexpected posture result")
    rows = []
    for row in out[0].T[out[0, 4] >= .35]:
        x, y, a, b, p = map(float, row[:5])
        rect = old.site.metrics.restore((0, 0, w, h, 0, w),
                                        [(x-a/2-l)/sw, (y-b/2-t)/sh, (x+a/2-l)/sw, (y+b/2-t)/sh])
        if not rect:
            continue
        joints = []
        for index in (5, 6, 11, 12):
            k = 5+3*index
            u, v, c = map(float, row[k:k+3])
            xx, yy = (u-l)/sw*w, (v-t)/sh*h
            joints.append((xx, yy, c if 0 <= xx < w and 0 <= yy < h else 0))
        rows.append((p, rect, joints))
    return run.suppress(rows)


def candidates(model, image, slots, view):
    h, w = image.shape[:2]
    observations = []
    for owner, bounds in core.tiles(slots, w, h, view):
        if isinstance(model, old.HeadPair):
            heads = model.heads(image, bounds)
            for i in range(0, len(heads), 8):
                batch = heads[i:i+8]
                values = model.probabilities(image, [r for _, r in batch])
                observations.extend((owner, int(v < .5), p, r)
                                    for (p, r), v in zip(batch, values, strict=True))
        else:
            groups = [[], []]
            model.crop(image, bounds, groups)
            for label, pairs in enumerate(groups):
                observations.extend((owner, label, p, r) for p, r in pairs if p >= core.CUT)
    return observations


def scene(image, detectors, pose, earlier):
    h, w = image.shape[:2]
    slots, overflow = core.retain(detectors["scale"].predict(image, "squares")[0])
    src.check(src.encode(slots) == src.encode(earlier["slots"]) and overflow == earlier["overflow"],
              "Existing example person boxes changed")
    areas = rules.regions(slots, anchors(pose.net, image), max(w, h))
    methods = {}
    for name in old.METHODS:
        methods[name] = {}
        for view in core.VIEWS:
            signals = candidates(detectors[name], image, slots, view)
            rows, stats = rules.assign(slots, areas, "band", signals)
            ref = earlier["models"][name][view]
            src.check(src.encode(rows) == src.encode(ref["evidence"])
                      and stats["ambiguous"] == ref["ambiguous"]
                      and stats["outside"]+stats["owner"] == ref["outside"], "Crop evidence changed")
            methods[name][view] = signals
    return dict(width=w, height=h, slots=slots, overflow=overflow, areas=areas, models=methods)


def build():
    import cv2
    cv2.setNumThreads(1)
    cv2.ocl.setUseOpenCL(False)
    spec = src.plan()
    models = {}
    for path, (url, digest) in src.assets(spec).items():
        src.verify(path, digest, 200 << 20)
        if path.stem in ("ppe", "newppe", "multi", "scale"):
            models[path.stem] = [url.removeprefix("https://huggingface.co/"), path.stat().st_size, digest]
    sources = examples.media.manifest()
    examples.media.verify(sources)
    ref = json.loads(examples.DEST.read_bytes())["examples"]
    detectors, pose = old.models(src.WEIGHTS), run.Orient()
    data = {}
    for source in sources["sources"]:
        name = source["key"]
        data[name] = []
        for second, image in examples.frames(source):
            prev = ref[name][second]
            src.check(second == prev["second"] and
                      image.shape[:2] == (prev["height"], prev["width"]), "Scene mismatch")
            data[name].append(scene(image, detectors, pose, prev))
    src.check(len(data) == 3 and sum(map(len, data.values())) == 14, "Wrong scenes")
    return (dict(schema=1, mode="precomputed", sampleHz=1, sources=examples.media.PIN, plan=src.PIN,
                 code=run.code(), earlier=src.digest(examples.DEST), generator=src.digest(Path(__file__)),
                 examples=data), dict(schema=1, plan=src.PIN, models=models))


if __name__ == "__main__":
    parser = argparse.ArgumentParser(description=__doc__)
    parser.add_argument("--write", action="store_true", help="Create a new pair of output files")
    args = parser.parse_args()
    sys.addaudithook(run.offline)
    for dest, result in zip((DEST, ASSETS), build(), strict=True):
        if args.write:
            with dest.open("xb") as f:
                f.write(src.encode(result))
        else:
            src.check(dest.read_bytes() == src.encode(result), "Different example data")
    print("Checked 14 licensed examples, all 168 crop outputs and four browser model digests.")

