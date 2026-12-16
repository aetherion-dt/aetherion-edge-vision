"""Rebuild the two-view comparison from aggregate counts with the standard library.

No images, coordinates, external services or machine-learning libraries are used.
Verifying arithmetic cannot establish that a recording or annotation was correct.
"""
import argparse
from fractions import Fraction
from itertools import combinations
import json
import re
from statistics import median
import sys

if __package__:
    from . import campus_trial as trial, verify_aerial as overhead
else:
    import campus_trial as trial
    import verify_aerial as overhead

keys, length, natural = overhead.keys, overhead.length, overhead.natural
source, local, frames, check, sha = trial.source, trial.local, trial.frames, trial.check, trial.sha
ROOT = local.ROOT
RUNS = ROOT/"research/two-view-runs.json"
REPORT = ROOT/"outputs/two-view-study.json"
PLAN = local.PLAN
PAIRS = tuple(combinations(range(4), 2))
SELECT_SHA = "8bad4b26e79779e555f43d9e75fc2f1ca7714d6b25f16542d630d0145c38bf10"
INPUT_SHA = "fed0bf652361f8631a3231b56866ab121775245d26ab0558c47d23cee4993838"


def hexadecimal(value):
    return isinstance(value, str) and re.fullmatch("[0-9a-f]{64}", value)


def check_manifest():
    check(sha((ROOT/"research/aerial-plan.json").read_bytes()) == overhead.PRESPEC,
          "Detector and matching specification changed")
    check(sha(trial.CHOICE.read_bytes()) == SELECT_SHA, "Window changed")
    check(sha(source.PINS.read_bytes()) == INPUT_SHA, "Source manifest changed")
    pins = source.pinned()
    keys(pins, "schema planSHA256 annotationsSHA256 directorySHA256 width height format selection videos")
    check((pins["schema"], pins["width"], pins["height"], pins["format"]) ==
          (1, 1920, 1080, "bgr24"), "Unexpected input geometry")
    selection = pins["selection"]
    check(selection == json.loads(trial.CHOICE.read_bytes()) and
          selection["cameras"] == [17, 24] and selection["start"] == 180 and
          selection["stop"] == 195 and selection["quality"] == [35, 14] and
          selection["considered"] == 316 and selection["counts"] == [638, 418],
          "Other selection")
    check(list(map(sum, selection["small"])) == [37, 45] and
          list(map(sum, selection["all"])) == [37, 46], "Different reference denominators")
    for cam in frames.VIEWS:
        v = pins["videos"][str(cam)]
        keys(v, "name sha256 bytes crc32 codec timeBase firstPTS frameCount frames")
        check(v["name"] == source.filename(cam) and hexadecimal(v["sha256"]) and
              (v["bytes"], v["crc32"]) == source.FILES[cam][2:] and
              type(v["firstPTS"]) is int and natural(v["frameCount"]), "Different video member")
        clock = Fraction(v["timeBase"])
        check(0 < clock < 1, "Invalid video time base")
        before = -1
        for j, row in enumerate(length(v["frames"], frames.LENGTH)):
            keys(row, "second index pts errorUS bgrSHA256")
            check(row["second"] == 180+j and natural(row["index"]) and
                  before < row["index"] < v["frameCount"] and type(row["pts"]) is int and
                  hexadecimal(row["bgrSHA256"]), "Unexpected sample or order")
            before = row["index"]
            dt = (row["pts"]-v["firstPTS"])*clock-row["second"]
            check(abs(dt) <= frames.MAX_ERROR and type(row["errorUS"]) is int and
                  row["errorUS"] == round(1_000_000*dt), "Wrong presentation time")
    return pins


def add_counts(entry, subset):
    if subset == "small":
        return entry["small"]
    check(subset == "all", "Unknown reference set")
    return [a+b for a, b in zip(entry["small"], entry["other"], strict=True)]


def hits(row, layout):
    return sum(n for mask, n in enumerate(row) if mask & (1 << layout))


def check_counts(cells, small, total):
    previous = None
    for cell in length(cells, len(trial.CUTS)):
        keys(cell, "small other unverified")
        for field, n in (("small", small), ("other", total-small)):
            values = length(cell[field], trial.BITS)
            check(all(natural(v) for v in values) and sum(values) == n,
                  "Reference histogram disagrees with source")
        extra = length(cell["unverified"], 4)
        check(all(natural(v) and v <= 100000 for v in extra), "Bad unpaired counts")
        current = [hits(cell[f], k) for f in ("small", "other") for k in range(4)]+extra
        if previous is not None:
            check(all(x >= y for x, y in zip(previous, current)), "More hits at a higher threshold")
        previous = current


def validate(raw, selection):
    keys(raw, "schema sourceSHA256 inputsSHA256 versions warmupCalls repeats layouts thresholds runs")
    check(raw["sourceSHA256"] == trial.signatures() and raw["inputsSHA256"] == INPUT_SHA,
          "Different code or inputs")
    check([raw["schema"], raw["warmupCalls"], raw["repeats"]] == [1, 2, 3] and
          all(type(raw[k]) is int for k in ("schema", "warmupCalls", "repeats")) and
          raw["layouts"] == trial.LAYOUTS and raw["thresholds"] == trial.CUTS, "Other trial design")
    version = raw["versions"].copy()
    check(re.fullmatch(r"[a-zA-Z0-9_.+-]{1,64}", version.pop("ffmpeg")), "Invalid FFmpeg version")
    overhead.runtime(version)
    for model, spec in zip(length(raw["runs"], 3), PLAN["models"]):
        keys(model, "model sha256 samples")
        check(model["model"] == spec["id"] and model["sha256"] == spec["sha256"], "Model changed")
        for j, row in enumerate(length(model["samples"], 30)):
            keys(row, "camera second durationUS counts")
            i, k = divmod(j, 2)
            check((row["camera"], row["second"]) == (frames.VIEWS[k], selection["start"]+i),
                  "Frame order changed")
            for trace in length(row["durationUS"], 4):
                check(all(natural(x) and 0 < x < 1_000_000_000 for x in length(trace, 3)),
                      "Missing or invalid timing")
            check_counts(row["counts"], selection["small"][k][i], selection["all"][k][i])


def pair(counts, subset, a, b):
    """Both/only/none for the subset. Unverified always uses all eligible boxes."""
    check((a, b) in PAIRS, "Choose two distinct layouts in display order")
    hist = add_counts(counts, subset)
    groups = [0]*4
    for mask, n in enumerate(hist):
        groups[((mask >> a) & 1) + 2*((mask >> b) & 1)] += n
    unpaired_a, unpaired_b = [counts["unverified"][x] for x in (a, b)]
    cand_a, cand_b = [counts["unverified"][x]+hits(add_counts(counts, "all"), x)
                      for x in (a, b)]
    return [*groups, unpaired_a, unpaired_b, cand_a, cand_b]


def aggregate(model, camera, idx, subset, a, b):
    samples = [s for s in model["samples"] if s["camera"] == camera]
    table = [pair(s["counts"][idx], subset, a, b) for s in samples]
    none, only_a, only_b, both, ua, ub, ca, cb = [sum(c) for c in zip(*table)]
    delta = [v[2]-v[1] for v in table]
    check(sum(delta) == only_b-only_a, "Unbalanced paired changes")
    total = none+only_a+only_b+both
    def speed(view):
        return median(v for s in samples for v in s["durationUS"][view])
    return dict(model=model["model"], camera=camera, threshold=trial.CUTS[idx], subset=subset,
                a=trial.LAYOUTS[a], b=trial.LAYOUTS[b], reference=total, both=both, onlyA=only_a,
                onlyB=only_b, neither=none, matchedA=both+only_a, matchedB=both+only_b,
                candidatesA=ca, candidatesB=cb, unverifiedA=ua, unverifiedB=ub,
                medianUSA=speed(a), medianUSB=speed(b), more=sum(x > 0 for x in delta),
                equal=sum(x == 0 for x in delta), fewer=sum(x < 0 for x in delta))


def derive(path=RUNS):
    pins = check_manifest()
    data = local.raw_file(path, 2_000_000)
    raw = json.loads(data)
    validate(raw, pins["selection"])
    rows = [aggregate(m, c, i, k, a, b) for m in raw["runs"] for c in frames.VIEWS
            for i in range(len(trial.CUTS)) for k in ("small", "all") for a, b in PAIRS]
    check(len(rows) == 288, "Incomplete comparison")
    source_us = {cam: [r["errorUS"] for r in video["frames"]] for cam, video in pins["videos"].items()}
    calls = [x["calls"] for x in PLAN["layouts"]]
    total = sum(calls) * 30 * len(raw["runs"]) * raw["repeats"]
    check(total == 3780, "Inference budget changed")
    return dict(schema=1, doi="10.5281/zenodo.3697806", version="2.0.0", license="CC BY 4.0",
                planSHA256=source.PLAN_SHA, inputsSHA256=INPUT_SHA, runsSHA256=sha(data),
                measuredCalls=total, warmupCalls=raw["warmupCalls"]*len(raw["runs"]),
                selection=pins["selection"], frameErrorUS=source_us, versions=raw["versions"],
                layouts=trial.LAYOUTS, calls=calls, thresholds=trial.CUTS, rows=rows,
                models=[dict(id=m["id"], name=m["name"]) for m in PLAN["models"]],
                frames=[dict(model=m["model"], samples=m["samples"]) for m in raw["runs"]])


def encoded(report):
    return (json.dumps(report, separators=(",", ":"), allow_nan=False)+"\n").encode()


def main():
    parser = argparse.ArgumentParser(description=__doc__)
    parser.add_argument("--run", metavar="NAME")
    name = parser.parse_args().run
    if name:
        folder = local.workspace(name)
        result = derive(folder/"runs.json")
        local.save(folder/"study.json", encoded(result))
    else:
        result = derive()
        check(REPORT.read_bytes() == encoded(result), "Published results differ")
    print("Two camera views, 15 shared timestamps, 288 aggregate pairs,",
          result["measuredCalls"], "measured model calls")
    for row in result["rows"]:
        if (row["a"], row["b"]) == ("full", "squares") and row["threshold"] == .35 and row["subset"] == "small":
            print(row["camera"], row["model"], row["matchedA"], row["matchedB"], "/", row["reference"])


if __name__ == "__main__":
    try:
        main()
    except (ValueError, OSError, KeyError, TypeError) as error:
        sys.exit(str(error))
