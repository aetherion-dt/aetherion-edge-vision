"""Separate the CPU-to-JS ranking check from three end-to-end browser runs.

Default checks are offline and require only the Python standard library.
After running the bridge and browser scripts, --from-dir checks those new
measurements. It never changes the committed reference.
"""
import argparse
from pathlib import Path
import re

if __package__:
    from . import tiles_frames as demo
else:
    import tiles_frames as demo

data, report, bridge = demo.data, demo.report, demo.bridge
keys, check = report.keys, data.check
OUT = data.ROOT/"outputs"/"tiles-parity.json"
PICTURES = "079192db288e99be32a3cb15b050e62304ba16982c4d64a7ae611268c66c2997"
BROWSERS = ("chrome", "gpu", "webkit")
CODE = (*bridge.SCRIPTS, "research/check-tiles-device.cjs", "research/tiles_frames.py", "tiles-device.js",
        "tiles-worker.js", "focus-pixels.js", "plume-core.js", "browser-models.json",
        "outputs/plume-assets.json")


def signature():
    return {name: data.digest((data.ROOT/name).read_bytes()) for name in CODE}


def digest(s):
    return isinstance(s, str) and re.fullmatch(r"[0-9a-f]{64}", s)


def read_input(f):
    import json
    check(f.is_file() and f.resolve() == f and 0 < f.stat().st_size < 18000, "Unexpected input file")
    return json.loads(f.read_bytes(), object_pairs_hook=report.unique)


def pixel_hashes(frames):
    import cv2
    cv2.setNumThreads(1)
    cv2.ocl.setUseOpenCL(False)
    result = {}
    for c, v in frames.items():
        img = cv2.imread(str(demo.name(c)), cv2.IMREAD_COLOR)
        check(data.digest(cv2.cvtColor(img, cv2.COLOR_BGR2RGBA).tobytes()) == v["rgba"], "Decoded pixels")
        result[c] = [data.digest(demo.detect.prepare(img, area)[0].tobytes())
                     for area in demo.detect.views(v["width"], v["height"])]
    return result


def build(folder):
    import subprocess
    versions = subprocess.check_output(["node", "-v"], text=True).strip()
    frames = report.read(demo.TABLE)
    demo.verify(frames)
    doc = dict(schema=1, code=signature(), node=versions, source=PICTURES,
               tensors=pixel_hashes(frames["frames"]), rankings={}, browsers={})
    for m in data.MODELS:
        doc["rankings"][m] = {cam: read_input(folder/f"port-{m}-{cam}.json") for cam in data.CAMERAS}
    for k in BROWSERS:
        doc["browsers"][k] = read_input(folder/f"tl-browser-{k}.json")
    return doc


def ranking(d, model, camera):
    keys(d, ("boxes", "camera", "changed", "changedFrames", "changedMatches", "code",
             "differentLengths", "frames", "maxPixel", "maxScore", "model", "release", "sameCoverage"))
    check(d["camera"] == camera and d["model"] == model and d["code"] == bridge.pins()
          and d["release"] == report.PUBLISHED, "Mismatched ranking sources")
    check(d["frames"] == 300 and d["changedFrames"] == d["changedMatches"] == 0
          and d["sameCoverage"] is True, "Different JS coverage")
    for key in ("boxes", "changed", "differentLengths", "maxPixel", "maxScore"):
        keys(d[key], data.MERGES)
        for v in d[key].values():
            if key in ("maxPixel", "maxScore"):
                check(0 <= v <= (1e-6 if key == "maxPixel" else 1e-9), "Coordinate or score drift")
            elif key == "boxes":
                check(report.natural(v) and 0 < v <= 300*24, "Unexpected output count")
            else:
                check(v == 0, "Changed rank")
    return sum(d["boxes"].values())


def captures(entry, frame, method, model):
    keys(entry, ("outputs", "grid", "maxPixel", "maxScore"))
    ranked = frame["rankings"][model][method]
    check(entry["outputs"] == [len(ranked)]*2, "Output counts changed")
    check(0 <= entry["maxPixel"] <= max(frame["width"], frame["height"])
          and entry["maxScore"] >= 0, "Invalid numeric difference")
    refs = [data.Reference(b, False, None) for b in frame["boxes"]]
    expected = []
    for cap in (4, 12, 24):
        for cut in (.3, .5, .7):
            n = len(bridge.score.assign(refs, ranked[:cap], cut)[0])
            expected.append([n, n, 0, 0])
    check(entry["grid"] == expected, "A matched label or its rank changed")


def browser(d, name, tensors, frames):
    keys(d, ("engine", "version", "gpu", "source", "models", "pixels"))
    check(d["engine"] == ("webkit" if name == "webkit" else "chrome") and
          d["gpu"] is (name == "gpu") and re.fullmatch(r"[0-9.]{3,25}", d["version"])
          and d["source"] == PICTURES, "Unexpected browser or examples")
    keys(d["pixels"], data.CAMERAS)
    keys(d["models"], data.MODELS)
    for c, v in d["pixels"].items():
        check(v == dict(rgba=frames[c]["rgba"], tensors=tensors[c]), "Input tensor or pixels changed")
    calls = 0
    for m, items in d["models"].items():
        keys(items, data.CAMERAS)
        for c, row in items.items():
            keys(row, ("calls", "comparison", "counts", "digest", "engine", "repeatIdentical",
                       "retried", "verified"))
            check(row["calls"] == 5 and row["engine"] == ("webgpu+wasm" if d["gpu"] else "wasm") and
                  row["retried"] is False and row["repeatIdentical"] is True and digest(row["digest"]),
                  "Different execution path or nonrepeatable outputs")
            check(row["counts"] == frames[c]["proposals"][m] and
                  (report.natural(row["verified"]) and 0 < row["verified"] <= 1500 if m == "scale"
                   else row["verified"] is None), "Detector inputs or scored candidates changed")
            keys(row["comparison"], data.MERGES)
            for method, evidence in row["comparison"].items():
                captures(evidence, frames[c], method, m)
            calls += 2*row["calls"]
    return calls


def verify(doc):
    keys(doc, ("schema", "node", "source", "tensors", "rankings", "browsers", "code"))
    check(doc["schema"] == 1 and doc["source"] == PICTURES and
          doc["code"] == signature() and re.fullmatch(r"v\d+\.\d+\.\d+", doc["node"]), "Source drift")
    examples = report.read(demo.TABLE)
    demo.verify(examples)
    check(data.digest(data.encode(examples)) == PICTURES, "Different cases")
    keys(doc["tensors"], data.CAMERAS)
    for hashes in doc["tensors"].values():
        check(len(hashes) == 5 and all(map(digest, hashes)), "Unexpected tensor digests")
    keys(doc["rankings"], data.MODELS)
    outputs = 0
    for model, records in doc["rankings"].items():
        keys(records, data.CAMERAS)
        for camera, row in records.items():
            outputs += ranking(row, model, camera)
    keys(doc["browsers"], BROWSERS)
    calls = sum(browser(row, k, doc["tensors"], examples["frames"])
                for k, row in doc["browsers"].items())
    return outputs, calls


def describe(doc):
    boxes, calls = verify(doc)
    print(boxes, "ranked boxes from 1,800 detector frames and", calls, "end-to-end browser calls")
    for name in BROWSERS:
        row = doc["browsers"][name]
        cells = [r for block in row["models"].values() for v in block.values()
                 for r in v["comparison"].values()]
        print(name, row["version"], "maximum same-rank corner and score differences",
              max(r["maxPixel"] for r in cells), max(r["maxScore"] for r in cells))


if __name__ == "__main__":
    p = argparse.ArgumentParser(description=__doc__)
    p.add_argument("--from-dir", type=Path)
    folder = p.parse_args().from_dir
    if folder:
        describe(build(folder.resolve(strict=True)))
    else:
        describe(report.read(OUT))
