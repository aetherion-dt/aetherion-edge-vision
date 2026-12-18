"""Recompute the exploratory indoor time-window controls from the public traces.

No model weights, raw video or network are required. The original scoring code
stays pinned. A change to that protocol is not an implicit change to this test.
"""
from __future__ import annotations

from argparse import ArgumentParser
from collections import Counter
from fractions import Fraction
from hashlib import sha256
from itertools import combinations, product
import json
from pathlib import Path

if __package__:
    from . import indoor_score as base
else:
    import indoor_score as base


ROOT = base.ROOT
PLAN = ROOT / "research/indoor-window-plan.json"
PIN = "a349820413d704f3694ea551a617b342ebb853ad1fe38068dbbe473242407867"
REVISION = "f0444e402d5085d548532d6509e41090c5e63622"
OUTPUT = ROOT / "outputs/indoor-windows.json"
MODES = ("C", "S", "C+S", "duration")
DAYS = (4, 10)
check = base.check


def load():
    payload = PLAN.read_bytes()
    check(sha256(payload).hexdigest() == PIN, "Window design has changed")
    plan = json.loads(payload)
    for name, digest in plan["pins"].items():
        check(sha256((ROOT / name).read_bytes()).hexdigest() == digest, f"Changed input: {name}")
    frozen = json.loads((ROOT / "research/indoor-plan.json").read_bytes())
    data = json.loads(base.TRACES[0].read_bytes())
    source = json.loads(base.OUTPUT.read_bytes())
    check(source["identical"] and len(source["passes"]) == 1, "Different paired passes")
    report = source["passes"][0]
    check(base.summarize(data) == report, "Original experiment did not reproduce")
    cfg = plan["data"]
    check(cfg["visual"] == ["viewer.flame", "viewer.smoke"] and cfg["physical"] == data["signals"],
          "Different channels")
    check(list(MODES) == frozen["fit"]["models"] == plan["analysis"]["modes"]
          and list(DAYS) == frozen["cohort"]["mixed"] == cfg["mixed"]
          and cfg["calendar"] == frozen["cohort"]["calendar"], "Scoring design mismatch")
    return plan, frozen, report, data


def support(record):
    """This dataset has only one gap, a terminal run. Do not pack missing time."""
    lo = [(x is not None, y is not None)
          for x, y in zip(record["camera"], record["sensor"], strict=True)]
    gap = 19 if record["id"] == "R22" else 0
    n = len(lo) - gap
    check(n >= 35 and lo == [(True, True)] * n + [(True, False)] * gap,
          "Unexpected coverage or a non-terminal gap")
    return n


def interval(anchor, width, paired, planned):
    check(35 <= paired <= planned, "Invalid paired length")
    if anchor == "whole":
        check(width is None, "Full timeline has no fixed width")
        return 0, planned
    check(width in (12, 24, 35), "Unknown width")
    offsets = {"first": 0, "middle": (paired - width) // 2, "last": paired - width}
    check(anchor in offsets, "Unknown anchor")
    return offsets[anchor], offsets[anchor] + width


def transform(x, version):
    check(type(x) is int and 0 <= x <= 10_000, "Invalid camera score")
    if version == "exact":
        return x
    if version == "cut":
        return 0 if x < 2500 else x
    check(version == "hundredth", "Unknown representation")
    return ((x + 50) // 100) * 100


def prepare(observations, bounds, version):
    rows = []
    for (camera, sensors, paired), (a, b) in zip(observations, bounds, strict=True):
        check(0 <= a < b <= len(camera) == len(sensors), "Out of bounds")
        visual = [[transform(v, version) for v in pair] for pair in camera[a:b]]
        n, x = base.features(visual, sensors[a:b])
        check(x is not None and n == min(b, paired) - a and x["duration"] == [b - a],
              "Lost paired observations")
        rows.append(x)
    return rows


def day_pairs(rows, day, omit):
    indices = [i for i, r in enumerate(rows) if r["day"] == day
               and (not omit or r["condition"] != "blank")]
    return [(i, j) for i in indices for j in indices if rows[i]["material"] and not rows[j]["material"]]


def orders(values, pairs):
    return tuple(int(values[i] > values[j]) - int(values[i] < values[j]) for i, j in pairs)


def summary(outcomes):
    """Compact day counts: higher, tied and lower respectively."""
    return [outcomes.count(x) for x in (1, 0, -1)]


def units(points):
    check(len(points) == 2 and 0 <= points[0] <= 8 and 0 <= points[1] <= 60,
          "Wrong number of matched pairs")
    return 15 * points[0] + 2 * points[1]


def leaderboard(values, rows, prior):
    result = {}
    for name, omit in [("all", False), ("omitBlank", True)]:
        games = [day_pairs(rows, day, omit) for day in DAYS]
        check([len(g) for g in games] == [4, 24 if omit else 30], "Changed date counts")
        outcome = [orders(values, g) for g in games]
        before = [orders(prior, g) for g in games]
        counts = [summary(o) for o in outcome]
        twice = [2*w + t for w, t, _ in counts]
        changed = [sum(x != y for x, y in zip(a, b, strict=True))
                   for a, b in zip(outcome, before, strict=True)]
        result[name] = dict(days=counts, changed=changed)
        if not omit:
            result["units"] = units(twice)
    return result


def fit_case(x, report, frozen):
    rows = report["sessions"]
    folds, predicted = base.predict(x, rows, frozen)
    for src, fit in zip(report["folds"], folds, strict=True):
        check(all(src[k] == fit[k] for k in ("day", "train", "test")), "Changed held-out dates")
    combined = [dict(r, scores=s) for r, s in zip(rows, predicted, strict=True)]
    out = dict(scores={}, ranks={}, marked={})
    for mode in MODES:
        vals = [int(s[mode]) for s in predicted]
        before = [r["scores"][mode] for r in rows]
        out["scores"][mode] = vals
        out["ranks"][mode] = leaderboard(vals, rows, before)
        decisions = base.confusion(combined, mode)
        out["marked"][mode] = [decisions[k]["marked"] for k in ("material", "control")]
        check(all(decisions[k]["held"] == 0 for k in decisions), "Unexpected abstention")
    delta = out["ranks"]["C+S"]["units"] - out["ranks"]["C"]["units"]
    estimate = base.difference(combined, frozen, False)
    check(Fraction(delta, 240) == Fraction(*estimate["exact"]), "Combined rank mismatch")
    out["delta"] = delta
    return out


def check_original(report, result):
    for name in MODES:
        check(result["scores"][name] == [r["scores"][name] for r in report["sessions"]],
              "Different complete-session scores")
        for ref, key in [("sameDay", "all"), ("noBlank", "omitBlank")]:
            days = [r["rows"][name] for r in report[ref]["dates"]]
            check(result["ranks"][name][key]["days"]
                  == [[d[k] for k in ("wins", "ties", "losses")] for d in days],
                  "Different complete-session pair counts")
        origin = report["decisions"][name]
        check(result["marked"][name] == [origin[k]["marked"] for k in ("material", "control")],
              "Different complete-session marks")

def assignments(rows, day):
    pool = tuple(i for i, row in enumerate(rows) if row["day"] == day)
    count = sum(rows[i]["material"] for i in pool)
    return pool, list(combinations(pool, count))


def arrangements(features, rows, observed, frozen):
    """Cache only identical training folds: day 4 uses labels from day 10 and vice versa."""
    pools, candidates = zip(*(assignments(rows, day) for day in DAYS), strict=True)
    check(list(map(len, candidates)) == [5, 462], "Different label multiplicities")
    training = [[i for i, row in enumerate(rows) if row["day"] != d] for d in DAYS]
    source = tuple(r["material"] for r in rows)
    matrices = {k: [v[k] for v in features] for k in MODES}
    # Positive indices on the held-out day never enter a training-cache key.
    cache = [{}, {}]
    hist = {mode: Counter() for mode in MODES + ("delta",)}
    hits = 0
    for picks in product(*candidates):
        material = list(source)
        for indices, pos in zip(pools, picks, strict=True):
            for i in indices:
                material[i] = i in pos
        original = tuple(material) == source
        hits += int(original)
        points = {k: [] for k in MODES}
        for j, indices in enumerate(pools):
            other = picks[1-j]
            if other not in cache[j]:
                cache[j][other] = {k: base.fit(x, material, training[j], list(indices), frozen["fit"])[0]
                                   for k, x in matrices.items()}
            group = cache[j][other]
            for mode, values in group.items():
                if original:
                    check(values == [observed["scores"][mode][i] for i in indices],
                          "Observed assignment did not reproduce")
                y = [material[i] for i in indices]
                points[mode].append(sum(2 * int(a > b) + int(a == b)
                                        for a, pos in zip(values, y, strict=True) if pos
                                        for b, neg in zip(values, y, strict=True) if not neg))
        total = {k: units(v) for k, v in points.items()}
        total["delta"] = total["C+S"] - total["C"]
        for k, value in total.items():
            hist[k][value] += 1
    check(hits == 1 and [len(c) for c in cache] == [462, 5], "Fold enumeration error")
    result = {}
    for key, counts in hist.items():
        seen = observed["delta"] if key == "delta" else observed["ranks"][key]["units"]
        check(sum(counts.values()) == 2310 and counts[seen] > 0, "Missing label arrangement")
        result[key] = dict(observed=seen, equal=counts[seen],
                           atLeast=sum(n for v, n in counts.items() if v >= seen),
                           histogram=sorted([v, n] for v, n in counts.items()))
    return result


def evaluate():
    plan, frozen, report, data = load()
    rows = report["sessions"]
    source = [(base.pairs(r, data["fields"], ["viewer", "viewer"]), r["sensor"], support(r))
              for r in data["records"]]
    check(sum(n for _, _, n in source) == plan["data"]["paired"], "Coverage mismatch")
    spec = plan["windows"]
    design = [("whole", None)] + list(product(spec["anchors"], spec["widths"]))
    controls = plan["labelDiagnostic"]
    cases, labels, spans = {}, {}, {}
    for anchor, width in design:
        key = anchor if width is None else anchor + str(width)
        bounds = [interval(anchor, width, n, len(camera)) for camera, _, n in source]
        spans[key] = [list(pair) for pair in bounds]
        for version in plan["camera"]["versions"]:
            x = prepare(source, bounds, version)
            result = fit_case(x, report, frozen)
            if key == "whole" and version == "exact":
                check_original(report, result)
            if key in controls["windows"] and version == controls["camera"]:
                labels[key] = arrangements(x, rows, result, frozen)
            if version != "exact":
                for mode in ("S", "duration"):
                    check(result["scores"][mode] == cases[key + ".exact"]["scores"][mode],
                          "Visual transform affected another channel")
            if width is not None:
                check(set(result["scores"]["duration"]) == {0}, "Duration carried information")
                check(result["ranks"]["duration"]["all"]["days"] == [[0, 4, 0], [0, 30, 0]],
                      "Expected duration ties")
            cases[key + "." + version] = result
    check(len(cases) == plan["analysis"]["conditions"], "Incomplete study")
    check(labels["first35"]["duration"]["histogram"] == [[120, 2310]],
          "Unexpected duration-only reference")
    return dict(schema=1, plan=PIN, revision=REVISION, inputs=plan["pins"],
                ids=[r["id"] for r in rows], bounds=spans, conditions=cases, diagnostic=labels)


def main():
    p = ArgumentParser(description=__doc__)
    p.add_argument("--write", type=Path, help="Save a new file, never replace an existing result")
    args = p.parse_args()
    report = evaluate()
    raw = base.clock.encode(report)
    if args.write:
        with args.write.open("xb") as target:
            target.write(raw)
    else:
        check(raw == OUTPUT.read_bytes(), "Different from released results")
    print("sha256", sha256(raw).hexdigest(), "conditions", len(report["conditions"]))
    for key in ("whole", "first35"):
        item = report["conditions"][key + ".exact"]
        print(key, "C+S minus C", Fraction(item["delta"], 240),
              "label arrangements at least as high", report["diagnostic"][key]["delta"]["atLeast"])


if __name__ == "__main__":
    main()
