"""Height bins for the paired camera study. The saved table contains no images or tracks.

Without --run, only public counts and the Python standard library are needed.
With --run, the verified local study frames and original detector files are required.
"""
import argparse
from bisect import bisect_left
import csv
from itertools import product
import json
import math
import sys

if __package__:
    from . import verify_campus as base
else:
    import verify_campus as base

trial, frames, sha, local, check = base.trial, base.frames, base.sha, base.local, base.check
ROOT = base.ROOT
SPEC = ROOT / "research/scale-strata-plan.json"
SAVED = ROOT / "outputs/scale-strata.json"
PROGRAM = ROOT / "research/scale_strata.py"
PIN = "963e35418072bc3899c3e91cc9c952ca7f86cfd64683ddd7000b1fd334b513fd"
BOUNDS = (20, 40, 60)
# The original preliminary counts used binary64 coordinates. One supplied
# height of 20.000000000000001 becomes exactly 20.0 in that calculation.
# Keep both readings of the frozen protocol, with the same detection matches.
PRELIMINARY = {17: [26, 10, 1], 24: [20, 18, 7]}
HEIGHTS = {17: [26, 10, 1], 24: [19, 19, 7]}
LAYOUTS = ["full", "halves", "squares", "grid"]
MODELS = ["vehicle", "scale", "rtv4"]
CAMERAS = (17, 24)
COLUMNS = ["model", "camera", "heightExclusive", "heightInclusive", "reference", *LAYOUTS,
           "overlapOnlyVsFull", "fullOnlyVsOverlap", "overlapOnlyVsHalves", "halvesOnlyVsOverlap"]


def protocol():
    data = SPEC.read_bytes()
    check(sha(data) == PIN, "Height protocol changed")
    p = json.loads(data)
    check(p["countsByCamera"] == {str(k): v for k, v in PRELIMINARY.items()} and
          p["models"] == MODELS and p["layouts"] == LAYOUTS and
          p["inclusiveBounds"] == list(BOUNDS) and p["score"] == .35 and p["iou"] == .5,
          "Protocol mismatch")
    return p


def group(height):
    """Use the supplied height in annotation units, before any rescaling."""
    check(math.isfinite(height) and height > 0, "Invalid label height")
    return bisect_left(BOUNDS, height)


def heights(blob, binary=False):
    tracks = frames.tracks(blob)
    bins = {}
    for camera in CAMERAS:
        for when in range(180, 195):
            valid = [box for t, visible, box in tracks[camera]
                     if t == when and visible == 1 and box[0] < box[2] and box[1] < box[3]]
            bins[camera, when] = [
                group(float(box[3])-float(box[1]) if binary else box[3]-box[1])
                for box in valid]
        check([sum(bins[camera, j].count(h) for j in range(180, 195)) for h in range(3)] ==
              (PRELIMINARY if binary else HEIGHTS)[camera], "Different height distribution")
    return bins


def count(labels, groups, predicted):
    check(len(groups) == len(labels) and set(predicted) == set(LAYOUTS),
          "Missing label or layout")
    check(all(type(v) is int and v in range(4) and small == (v < 3)
              for (small, _), v in zip(labels, groups)), "Inconsistent size group")
    boxes = [rect for _, rect in labels]
    threshold = trial.CUTS.index(.35)
    hits = [trial.metrics.assign(boxes, predicted[name])[threshold][0] for name in LAYOUTS]
    cells = [[0]*16 for _ in BOUNDS]
    for i, band in enumerate(groups):
        if band == 3:
            continue
        mask = sum(1 << j for j, matches in enumerate(hits) if i in matches)
        cells[band][mask] += 1
    return cells


def summary(hist):
    """Each of 16 cells is one pattern of hits across four layouts."""
    check(type(hist) is list and len(hist) == 16 and
          all(type(v) is int and 0 <= v <= 45 for v in hist), "Invalid histogram")
    hits = [sum(n for mask, n in enumerate(hist) if mask & (1 << i)) for i in range(4)]

    def only(a, b):
        return sum(n for mask, n in enumerate(hist) if mask & (1 << a) and not mask & (1 << b))

    return [sum(hist), *hits, only(2, 0), only(0, 2), only(2, 1), only(1, 2)]


def verify(records, reference, binary=False):
    check([m["id"] for m in reference["models"]] == MODELS and
          reference["layouts"] == LAYOUTS and reference["thresholds"][1] == .35, "Layout changed")
    rows = []
    for entry, key in zip(base.length(records, 6), product(MODELS, CAMERAS), strict=True):
        base.keys(entry, "model camera hist")
        mid, cam = key
        check(type(entry["camera"]) is int and (entry["model"], entry["camera"]) == key,
              "Different model or camera order")
        bands = base.length(entry["hist"], 3)
        for j, hist in enumerate(bands):
            numbers = summary(hist)
            check(numbers[0] == (PRELIMINARY if binary else HEIGHTS)[cam][j],
                  "Wrong number of references")
            rows.append([mid, cam, 20*j, 20*(j+1), *numbers])
        source = next(r for r in reference["frames"] if r["model"] == mid)
        frames_for_camera = [s["counts"][1]["small"] for s in source["samples"] if s["camera"] == cam]
        check(len(frames_for_camera) == 15, "Incomplete camera")
        check([sum(v) for v in zip(*bands)] == [sum(v) for v in zip(*frames_for_camera)],
              "Height bins do not reconstruct the primary matches")
    return rows


def metadata(reference):
    plan = protocol()
    return dict(schema=1, doi=plan["source"]["doi"], version="2.0.0", license="CC BY 4.0",
                planSHA256=PIN, codeSHA256=sha(PROGRAM.read_bytes()),
                sourceSHA256=sha(base.encoded(reference)), layouts=LAYOUTS,
                calls=1260, score=.35, iou=.5, inclusiveBounds=BOUNDS,
                heightArithmetic={"records": "source-decimal", "binary64": "float-endpoints"})


def compare(exact, binary, reference):
    rows = verify(exact, reference)
    control = verify(binary, reference, True)
    for a, b in zip(exact, binary, strict=True):
        if a["camera"] == 17:
            check(a == b, "Unexpected change in the first view")
            continue
        diff = [[y-x for x, y in zip(left, right, strict=True)]
                for left, right in zip(a["hist"], b["hist"], strict=True)]
        check(sorted(diff[0]) == [0]*15+[1] and diff[1] == [-x for x in diff[0]]
              and diff[2] == [0]*16, "More than one boundary assignment changed")
    return rows, control


def unpack(raw, reference):
    wanted = metadata(reference)
    base.keys(raw, " ".join(wanted)+" records binary64")
    actual = {k: raw[k] for k in wanted}
    check(json.dumps(actual, sort_keys=True) == json.dumps(wanted, sort_keys=True),
          "Supplement inputs or measurements changed")
    return compare(raw["records"], raw["binary64"], reference)


def measure(name, reference, destination):
    import cv2
    import numpy as np
    import onnxruntime as ort
    cv2.setNumThreads(0)
    cv2.ocl.setUseOpenCL(False)
    versions = reference["versions"]
    check(cv2.getNumThreads() == 1 and versions["opencv"] == cv2.__version__ and
          versions["onnxruntime"] == ort.__version__ and versions["numpy"] == np.__version__,
          "Different measurement runtime")
    check(not destination.exists(), "Use a fresh work directory")
    folder = local.workspace(name)
    pins, refs = frames.verified(name)
    blob = trial.source.annotations(folder)
    bins = [heights(blob), heights(blob, True)]
    plan = metadata(reference)
    tables = [[], []]
    calls = 0
    for spec in local.PLAN["models"]:
        engine = trial.baseline.Detector(spec, trial.baseline.model_path(spec))
        for cam in CAMERAS:
            counts = [[[0]*16 for _ in BOUNDS] for _ in bins]
            for row in pins["videos"][str(cam)]["frames"]:
                t = row["second"]
                raw = local.raw_file(frames.frame(folder, cam, t), frames.SIZE)
                check(sha(raw) == row["bgrSHA256"], "Different source frame")
                image = np.frombuffer(raw, dtype=np.uint8).reshape((1080, 1920, 3))
                pred = {v: engine.predict(image, v)[0] for v in LAYOUTS}
                calls += sum(reference["calls"])
                for j, groups in enumerate(bins):
                    strata = count(refs[cam][t], groups[cam, t], pred)
                    counts[j] = [[a+b for a, b in zip(x, y)] for x, y in zip(counts[j], strata)]
            for rows, hist in zip(tables, counts):
                rows.append(dict(model=spec["id"], camera=cam, hist=hist))
        print("Checked", spec["name"], flush=True)
        del engine
    check(calls == 1260 and plan == metadata(reference), "Study changed")
    compare(*tables, reference)
    plan["records"], plan["binary64"] = tables
    local.save(destination, (json.dumps(plan, separators=(",", ":"))+"\n").encode())


def main():
    parser = argparse.ArgumentParser(description=__doc__)
    mode = parser.add_mutually_exclusive_group()
    mode.add_argument("--run", metavar="NAME")
    mode.add_argument("--csv", action="store_true")
    args = parser.parse_args()
    source = (local.workspace(args.run)/"runs.json") if args.run else base.RUNS
    reference = base.derive(source)
    result = SAVED
    if args.run:
        result = local.workspace(args.run)/"strata.json"
        measure(args.run, reference, result)
    else:
        check(base.encoded(reference) == base.REPORT.read_bytes(), "Primary study changed")
    values, controls = unpack(json.loads(local.raw_file(result, 16384)), reference)
    if args.csv:
        writer = csv.writer(sys.stdout, lineterminator="\n")
        writer.writerow(["heightArithmetic", *COLUMNS])
        for which, table in (("source-decimal", values), ("float-endpoints", controls)):
            writer.writerows([[which, *line] for line in table])
    else:
        print("Verified 18 height bins in two arithmetic modes and reconstructed 96 primary cells")


if __name__ == "__main__":
    try:
        main()
    except (ValueError, ImportError, OSError, AssertionError, KeyError, IndexError, TypeError) as error:
        sys.exit(str(error))
