"""Paired observation-loss experiment. Run on the verified private pose caches.

Only aggregate counts leave this module. The six published teaching examples
are generated separately using loss_examples.py and do not enter the study.
"""
import argparse
from collections import Counter
import json
from pathlib import Path

import numpy as np

if __package__:
    from . import loss_protocol as plan, paired_alerts as pairing
else:
    import loss_protocol as plan, paired_alerts as pairing

check, ROOT = plan.check, plan.ROOT
study, score = pairing.study, pairing.score
act, feat = study.actions, study.features
FULL = act.PLAN["conditions"][0]


def clipped(values, keep):
    return [a if b else None for a, b in zip(values, keep, strict=True)]


def clip_models(clips):
    original = [feat.describe_clip([feat.posture(p, 0) for p in c.samples], FULL)[0] for c in clips]
    models = {}
    for train, test in study.source.folds(clips):
        fit = {}
        for name in plan.METHODS:
            fit[name], missing = act.fit(clips, original, train, name)
            check(missing == 0, "Changed training set")
        for index in test:
            check(index not in models, "Reused test clip")
            models[index] = fit
    check(set(models) == set(range(len(clips))), "Incomplete fold")
    return models


def classify(clips, models, rows, k, phase):
    guessed = {name: [] for name in plan.METHODS}
    margins = Counter()
    truth = np.array([c.label for c in clips])
    sampled = usable = under = restarts = 0
    for i, base in enumerate(rows):
        keep = plan.schedule(len(base), k, phase)
        x, _, count = feat.describe_clip(clipped(base, keep), FULL)
        sampled += sum(keep)
        usable += len(x)
        under += int(len(x) < 3)
        restarts += count
        for name in plan.METHODS:
            code, reason = act.decide(models[i][name].scores(x))
            guessed[name].append(code)
            margins[name] += int(reason == "margin")
    results = {}
    for name, values in guessed.items():
        results[name] = act.outcome(truth, np.array(values), act.LABELS, 4)
        results[name]["marginHolds"] = margins[name]
    change = act.paired(truth, *(np.array(guessed[m]) for m in plan.METHODS), len(act.LABELS))
    return dict(sampled=sampled, usable=usable, underMinimum=under, restarts=restarts,
                methods=results, paired=change)


def observe(samples, heads, bottom, k, phase):
    """Erase observations before causal history updates. Skip labels are separate."""
    keep = plan.schedule(len(samples), k, phase)
    setting = dict(FULL, bottom=bottom)
    ticks, poses, states = study.sequence(clipped(samples, keep), setting, heads)
    mask = [i for i, ok in enumerate(keep) if ok]
    selected = [ticks[i] for i in mask]
    usable = [ticks[i] for i in mask if poses[i] is not None]
    check(ticks == list(range(0, len(keep)*plan.STEP, plan.STEP)), "Time compressed")
    check(all(poses[i] is None for i, ok in enumerate(keep) if not ok), "Artificial pose")
    check(all((poses[i] is None) == (states[m][i] == "missing")
              for m in plan.METHODS for i in range(len(keep))), "Pose mismatch")
    return keep, selected, usable, {m: states[m] for m in plan.METHODS}


def case(end, ref, selected, usable, labels):
    grid = list(range(0, end, plan.STEP))
    check(len(grid) == len(labels), "Unexpected nominal duration")
    actual = [labels[t//plan.STEP] for t in selected]
    spans = score.merge(selected, actual, plan.STEP, end)
    check(spans == score.merge(grid, labels, plan.STEP, end), "Positive on an absent tick")
    response = [t for t, s in zip(selected, actual, strict=True) if s in ("fall", "daily")]
    first, early, bounds = None, False, []
    if ref is not None:
        first = pairing.first_start(ref, spans)
        early = any(ref[0] <= t < min(ref[1], ref[0]+1000) and label == "fall"
                    for t, label in zip(selected, actual, strict=True))
        bounds = plan.supports(ref, end, selected, usable, response)
    result = {}
    for q in plan.LIMITS:
        counts, delay = score.one(ref, end, grid, labels, plan.STEP, q/10)
        # The original scorer has a dense time grid. Remove skipped samples
        # from the hold denominator after confirming identical merged spans.
        counts["missing"] -= len(grid)-len(selected)
        counts["sampled"] = len(selected)
        check(counts["missing"] == len(selected)-len(usable), "Unknown pose gate")
        cause = None
        if ref is not None:
            counts["unsampled"] = int(not any(ref[0] <= t < ref[1] for t in selected))
            check(counts["noDecision"] == int(not any(ref[0] <= t < ref[1] for t in response)),
                  "Unknown hold denominator")
            cause = plan.failure(bounds, q, delay is not None)
        result[q] = (counts, delay, cause)
    return result, first, early


def paired(a, b):
    check(len(a) == len(b) == 61, "Expected 61 paired falls")
    moves = Counter()
    diffs = []
    for x, y in zip(a, b, strict=True):
        moves[pairing.pair(x is not None, y is not None)] += 1
        if x is not None and y is not None:
            diffs.append(y-x)
    return dict(both=moves["both"], gained=moves["trendOnly"], lost=moves["instantOnly"],
                neither=moves["neither"], earlier=sum(x < 0 for x in diffs),
                later=sum(x > 0 for x in diffs), medianMS=score.percentile(diffs, .5),
                p90MS=score.percentile(diffs, .9))


def summarize(cases, daily_ms):
    first = Counter(a for _, a, _ in cases if a is not None)
    report = dict(first={k: first[k] for k in pairing.FIRST},
                  anyInFirstSecond=sum(s for _, _, s in cases), byThreshold={})
    delays = {}
    for q in plan.LIMITS:
        rows = [r[q] for r, _, _ in cases]
        table = score.aggregate([(c, d) for c, d, _ in rows])
        table["dailyPerReplayHour"] = score.rate(table["dailyAlarms"]*3600000, daily_ms)
        causes = Counter(gate for _, _, gate in rows if gate)
        table["outcome"] = {k: causes[k] for k in plan.GATES}
        report["byThreshold"][str(q)] = table
        delays[q] = [delay for _, delay, gate in rows if gate]
    return report, delays


def evaluate(records, heads, bottom, k, phase):
    pool = {m: [] for m in plan.METHODS}
    daily_ms = scheduled = usable_count = delivered = resets = 0
    for clip, ref in records:
        keep, ticks, usable, values = observe(clip.samples, heads, bottom, k, phase)
        end = len(keep)*plan.STEP
        scheduled += len(keep)
        delivered += len(ticks)
        usable_count += len(usable)
        resets += sum(b-a > 550 for a, b in zip(usable, usable[1:]))
        if ref is None:
            daily_ms += end
        for method in plan.METHODS:
            pool[method].append(case(end, ref, ticks, usable, values[method]))
    methods, delays = {}, {}
    for name, cases in pool.items():
        methods[name], delays[name] = summarize(cases, daily_ms)
    comparison = {str(q): paired(*(delays[m][q] for m in plan.METHODS)) for q in plan.LIMITS}
    return dict(nominal=scheduled, delivered=delivered, usable=usable_count,
                restarts=resets, dailyMS=daily_ms, methods=methods, paired=comparison), delays


def contrast(history, k):
    """Use each offset with equal weight. Distinct clips stay private."""
    report = {}
    for method in plan.METHODS:
        cells = {}
        for threshold in plan.LIMITS:
            rows, changed, positive, negative = [], set(), set(), set()
            for phase in range(plan.BLOCK):
                a, b = [history[x][phase % plan.period(x)][method][threshold] for x in (1, k)]
                rows.append(paired(a, b))
                for i, (s, t) in enumerate(zip(a, b, strict=True)):
                    if (s is None) != (t is None):
                        changed.add(i)
                        (positive if s is None else negative).add(i)
            delta = [p["gained"]-p["lost"] for p in rows]
            cells[str(threshold)] = dict(phases=rows, change=sum(delta)/len(delta),
                                         minimum=min(delta), maximum=max(delta),
                                         changedClips=len(changed), everGained=len(positive),
                                         everLost=len(negative), bothDirections=len(positive & negative))
        report[method] = cells
    return report


def validate_baseline(condition, clips, events, base):
    original = json.loads((ROOT/"outputs/action-study.json").read_bytes())
    previous = json.loads((ROOT/"outputs/paired-alerts.json").read_bytes())
    old = original["results"]["cauca"]["conditions"][condition]
    for k in ("sampled", "usable", "underMinimum", "restarts"):
        check(clips[k] == old[k], "Unexpected clip counts")
    check(old["vsInstant"]["trend"] == clips["paired"], "Clip changes differ")
    for method in plan.METHODS:
        check(old["methods"][method] == clips["methods"][method], "Clip control mismatch")
        latest = events["methods"][method]
        check(latest["first"] == previous["results"][condition]["timing"][method]["first"],
              "Onset control mismatch")
        for q in plan.LIMITS:
            prior = base["results"][condition][str(q/10)][method]
            values = latest["byThreshold"][str(q)]
            check({k: values[k] for k in prior} == prior, "Event control mismatch")


def run(controls=False):
    plan.plan()
    files = {name: plan.digest(ROOT/"research"/name) for name in
             ("loss_protocol.py", "loss_trials.py")}
    base = pairing.verify()
    clips, audit = study.source.load()
    records, counts = study.labels.records(clips["gmd"])
    check(counts == base["sources"] and audit == base["inputs"], "Pose input mismatch")
    check(list(plan.LABELS) == act.LABELS and FULL["stride"] == 1 and
          FULL["phase"] == FULL["bottom"] == 0, "Changed default")
    models = clip_models(clips["cauca"])
    heads = study.training(clips["cauca"])
    for n in {len(c.samples) for c in clips["cauca"] + clips["gmd"]}:
        plan.balance(n)
    masks = {}
    for key, bottom in plan.MASKS.items():
        postures = [[feat.posture(s, bottom) for s in c.samples] for c in clips["cauca"]]
        results, history = {}, {}
        for k in plan.RUNS:
            rows, details = [], []
            for phase in range(plan.period(k)):
                a = classify(clips["cauca"], models, postures, k, phase)
                b, delays = evaluate(records, heads, bottom, k, phase)
                if not k:
                    validate_baseline("lower" if bottom else "full", a, b, base)
                rows.append(dict(clips=a, events=b))
                details.append(delays)
            results[str(k)], history[k] = rows, details
            print(key, k, len(rows), "distinct phases verified", flush=True)
            if controls:
                break
        if not controls:
            masks[key] = dict(byRun=results, pairedToEven={str(k): contrast(history, k) for k in (2, 4)})
    plan.plan()
    check(all(plan.digest(ROOT/"research"/p) == h for p, h in files.items()), "Source changed")
    if controls:
        return None
    return dict(schema=1, plan=plan.PIN, files=files, numpy=np.__version__, scope="cached-poses",
                stepMS=plan.STEP, cases=100, timed=126, events=61, daily=65,
                classes=plan.LABELS, thresholds=plan.LIMITS, results=masks)


if __name__ == "__main__":
    parser = argparse.ArgumentParser(description=__doc__)
    group = parser.add_mutually_exclusive_group(required=True)
    group.add_argument("--controls", action="store_true")
    group.add_argument("--write", type=Path)
    args = parser.parse_args()
    data = run(args.controls)
    if data is not None:
        plan.save(args.write, data)
