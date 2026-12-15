"""Replay the published source-recording comparison and vary only alert end times.

Read the verified, local caches. No track or per-clip result is serialized.
Run at the repository root with the dependencies of alert_study.py.
"""
import argparse
from collections import Counter
import json
from pathlib import Path

if __package__:
    from . import alert_study as study
else:
    import alert_study as study

score = study.scoring
require = study.REQUIRE
ROOT = study.ROOT
FILE = ROOT / "research/paired-alert-plan.json"
PLAN = json.loads(FILE.read_bytes())
METHODS = ("instant", "trend")
PAIR = ("both", "instantOnly", "trendOnly", "neither")
MISSES = ("noAlert", "short", "other")
FIRST = ("before", "withinSecond", "later", "after", "absent")
SILENT = ("daily", "margin", "missing", "unsampled")


def verify():
    for path, expected in PLAN["files"].items():
        require(study.source.digest(ROOT / path) == expected, f"Changed input at {path}")
    study.integrity()
    base = json.loads((ROOT / "outputs/alert-study.json").read_bytes())
    require(base["settings"] == study.actions.PLAN["conditions"] and
            PLAN["settings"] == [v["name"] for v in base["settings"]] and
            PLAN["thresholds"] == base["thresholds"] and
            PLAN["methods"] == list(METHODS) and PLAN["onsetMS"] == 1000 and
            study.PLAN["mergeMS"] == 300, "Changed analysis plan")
    return base


def publish_counts(c, keys):
    require(set(c) <= set(keys), "Unexpected category")
    return {name: c[name] for name in keys}


def pair(i, t):
    return ("both" if t else "instantOnly") if i else ("trendOnly" if t else "neither")


def first_start(ref, spans):
    if not spans:
        return "absent"
    t = spans[0][0]
    if t < ref[0]:
        return "before"
    if t >= ref[1]:
        return "after"
    return "withinSecond" if t - ref[0] < PLAN["onsetMS"] else "later"


def miss_type(ref, spans, threshold):
    if not spans:
        return "noAlert"
    # Even perfect containment cannot clear the threshold for these spans.
    n = round(threshold * 10)
    return "short" if all(10*(b-a) < n*(ref[1]-ref[0]) for a, b in spans) else "other"


def no_alert(ref, ticks, states):
    seen = {s for t, s in zip(ticks, states, strict=True) if ref[0] <= t < ref[1]}
    require(seen.issubset({"daily", "margin", "missing"}), "Unexpected no-alert state")
    return next((k for k in SILENT if k in seen), "unsampled")


def extend(spans, held, end, ms, stop_on_hold):
    """Operate on already merged spans. Never reapply the 300 ms merge."""
    out = []
    for a, b in spans:
        stop = min(end, b + ms)
        if stop_on_hold:
            stop = next((start for start, _ in held if b <= start < stop), stop)
        if out and a <= out[-1][1]:
            out[-1] = (out[-1][0], max(stop, out[-1][1]))
        else:
            out.append((a, stop))
    return out


def overlap(spans, holds):
    return sum(max(0, min(b, d)-max(a, c)) for a, b in spans for c, d in holds)


def duration(spans):
    return sum(b-a for a, b in spans)


def tail_rows(records, batch, method, step):
    """Materialize one timing variant per in-memory clip. No identifiers."""
    rows, first, silent = [], Counter(), Counter()
    for (clip, ref), (ticks, _, values) in zip(records, batch, strict=True):
        end = 200*len(clip.samples)
        states = values[method]
        original = score.merge(ticks, states, step, end)
        held = [(t, min(end, t+step)) for t, s in zip(ticks, states, strict=True)
                if s in score.REASONS]
        if ref is not None:
            first[first_start(ref, original)] += 1
            if not original:
                silent[no_alert(ref, ticks, states)] += 1
        variations = {}
        for opt in PLAN["tails"]:
            spans = extend(original, held, end, opt["ms"], opt["stopOnHold"])
            require(spans[:1] == original[:1] or (spans and original and
                    spans[0][0] == original[0][0]), "First signal changed")
            require(all(0 <= a < b <= end for a, b in spans) and
                    all(u[1] < v[0] for u, v in zip(spans, spans[1:])) and
                    all(any(u <= a and b <= v for u, v in spans) for a, b in original),
                    "Interval coverage changed unexpectedly")
            added = overlap(spans, held) - overlap(original, held)
            require(0 <= added <= duration(spans) - duration(original) and
                    (not opt["stopOnHold"] or not added), "Hold overlap violation")
            variations[opt["id"]] = (spans, added)
        require(variations["base"] == (original, 0), "Invalid unextended case")
        rows.append((ref, variations))
    require(sum(first.values()) == 61 and sum(silent.values()) == first["absent"],
            "Unbalanced timing groups")
    return rows, dict(first=publish_counts(first, FIRST), noAlert=publish_counts(silent, SILENT))


def matched(ref, spans, threshold):
    result = score.best_match(ref, spans, threshold)
    return result is not None, result


def timing_variant(rows, threshold, key):
    counts = Counter()
    delays = []
    for ref, variations in rows:
        spans, added = variations[key]
        counts["predictions"] += len(spans)
        counts["extraHeldMS"] += added
        counts["alarmMS"] += duration(spans)
        if ref is None:
            counts["dailyAlarms"] += len(spans)
            counts["dailyWithAlarm"] += bool(spans)
            counts["dailyMS"] += duration(spans)
            continue
        was, _ = matched(ref, variations["base"][0], threshold)
        hit, onset = matched(ref, spans, threshold)
        counts["gained"] += hit and not was
        counts["lost"] += was and not hit
        if hit:
            delays.append(onset - ref[0])
    tp = len(delays)
    fp = counts["predictions"] - tp
    require(tp <= 61 and fp >= counts["dailyAlarms"], "Impossible interval totals")
    summary = publish_counts(counts, ("predictions", "dailyAlarms", "dailyWithAlarm", "dailyMS",
                                       "alarmMS", "extraHeldMS", "gained", "lost"))
    summary.update(tp=tp, fp=fp, fn=61-tp, recall=score.rate(tp, 61),
                   precision=score.rate(tp, tp+fp), p50MS=score.percentile(delays, .5),
                   p90MS=score.percentile(delays, .9))
    return summary


def compare(rows, threshold):
    positive, daily, more = Counter(), Counter(), Counter()
    all_misses = {key: Counter() for key in METHODS}
    common = {key: Counter() for key in METHODS}
    delta = []
    for (ref, a), (ref2, b) in zip(*[rows[k] for k in METHODS], strict=True):
        require(ref == ref2, "Different references")
        i, t = a["base"][0], b["base"][0]
        if ref is None:
            daily[pair(i, t)] += 1
            more["equal" if len(i) == len(t) else "instant" if len(i) > len(t) else "trend"] += 1
            continue
        ih, it = matched(ref, i, threshold)
        th, tt = matched(ref, t, threshold)
        positive[pair(ih, th)] += 1
        if ih and th:
            delta.append(tt-it)
        for name, hit, spans in zip(METHODS, (ih, th), (i, t), strict=True):
            if not hit:
                kind = miss_type(ref, spans, threshold)
                all_misses[name][kind] += 1
                if not ih and not th:
                    common[name][kind] += 1
    require(sum(positive.values()) == 61 and sum(daily.values()) == sum(more.values()) == 65
            and len(delta) == positive["both"], "Unbalanced pairs")
    return dict(falls=publish_counts(positive, PAIR), daily=publish_counts(daily, PAIR),
                moreDailyAlerts=publish_counts(more, ("instant", "trend", "equal")),
                pairedDelay=dict(instantEarlier=sum(d > 0 for d in delta),
                                 trendEarlier=sum(d < 0 for d in delta),
                                 equal=delta.count(0), medianMS=score.percentile(delta, .5)),
                misses={k: publish_counts(all_misses[k], MISSES) for k in METHODS},
                commonMisses={k: publish_counts(common[k], MISSES) for k in METHODS})


def condition(records, batch, step, baseline):
    rows, timing, scores = {}, {}, {}
    for method in METHODS:
        rows[method], timing[method] = tail_rows(records, batch, method, step)
    for threshold in PLAN["thresholds"]:
        k = str(threshold)
        pairings = compare(rows, threshold)
        controls = {}
        for method in METHODS:
            counts = score.aggregate([
                score.one(ref, 200*len(c.samples), ticks, labels[method], step, threshold)
                for (c, ref), (ticks, _, labels) in zip(records, batch, strict=True)
            ])
            require(counts == baseline[k][method], "Published baseline does not reproduce")
            cases = {t["id"]: timing_variant(rows[method], threshold, t["id"]) for t in PLAN["tails"]}
            prior = cases["base"]
            require(all(prior[col] == counts[col] for col in
                        ("tp", "fp", "fn", "predictions", "dailyAlarms", "dailyWithAlarm",
                         "recall", "precision")) and
                    prior["p50MS"] == counts["delayMS"]["median"] and
                    prior["p90MS"] == counts["delayMS"]["p90"], "Reference drift")
            require(sum(pairings["misses"][method].values()) == counts["fn"] and
                    sum(pairings["commonMisses"][method].values()) == pairings["falls"]["neither"]
                    and counts["noAlarm"] == timing[method]["first"]["absent"], "Miss mismatch")
            for row in cases.values():
                require(row["dailyWithAlarm"] == counts["dailyWithAlarm"] and
                        row["tp"] == prior["tp"] + row["gained"] - row["lost"] and
                        row["dailyMS"] >= prior["dailyMS"] and row["alarmMS"] >= prior["alarmMS"]
                        and row["predictions"] <= prior["predictions"], "Invalid extension")
            controls[method] = cases
        scores[k] = dict(**pairings, controls=controls)
    return dict(timing=timing, thresholds=scores)


def run():
    baseline = verify()
    clips, audit = study.source.load()
    records, counts = study.labels.records(clips["gmd"])
    require(counts == baseline["sources"] and audit == baseline["inputs"], "Different inputs")
    heads = study.training(clips["cauca"])
    output = {}
    for setting in baseline["settings"]:
        name = setting["name"]
        batch = [study.sequence(c.samples, setting, heads) for c, _ in records]
        output[name] = condition(records, batch, 200*setting["stride"], baseline["results"][name])
    return dict(schema=1, priorExposure=True, unit="clip pairs and alert intervals",
                nominalMS=200, plan=study.source.digest(FILE), script=study.source.digest(Path(__file__)),
                baseline=PLAN["files"]["outputs/alert-study.json"], sources=counts, results=output)


if __name__ == "__main__":
    parser = argparse.ArgumentParser(description=__doc__)
    parser.add_argument("destination", type=Path, help="New file below work/")
    args = parser.parse_args()
    target = args.destination.absolute()
    require(target.resolve() == target and target.is_relative_to(ROOT / "work")
            and not target.exists(), "Use a new file under work/")
    result = run()
    target.parent.mkdir(parents=True, exist_ok=True)
    with target.open("x", encoding="utf-8") as f:
        f.write(json.dumps(result, separators=(",", ":"), allow_nan=False) + "\n")
    primary = result["results"]["full"]["thresholds"]["0.3"]
    for key in ("falls", "daily", "pairedDelay", "commonMisses"):
        print(key, primary[key])
    for name in METHODS:
        print(name, result["results"]["full"]["timing"][name])
        for control, row in primary["controls"][name].items():
            print(control, {k: row[k] for k in ("tp", "fp", "gained", "lost", "dailyAlarms",
                                                  "dailyMS", "extraHeldMS")})
