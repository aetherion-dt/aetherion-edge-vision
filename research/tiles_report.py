"""Read the aggregate tile and short-window results. No network or weights for a check.

Use --write once to combine two complete private runs. Use --compare to test
a new local rerun against the published counts. Wall times depend on the host.
"""
import argparse
from collections import Counter
import json
import re

if __package__:
    from . import tiles_inputs as data, tiles_trial as trial, tiles_score as score
else:
    import tiles_inputs as data, tiles_trial as trial, tiles_score as score

check = data.check
REPORT = data.ROOT/"outputs"/"tiles.json"
PUBLISHED = "a0c811c9cc850d5cb7a828c4fd34d4cd7480fcd7c196f2522559e5dff77e6fbc"
FREQ = {"forwardFull": 900, "forwardTile": 3600, "preparePool": 300,
        "whole": 900, "nms": 900, "tiles": 300, "F2": 300, "F3": 300}


def unique(fields):
    check(len(fields) == len(dict(fields)), "Duplicate JSON key")
    return dict(fields)


def read(path):
    check(path.is_file() and path.resolve() == path and path.stat().st_size < 200000,
          "Check report size and path")
    raw = path.read_bytes()
    doc = json.loads(raw, object_pairs_hook=unique)
    check(data.encode(doc) == raw, "Noncanonical release")
    return doc


def summed(items):
    counts = Counter()
    for row in items:
        counts.update(row)
    return dict(counts)


def natural(n):
    return type(n) is int and n >= 0


def keys(obj, fields):
    check(type(obj) is dict and set(obj) == set(fields), "Different fields")


def cost(row):
    keys(row, ("sections", "totalDetectionNS", "associationNS"))
    keys(row["sections"], FREQ)
    for k, n in FREQ.items():
        c = row["sections"][k]
        keys(c, ("n", "medianNS", "p95NS", "sumNS"))
        check(all(natural(a) for a in c.values()) and c["n"] == n and
              0 < c["medianNS"] <= c["p95NS"] <= c["sumNS"], "Invalid host time")
    check(all(natural(row[k]) and row[k] > 0 for k in ("totalDetectionNS", "associationNS"))
          and row["totalDetectionNS"] >= sum(a["sumNS"] for a in row["sections"].values()),
          "Detector time accounting")


def coverage(block, ref, spec):
    keys(block, ("cells", "groups"))
    cells = block["cells"]
    groups = block["groups"]
    limits = spec["coverage"]["caps"]
    thresholds = [round(100*x) for x in spec["coverage"]["ious"]]
    keys(cells, (f"{cap}/{cut}" for cap in limits for cut in thresholds))
    keys(groups, score.PARTS)
    stats = {"ref", *data.MERGES, *(k+"Any" for k in data.MERGES),
             *(k+suffix for k in score.BASE for suffix in ("Gain", "Loss"))}
    extras = {k+"Out" for k in data.MERGES}
    for key, counts in list(cells.items())+list(groups.items()):
        keys(counts, stats | extras if key in cells else stats)
        check(all(natural(n) for n in counts.values()) and counts["ref"] <= ref, "Bad denominator")
        for k in data.MERGES:
            check(0 <= counts[k] <= counts[k+"Any"] <= counts["ref"], "Invalid match count")
            if k in score.BASE:
                old, new = counts[score.BASE[k]], counts[k]
                a, b = counts[k+"Gain"], counts[k+"Loss"]
                check(new-a == old-b and 0 <= a <= new and a+old <= counts["ref"] and
                      0 <= b <= old, "Gain and loss accounting")
            if key in cells:
                cap = int(key.split("/")[0])
                check(counts["ref"] == ref and counts[k] <= counts[k+"Out"] <= 300*cap,
                      "Different budget or labels")
    for k in data.MERGES:
        for limit in limits:
            rows = [cells[f"{limit}/{n}"] for n in thresholds]
            check(len({r[k+"Out"] for r in rows}) == 1, "IoU filter affected proposal budget")
            any_hits = [r[k+"Any"] for r in rows]
            check(any_hits == sorted(any_hits, reverse=True), "Stricter overlap increased coverage")
        for threshold in thresholds:
            for f in (k, k+"Out", k+"Any"):
                values = [cells[f"{c}/{threshold}"][f] for c in limits]
                check(values == sorted(values), "An earlier candidate changed")
    primary = {f: cells["12/50"][f] for f in stats}
    for partition in [score.HEIGHTS, ("inside", "edge"), tuple(f"b{i}" for i in range(10))]:
        check(summed(groups[f] for f in partition) == primary, "Counts in strata disagree")
    check(all(groups["key"][k] <= v for k, v in primary.items()), "Outside keyframe subset")


def motion(block, design):
    keys(block, ("outcomes", "counts", "pairs", "windows"))
    check(block["outcomes"] == list(score.OUTCOMES) and natural(block["windows"]) and
          natural(block["pairs"]) and 0 < block["windows"] <= min(298, block["pairs"]),
          "Different motion eligibility")
    keys(block["counts"], (f"{p}/{c}/{t}" for p in ("whole", "nms")
                          for c in design["conditions"] for t in design["methods"]))
    denom = {}
    misses = {}
    for key, row in block["counts"].items():
        pool = key.split("/")[0]
        keys(row, score.STRATA)
        for label, a in row.items():
            check(type(a) is list and len(a) == len(score.OUTCOMES) and all(natural(v) for v in a),
                  "Invalid outcomes")
            check(denom.setdefault(label, sum(a)) == sum(a) and
                  misses.setdefault((pool, label), a[0]) == a[0], "Different detector endpoints")
            check(all(x <= y for x, y in zip(a, row["all"])), "Bad subset")
        check(sum(row["all"]) == block["pairs"], "Short-window accounting")
    return block["windows"], denom


def body(rec, file, cam, model, spec):
    keys(rec, ("schema", "camera", "model", "code", "coverage", "evidence", "motion", "packages", "plan"))
    check(rec["schema"] == 1 and type(rec["schema"]) is int and rec["camera"] == cam and
          rec["model"] == model and rec["plan"] == data.PIN and rec["code"] == file["code"] and
          rec["packages"] == file["packages"], "Unexpected model, recording or software")
    ev = rec["evidence"]
    keys(ev, ("frames", "calls", "verified", "proposals", "pixels", "raw", "ranked"))
    check(all(natural(ev[k]) for k in ("frames", "calls", "proposals")) and
          ev["frames"] == 900 and ev["calls"] == 4500 and
          ev["proposals"] <= 4500*8400 and
          all(re.fullmatch("[0-9a-f]{64}", ev[k]) for k in ("pixels", "raw", "ranked")),
          "Missing proof")
    if model == "scale":
        check(natural(ev["verified"]) and 0 < ev["verified"] <= 4500*300, "No selected output checked")
    else:
        check(ev["verified"] is None, "Unexpected selected output")
    n = spec["data"]["streams"][cam]["rectangles1Hz"]
    coverage(rec["coverage"], n, spec)
    return ev["pixels"], motion(rec["motion"], spec["motion"])


def combine():
    doc = dict(schema=1, plan=data.PIN, code=trial.pins(), packages=trial.PACKAGES,
               machine=None, results={})
    for model in data.MODELS:
        doc["results"][model] = {}
        for cam in data.CAMERAS:
            records = [read(trial.dest(repeat, cam, model)) for repeat in ("first", "second")]
            rec = records[0]["body"]
            if doc["machine"] is None:
                doc["machine"] = records[0]["machine"]
            for x in records:
                keys(x, ("body", "machine", "cost"))
                check(x["machine"] == doc["machine"] and x["body"] == rec, "Changed host or output")
            body(rec, doc, cam, model, data.plan())
            doc["results"][model][cam] = dict(evidence=rec["evidence"], coverage=rec["coverage"],
                motion=rec["motion"], runs=[data.digest(data.encode(x["body"])) for x in records],
                costs=[x["cost"] for x in records])
    verify(doc)
    return doc


def verify(doc):
    spec = data.plan()
    keys(doc, ("schema", "plan", "code", "packages", "machine", "results"))
    check(doc["schema"] == 1 and type(doc["schema"]) is int and doc["plan"] == data.PIN
          and doc["code"] == trial.pins() and doc["packages"] == trial.PACKAGES
          and doc["machine"] == ["Darwin", "arm64", "3.12.11"], "Different release configuration")
    keys(doc["results"], data.MODELS)
    same = {}
    for model, results in doc["results"].items():
        keys(results, data.CAMERAS)
        for cam, item in results.items():
            keys(item, ("evidence", "coverage", "motion", "runs", "costs"))
            rec = {k: doc[k] for k in ("schema", "plan", "code", "packages")}
            rec.update(camera=cam, model=model, **{k: item[k] for k in ("evidence", "coverage", "motion")})
            val = body(rec, doc, cam, model, spec)
            check(same.setdefault(cam, val) == val, "Different pictures or motion subsets")
            check(item["runs"] == [data.digest(data.encode(rec))]*2 and
                  type(item["costs"]) is list and len(item["costs"]) == 2, "Repeated output changed")
            for timing in item["costs"]:
                cost(timing)


def ranges(doc, model):
    rows = [doc["results"][model][cam]["coverage"]["cells"]["12/50"] for cam in data.CAMERAS]
    totals = summed(rows)
    diff = totals["F2"]-totals["nms"]
    others = [diff-row["F2"]+row["nms"] for row in rows]
    return dict(ref=totals["ref"], difference=diff, gained=totals["F2Gain"], lost=totals["F2Loss"],
                dropOneCamera=[min(others), max(others)])


def main():
    p = argparse.ArgumentParser(description=__doc__)
    g = p.add_mutually_exclusive_group()
    g.add_argument("--write", action="store_true")
    g.add_argument("--compare", action="store_true")
    args = p.parse_args()
    if args.write:
        generated = combine()
        with REPORT.open("xb") as f:
            f.write(data.encode(generated))
        print("New report written with local timings", data.digest(data.encode(generated)))
        return
    current = read(REPORT)
    verify(current)
    check(data.digest(data.encode(current)) == PUBLISHED, "Check the committed report and host timings")
    if args.compare:
        checked = combine()
        for k in data.MODELS:
            for cam in data.CAMERAS:
                check(checked["results"][k][cam]["runs"] == current["results"][k][cam]["runs"],
                      "Different local replay")
    for name in data.MODELS:
        print(name, ranges(current, name))
    print("Verified six camera and model combinations, each repeated once", data.digest(data.encode(current)))


if __name__ == "__main__":
    main()
