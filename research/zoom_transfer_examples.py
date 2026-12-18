"""Reuse three previously published stills without publishing a new raw frame."""
from argparse import ArgumentParser
from base64 import b64encode
from hashlib import sha256
import json
from pathlib import Path

if __package__:
    from . import zoom_transfer as work
else:
    import zoom_transfer as work

plan = work.inp
det, check = plan.det, work.check
SAMPLES = "zoom-transfer-examples.json"


def tensors(img, index, slot):
    """Hash the exact byte and float inputs supplied to the two detector sessions."""
    import cv2
    part = img
    if slot != -1:
        x, y = det.WINDOWS[slot]
        part = img[y:y+det.SIDE, x:x+det.SIDE]
    n = det.MODELS[index]["input"]
    pad = index == 0 and slot == -1
    resized = cv2.resize(part, (n, 360 if pad else n), interpolation=cv2.INTER_LINEAR)
    if pad:
        resized = cv2.copyMakeBorder(resized, 140, 140, 0, 0, cv2.BORDER_CONSTANT, value=(114,)*3)
    value = sha256(cv2.cvtColor(resized, cv2.COLOR_BGR2RGB)).hexdigest()
    tensor = sha256(det.tensor(part, index).astype("<f4", copy=False)).hexdigest()
    return [value, tensor]


def example(cam, second, meta, row, records, weights):
    """Return single detection slots only for a teaching image already in the repository."""
    import cv2
    import numpy as np
    check((cam, second) in work.ANCHORS and meta["second"] == second == row[0],
          "Choose one of the three fixed teaching examples")
    source = work.ROOT/"media/tiles"/(cam.lower()+".png")
    check(work.digest(source) == meta["sha256"] and source.relative_to(work.ROOT).as_posix()
          == meta["file"], "Different still")
    (sec, earlier, img), = list(plan.pairs(cam, [second]))
    check(sec == second and row[1] == [sha256(x).hexdigest() for x in (earlier, img)],
          "Camera pixels changed")
    picture = plan.expand(cv2.imread(str(source)))
    check(np.array_equal(picture, img), "Teaching image no longer matches source")
    rgb = cv2.cvtColor(img, cv2.COLOR_BGR2RGB)
    refs = [list(x.box) for x in plan.clips.references(cam)[sec]]
    check(refs == meta["boxes"] and records[:2] == [work.ORDER.index(cam), sec],
          "Different example annotations or time")
    activity = det.motion(earlier, img).astype(np.uint8)
    check(det.totals(activity) == row[2], "Motion summaries changed")
    methods = []
    for m, (remaining, picked, slots) in enumerate(row[4]):
        coords, _ = work.decide(row[1:], m, weights[m])
        check(coords == records[m+3][0] and
              remaining == det.totals(det.without_boxes(activity, slots[0], det.CUTS[m])),
              "Location drift")
        expected = [tensors(img, m, j) for j in range(-1, 15)]
        methods.append(dict(expected=expected, slots=slots, residual=remaining, choice=picked))
    return dict(camera=cam, second=sec, height=meta["height"], file=meta["file"],
                sha256=meta["sha256"], rgb=sha256(rgb).hexdigest(), references=refs,
                motion=row[2], activity=b64encode(activity.tobytes()).decode("ascii"), methods=methods)


def prepare(run, folder):
    import cv2
    cv2.setNumThreads(1)
    work.check_public(folder)
    rows, _ = work.read_run(run)
    stored = json.loads((folder/work.REPORT).read_bytes())
    check(work.stamp(rows) == stored["measurement"][0], "Use the original primary run")
    table = json.loads((folder/work.DATA).read_bytes())["seconds"]
    meta = json.loads((work.OUT/"tiles-frames.json").read_bytes())["frames"]
    examples = []
    for cam, sec in work.ANCHORS:
        i = work.ORDER.index(cam)
        examples.append(example(cam, sec, meta[cam], rows[i][sec-1], table[i*299+sec-1],
                                stored["refit"]))
    return dict(schema=1, plan=plan.PIN,
                source="MEVA KF1 1.0, Kitware Inc. / IARPA · CC BY 4.0. "
                       "Same three teaching images as in tiles-frames.json. "
                       "Boxes, motion and per-window outputs. See media/SOURCES.md.",
                activity="6 x 6 block brightness differences at a 15-frame interval, "
                         "thresholded then clipped to 0..63. No additional raw images.",
                reference=work.digest(work.OUT/"tiles-frames.json"),
                seconds=stored["secondsSHA256"], examples=examples)


def main():
    cli = ArgumentParser(description=__doc__)
    cli.add_argument("--first", type=Path, required=True)
    cli.add_argument("--folder", type=Path, required=True)
    cli.add_argument("--check", action="store_true")
    args = cli.parse_args()
    blob = work.compact(prepare(args.first, args.folder))
    target = args.folder/SAMPLES
    if args.check:
        check(blob == target.read_bytes(), "Different browser input")
    else:
        with target.open("xb") as f:
            f.write(blob)
    print("Verified three teaching examples", sha256(blob).hexdigest())


if __name__ == "__main__":
    main()
