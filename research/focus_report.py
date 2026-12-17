"""Build the aggregate-only crop pilot from a completed local trace.

Without --write this emits JSON to stdout. Use --verify to compare a run
against the published counts without comparing times or machine details.
"""
import argparse
from collections import Counter
from hashlib import sha256
import json
from math import ceil
from pathlib import Path
from random import Random
from statistics import median

if __package__:
    from . import focus_trial as trial
else:
    import focus_trial as trial

core, check = trial.core, trial.check
DEST = trial.ROOT / "outputs/focus-study.json"
TARGETS = ("native", "stress", "site", "sensitivity")
ARM_KEYS = [(k, v) for k in trial.METHODS for v in core.VIEWS]


def fraction(a, b):
    return round(a / b, 6) if b else None


def timing(values):
    """Nearest rank for p95. The input is integer microseconds per frame."""
    check(values and all(type(x) is int and x >= 0 for x in values), "Invalid timing")
    return {"medianMS": round(median(values) / 1000, 3),
            "p95MS": sorted(values)[ceil(.95 * len(values))-1] / 1000}


def validate(row):
    slots = row["slots"]
    check(type(row["overflow"]) is int and row["overflow"] >= 0, "Invalid overflow")
    check(not row["overflow"] or len(slots) == core.LIMIT, "Incomplete slots")
    check(slots == core.retain(slots)[0], "Slots not ordered or below cutoff")
    arms = {(a["model"], a["view"]): a for a in row["arms"]}
    check(len(row["arms"]) == len(ARM_KEYS) and set(arms) == set(ARM_KEYS), "Missing arm")
    for (model, view), a in arms.items():
        expected = {"full": 1, "squares": 2}.get(view, len(slots))
        check(a["detectorCalls"] == expected and len(a["evidence"]) == len(slots),
              "Wrong call count or evidence length")
        for key in ("classifierCalls", "heads", "ambiguous", "outside"):
            check(type(a[key]) is int and a[key] >= 0, "Bad counter")
        check((a["heads"] == 0 or model == "rf") and a["classifierCalls"] == ceil(a["heads"]/8),
              "Unexpected classifier call count")
        for idx, pair in enumerate(a["evidence"]):
            check(len(pair) == 2, "Expected a pair of observations")
            for item in pair:
                if item is None:
                    continue
                score, box = item
                check((.30 if model == "rf" else core.CUT) <= score <= 1 and core.positive(box)
                      and core.locate(slots, box) == [idx], "Invalid equipment association")
    if row["kind"] == "site":
        check(all(type(small) is bool and core.positive(box) for small, box in row["refs"]["people"]),
              "Invalid site references")
    else:
        truth = row["refs"]["truth"]
        check(len(truth) == 2 and all(core.positive(b) for group in truth for b in group),
              "Invalid PPE references")
    return arms


def load(name):
    private = trial.site.local
    path = private.workspace(name)
    meta = json.loads(private.raw_file(path/"meta.json", 32_768))
    buf = private.raw_file(path/"private.jsonl", 16*2**20)
    check(sha256(buf).hexdigest() == meta["trace"], "Incomplete or altered trace")
    check(meta["plan"] == trial.HASH == trial.file_hash(trial.PLAN_FILE)
          and meta["source"] == trial.signatures(), "Plan or code changed")
    check(meta["threads"] == 1, "The timing plan calls for a single worker")
    rows = [json.loads(line) for line in buf.splitlines()]
    expected = [("site", n) for n in range(1, 10)] + [
        (kind, n) for n in range(1, 201) for kind in TARGETS[:2]]
    check([(x["kind"], x["n"]) for x in rows] == expected, "Missing or duplicated inputs")
    keep = set(json.loads(trial.PLAN_FILE.with_name("site-sensitivity-plan.json").read_bytes())["keep"])
    scenes = json.loads((trial.ROOT/"outputs/site-trial.json").read_bytes())["scenes"]
    for row in rows:
        row["byArm"] = validate(row)
        if row["kind"] == "site":
            check(row["refs"]["keep"] is (scenes[row["n"]-1]["scene"] in keep),
                  "Incorrect sensitivity group")
    for a, b in zip(rows[9::2], rows[10::2], strict=True):
        check(list(map(len, a["refs"]["truth"])) == list(map(len, b["refs"]["truth"])),
              "Lost references in stress view")
    safe = {k: meta[k] for k in ("cpu", "os", "threads", "versions", "source", "trace")}
    return safe, rows


def delta(current, baseline):
    """Compare the identities of matched reference boxes within each image."""
    pairs = [(len(h-b), len(b-h)) for h, b in zip(current, baseline, strict=True)]
    return dict(gained=sum(g for g, _ in pairs), lost=sum(l for _, l in pairs),
                imagesMore=sum(g > l for g, l in pairs), imagesFewer=sum(g < l for g, l in pairs),
                imagesTied=sum(g == l for g, l in pairs))


def count_target(c, cases, model, view):
    counts = Counter()
    hits = []
    for row in cases:
        truth = row["refs"]["truth"][c]
        arms = row["byArm"]
        values, found = core.labels(c, arms[model, view]["evidence"], truth)
        counts.update(values)
        hits.append(found)
    n, hit, extra = counts["targets"], counts["matched"], counts["extra"]
    result = dict(counts, precision=fraction(hit, hit+extra), recall=fraction(hit, n),
                  f1=fraction(2*hit, n+hit+extra))
    for ref in ("full", "wide"):
        if ref == view or (ref == "wide" and view != "focus"):
            continue
        base = [core.labels(c, x["byArm"][model, ref]["evidence"], x["refs"]["truth"][c])[1]
                for x in cases]
        d = delta(hits, base)
        check(hit-sum(map(len, base)) == d["gained"]-d["lost"], "Pairing error")
        result["vs"+ref.title()] = d
    return result


def summarize(cases):
    n = sum(len(x["slots"]) for x in cases)
    common = dict(images=len(cases), slots=n, noSlots=sum(not x["slots"] for x in cases),
                  overflow=sum(x["overflow"] for x in cases), personCalls=len(cases)*2,
                  personTime=timing([x["personUS"] for x in cases]))
    is_site = cases[0]["kind"] == "site"
    out = {k: {} for k in trial.METHODS}
    for key in ARM_KEYS:
        arms = [x["byArm"][key] for x in cases]
        states = Counter(core.state(p) for a in arms for p in a["evidence"])
        stats = {k: sum(a[k] for a in arms) for k in
                 ("detectorCalls", "classifierCalls", "heads", "ambiguous", "outside")}
        stats.update(time=timing([a["elapsedUS"] for a in arms]),
                     states={s: states[j] for j, s in enumerate(core.STATES)},
                     abstained=states[2]+states[3], abstention=fraction(states[2]+states[3], n))
        check(sum(states.values()) == n, "Slot count mismatch")
        if is_site:
            people = [core.compare_slots(x["slots"], a["evidence"], x["refs"]["people"])
                      for x, a in zip(cases, arms, strict=True)]
            for group in ("all", "small"):
                acc = Counter()
                for p in people:
                    acc.update(p[group])
                stats[group] = dict(acc, missed=acc["targets"]-acc["matched"],
                                    abstained=acc["conflict"]+acc["absent"])
            stats["unmatchedSlots"] = n - stats["all"]["matched"]
        else:
            for c, name in enumerate(core.CLASSES):
                stats[name] = count_target(c, cases, *key)
        out[key[0]][key[1]] = stats
    return dict(**common, models=out)


def diagnostics(cases):
    """Unplanned exploration. These bins describe boxes, not camera range."""
    bins = [dict(loPX=lo, hiPX=hi, targets=0, full=0, focus=0, gained=0, lost=0)
            for lo, hi in ((0, 16), (16, 32), (32, 64), (64, None))]
    differences = []
    for row in cases:
        truth = row["refs"]["truth"][1]
        full, focus = [core.labels(1, row["byArm"]["newppe", v]["evidence"], truth)[1]
                       for v in ("full", "focus")]
        differences.append(len(focus)-len(full))
        for j, (_, t, _, b) in enumerate(truth):
            group = next(x for x in bins if x["hiPX"] is None or b-t < x["hiPX"])
            group["targets"] += 1
            group["full"] += j in full
            group["focus"] += j in focus
            group["gained"] += j in focus-full
            group["lost"] += j in full-focus
    # Paired resampling by image preserves co-occurring detections. These
    # percentiles do not model dependence across source sites or workers.
    rng = Random(1729)
    sums = sorted(sum(rng.choices(differences, k=len(cases))) for _ in range(4000))
    return dict(referenceHeight=bins, pairedDelta=sum(differences),
                resampledImageTotals=[sums[99], sums[3899]])


def build(name):
    meta, rows = load(name)
    groups = {k: [x for x in rows if x["kind"] == k] for k in TARGETS[:3]}
    groups["sensitivity"] = [x for x in groups["site"] if x["refs"]["keep"]]
    check(len(groups["sensitivity"]) == 6, "Sensitivity set mismatch")
    return dict(schema=1, plan=trial.HASH, provenance=meta,
                reporter=trial.file_hash(Path(__file__)),
                results={k: summarize(v) for k, v in groups.items()},
                exploratory={"scope": "YOLO26s PPE / noHelmet / focus minus full / unplanned",
                             "bins": "Box height in pixels, lower bound inclusive",
                             "resampling": "Seed 1729, 4000 paired resamples of 200 images, "
                                           "nearest ranks 2.5% and 97.5%. No site inference.",
                             **{k: diagnostics(groups[k]) for k in TARGETS[:2]}})


def counts(obj):
    if isinstance(obj, dict):
        return {k: counts(v) for k, v in obj.items()
                if k not in ("time", "personTime", "provenance", "reporter")}
    return obj


def encode(report):
    return (json.dumps(report, indent=2, allow_nan=False, ensure_ascii=False)+"\n").encode()


def main():
    parser = argparse.ArgumentParser(description=__doc__)
    parser.add_argument("study", help="Name under work/ used with focus_trial.py --out")
    flags = parser.add_mutually_exclusive_group()
    flags.add_argument("--write", action="store_true", help="Create the first report (exclusive)")
    flags.add_argument("--verify", action="store_true", help="Compare all published counters")
    args = parser.parse_args()
    report = build(args.study)
    if args.write:
        with DEST.open("xb") as stream:
            stream.write(encode(report))
    elif args.verify:
        check(counts(report) == counts(json.loads(DEST.read_bytes())), "Counts differ")
        print("Verified all counts. Machine details and measured runtimes were not compared.")
    else:
        print(encode(report).decode(), end="")


if __name__ == "__main__":
    main()
