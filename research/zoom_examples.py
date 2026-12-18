"""Build the interactive examples from the prior synthetic validation pair.

No images from the one-crop evaluation cohorts. Store only prior block luma,
selected view proposals, source hashes and binary 78x78 masks for display.
"""
from __future__ import annotations

from argparse import ArgumentParser
from base64 import b64encode
from hashlib import sha256
import json
from pathlib import Path

if __package__:
    from . import zoom_measure as det, zoom_source as z
else:
    import zoom_measure as det
    import zoom_source as z

src = z.src
check = src.check
ROOT = z.HERE.parent
PRIOR = "c34abfd7cc55614e73b5421e49230a3d5da94ee25988972cb02714f5c2a06b14"


def layer(logits):
    import numpy as np
    check(logits.shape == (78, 78) and np.isfinite(logits).all(), "Invalid mask")
    return b64encode(np.packbits(logits > 0).tobytes()).decode("ascii")


def view(img, net, i, tile):
    import cv2
    if tile is None:
        part = img
    else:
        x, y = det.WINDOWS[tile]
        part = img[y:y+det.SIDE, x:x+det.SIDE]
    n = det.MODELS[i]["input"]
    resized = cv2.resize(part, (n, 360 if i == 0 and tile is None else n),
                         interpolation=cv2.INTER_LINEAR)
    if i == 0 and tile is None:
        resized = cv2.copyMakeBorder(resized, 140, 140, 0, 0, cv2.BORDER_CONSTANT,
                                     value=(114, 114, 114))
    pin = sha256(cv2.cvtColor(resized, cv2.COLOR_BGR2RGB)).hexdigest()
    tensor = sha256(det.tensor(part, i).astype("<f4", copy=False)).hexdigest()
    masks = []
    if i:
        raw = det.call(net, i, img, tile, masks=True)
        boxes = [b for b, _ in raw]
        masks = [layer(mask) for _, mask in raw]
    else:
        boxes = det.call(net, i, img, tile)
    return dict(boxes=boxes, masks=masks, pixels=pin, tensor=tensor)


def build(earlier, img, nets, row, still, render):
    import cv2
    import numpy as np
    check(sha256(img).hexdigest() == row[3][render] == still["bgr"], "Image hash mismatch")
    picture = ROOT/"media/warehouse"/still["file"]
    check(src.digest(picture) == still["sha256"] and
          np.array_equal(img, cv2.imread(str(picture))), "Lossless preview mismatch")
    activity = det.motion(earlier, img)
    methods = []
    for i, net in enumerate(nets):
        views = [view(img, net, i, tile) for tile in [None, *range(15)]]
        boxes = views[0]["boxes"]
        if not i:
            check(boxes == row[4][render][2], "YOLO26s full view differs from prior study")
        sums = det.totals(det.without_boxes(activity, boxes, det.CUTS[i]))
        methods.append(dict(sums=sums, choice=det.choose(sums), views=views))
    sums = det.totals(activity)
    return dict(camera=row[0], frame=row[1], render=render, references=row[2],
                still=still["file"], sha256=still["sha256"], rgb=still["rgb"],
                earlier=sha256(earlier).hexdigest(),
                luma=b64encode(det.luma(earlier).astype(np.uint8).tobytes()).decode("ascii"),
                motion=sums, choice=det.choose(sums), methods=methods)


def examples(folder, cache):
    import cv2
    cv2.setNumThreads(1)
    report = ROOT / "outputs/warehouse-study.json"
    check(src.digest(report) == PRIOR, "Unexpected prior")
    old = json.loads(report.read_bytes())
    nets = det.sessions(cache)
    result = []
    for clip in old["media"]["views"]:
        cam = clip["camera"]
        for v in (0, 1):
            name = src.movie(cam, v)
            path = src.local(folder, name)
            src.verify_file(path, src.INPUTS[name])
            src.check_clock(path, src.SOURCE["views"][v])
            inputs = dict(src.decode(path, (60, 75, 210, 225)))
            for a in clip["anchors"]:
                f = a["frame"]
                row, = [r for r in old["examples"] if r[:2] == [cam, f]]
                result.append(build(inputs[f-z.LAG], inputs[f], nets, row, a["views"][v], v))
                print(cam, v, f, flush=True)
    return dict(schema=1, plan=z.PLAN_HASH, prior=PRIOR, synthetic=True,
                source="NVIDIA Physical AI Smart Spaces · MTMC_Tracking_2026 · 020/021 · CC BY 4.0",
                changes="6x6 block luma from 15 frames earlier, person boxes, model masks and scoring inputs",
                role="Previously inspected validation frames. Excluded from the four-pair evaluation.",
                masks="78x78, query logits >0, row major, most significant bit first",
                examples=result)


if __name__ == "__main__":
    cli = ArgumentParser(description=__doc__)
    cli.add_argument("root", type=Path, help="Directory containing Warehouse_020 and Warehouse_021")
    cli.add_argument("output", type=Path)
    cli.add_argument("--cache", type=Path, default=ROOT/"work/offline")
    args = cli.parse_args()
    det.save_one(args.output, examples(args.root.resolve(), args.cache.resolve()))
    print(src.digest(args.output))
