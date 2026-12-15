"""Compare detector outputs on the same video instants, without treating any output as ground truth."""

import argparse
from collections import Counter
from hashlib import sha256
import json
from math import isfinite
from pathlib import Path
import re

ROOT = Path(__file__).resolve().parents[1]
PLAN = json.loads((ROOT/"research/video-input-plan.json").read_bytes())
LEDGER = json.loads((ROOT/"media/provenance.json").read_bytes())
LABELS = {"Person": {"PERSON"}, "Car": {"CAR", "MOTO", "BUS", "TRUCK"}}
CATEGORIES = ("empty", "matched", "shifted", "countChanged")
FULL = (0, 0, 1, 1)
CENTER = (.25, .25, .75, .75)


def check(ok, reason):
    if not ok:
        raise ValueError(reason)


def sha(path):
    return sha256(path.read_bytes()).hexdigest()


def valid_hash(value):
    return isinstance(value, str) and bool(re.fullmatch("[0-9a-f]{64}", value))


def area(box):
    return max(0, box[3]-box[1]) * max(0, box[4]-box[2])


def iou(left, right):
    w = max(0, min(left[3], right[3]) - max(left[1], right[1]))
    h = max(0, min(left[4], right[4]) - max(left[2], right[2]))
    union = area(left) + area(right) - w*h
    return w*h/union if union else 0


def retain(boxes, cutoff, region=FULL):
    x1, y1, x2, y2 = region
    result = {}
    for i, box in enumerate(boxes):
        label, l, t, r, b, p = box
        if p < cutoff:
            continue
        if x1 <= (l+r)/2 <= x2 and y1 <= (t+b)/2 <= y2:
            result[i] = [label, max(l, x1), max(t, y1), min(r, x2), min(b, y2), p]
    return result


def compare(left, right, cutoff, crop=False):
    roi = CENTER if crop else FULL
    a, b = retain(left, cutoff, roi), retain(right, cutoff, roi)
    edges = sorted((-iou(l, r), i, j) for i, l in a.items() for j, r in b.items() if l[0] == r[0])
    pairs, used_l, used_r = [], set(), set()
    for negative, i, j in edges:
        if negative > -.5:
            break
        if i in used_l or j in used_r:
            continue
        used_l.add(i)
        used_r.add(j)
        pairs.append([i, j, round(-negative, 6)])
    outcome = ("countChanged" if len(a) != len(b) else "empty" if not a else
               "matched" if len(a) == len(pairs) else "shifted")
    return dict(left=len(a), right=len(b), pairs=pairs, leftOnly=sorted(set(a)-used_l),
                rightOnly=sorted(set(b)-used_r), outcome=outcome)


def validate_stats(item, area_expected):
    n, changed, total = item["pixels"], item["changed"], item["l1"]
    check(all(isinstance(i, int) for i in (n, changed, total)), "Fractional pixel count")
    check(n == area_expected and 0 <= changed <= n, "Pixel count does not fit aperture")
    check(changed <= total <= 3*255*changed, "Channel difference impossible")


def check_observation(row, scene, audit, tick):
    check(row["tick"] == tick and row["smoothing"] == "low", "Browser geometry changed")
    w, h = audit["source"]["width"], audit["source"]["height"]
    factor = min(960/w, 540/h)
    expected = [(960-w*factor)/2, (540-h*factor)/2, w*factor, h*factor]
    check(row["sourceArea"] == expected, "Continuous source area differs")
    rect = row["encodedArea"]
    check(rect == ([328, 0, 304, 540] if w < h else [0, 0, 960, 540]), "Wrong padding")
    check(set(row["models"]) == {"scale", "rtv4"}, "Missing one detector")
    for key, model in row["models"].items():
        paths = model["paths"]
        check(set(paths) == set(PLAN["branches"]), "Missing input route")
        for name, branch in paths.items():
            check(valid_hash(branch["sha256"]), "Bad RGB digest")
            low, high = (.25, .75) if name == "crop" else (0, 1)
            for label, l, t, r, b, p in branch["boxes"]:
                check(label in LABELS[scene["task"]], "Wrong class")
                check(all(isfinite(v) for v in (l, t, r, b, p)), "Non-finite prediction")
                check(low <= l <= r <= high and low <= t <= b <= high and .35 <= p <= 1,
                      "Bad normalized coordinates or score")
        check(len(model["diffs"]) == len(PLAN["pairs"]), "Incomplete matrix")
        for diff, (a, b) in zip(model["diffs"], PLAN["pairs"]):
            if b == "crop":
                check(diff is None, "No pixel comparison for different fields of view")
                continue
            same = paths[a]["sha256"] == paths[b]["sha256"]
            check((diff["full"]["changed"] == 0) == same, "Invalid equality claim")
            if same and a != "direct":
                check(paths[a]["boxes"] == paths[b]["boxes"], "Results changed on identical input")
            x, y, width, height = diff["rect"]
            check(x >= 0 and y >= 0 and x+width <= 640 and y+height <= 640 and min(width, height)>0,
                  "Out-of-range mask")
            check(height == (360 if key == "scale" else 640), "Wrong detector height")
            check(width == (202 if w < h else 640), "Wrong detector width")
            validate_stats(diff["full"], 640*640)
            validate_stats(diff["viewportContent"], width*height)
            for field in ("changed", "l1"):
                check(diff["viewportContent"][field] <= diff["full"][field], "Non-nested pixel mask")
            if audit["exactReplica"] and (a, b) == ("replica", "shipped"):
                check(same, "Repeated YUV should yield identical RGB")


def summarize(data):
    check(data["schema"] == 1 and data["provider"] == "WASM" and data["controlsMatched"]
          and data["unexpectedRequests"] == 0, "Invalid control")
    expected = {"dispatch-worker.js", "onnx-common.js", "track.js", "scene-policy.js",
                "browser-models.json", "outputs/detector-trial.json", "research/ort-web.json",
                "media/provenance.json", "research/video-input-plan.json",
                "research/video-inputs.cjs", "research/video_input_frames.py"}
    check(set(data["files"]) == expected, "Unexpected file list")
    for filename in expected:
        check(sha(ROOT/filename) == data["files"][filename], f"{filename} changed")
    check(len(data["scenes"]) == len(PLAN["inputs"]), "Incomplete study")
    observations = []
    for run, item in zip(data["scenes"], PLAN["inputs"]):
        audit = run["audit"]
        clip = item["clip"]
        check(all(audit[k] == v for k, v in item.items()), "Changed input configuration")
        entry = LEDGER["clips"][clip]
        origin = LEDGER["origins"][entry["origin"][0]]
        check(audit["sourceSHA256"] == origin["verifiedSHA256"] and
              audit["shippedSHA256"] == sha(ROOT/"media"/(clip+".mp4")) == entry["sha256"],
              "Conflicting source hashes")
        check(audit["frames"] == entry["frames"] and audit["start"] == entry["start"], "Changed excerpt")
        check(audit["sourceBytes"] == origin["verifiedBytes"] and
              audit["partial"] == (origin["sourceBytes"] != origin["verifiedBytes"]),
              "Unverified source extent")
        yuv = audit["decodedYUV"]
        check(all(valid_hash(h) for h in yuv.values()) and
              audit["exactReplica"] == (yuv["replica"] == yuv["shipped"]), "Bad YUV comparison")
        check(len(audit["alignment"]) == len(run["rows"]) == len(PLAN["ticks"]), "Missing observation")
        for tick, align, row in zip(PLAN["ticks"], audit["alignment"], run["rows"]):
            values = align["yMAE"]
            check(align["tick"] == tick and len(values) == 5 and all(0 <= x <= 255 for x in values),
                  "Invalid alignment neighborhood")
            check(align["uniqueMinimum"] == (values[2] < min(values[:2]+values[3:])), "Wrong closest frame")
            check(not audit["exactReplica"] or align["sameFrameYUV"], "Frame cannot differ")
            check_observation(row, item, audit, tick)
            observations.append((clip, tick, row))
    totals = []
    for net in PLAN["detectors"]:
        for cutoff in net["cutoffs"]:
            for index, (a, b) in enumerate(PLAN["pairs"]):
                histogram = Counter()
                counts = Counter()
                pixels = Counter()
                rows = []
                for clip, tick, row in observations:
                    model = row["models"][net["key"]]
                    paths = model["paths"]
                    result = compare(paths[a]["boxes"], paths[b]["boxes"], cutoff, b == "crop")
                    histogram[result["outcome"]] += 1
                    counts.update(left=result["left"], right=result["right"], matched=len(result["pairs"]),
                                  leftOnly=len(result["leftOnly"]), rightOnly=len(result["rightOnly"]))
                    if model["diffs"][index]:
                        pixels.update(model["diffs"][index]["full"])
                    rows.append(dict(clip=clip, tick=tick, **result))
                totals.append(dict(model=net["key"], cutoff=cutoff, a=a, b=b, counts=dict(counts),
                                   outcomes={k: histogram[k] for k in CATEGORIES},
                                   meanAbsRGB=round(pixels["l1"]/(pixels["pixels"]*3), 5) if pixels else None,
                                   changedPixels=round(pixels["changed"]/pixels["pixels"], 6) if pixels else None,
                                   rows=rows))
    return dict(schema=1, planSHA256=sha(ROOT/"research/video-input-plan.json"), analysisSHA256=sha(Path(__file__)),
                observations=len(observations), comparisons=totals)


if __name__ == "__main__":
    cli = argparse.ArgumentParser(description=__doc__)
    cli.add_argument("measurements", type=Path)
    cli.add_argument("output", type=Path)
    args = cli.parse_args()
    result = summarize(json.loads(args.measurements.read_bytes()))
    result["inputSHA256"] = sha(args.measurements)
    args.output.write_text(json.dumps(result, separators=(",", ":"))+"\n", encoding="utf-8")
    print(result["observations"], "observations,", len(result["comparisons"]), "comparisons")
