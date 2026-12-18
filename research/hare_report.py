"""Aggregate-only HARE analysis. Recheck paired counts without models or network access."""
from __future__ import annotations

from collections import Counter
from fractions import Fraction
import json
from pathlib import Path

if __package__:
    from . import hare_sample as h
else:
    import hare_sample as h

RULES = ("instant", "temporal", "trajectory")
OUTCOMES = ("flag", "clear", "hold")  # 'clear' means no flag, not safe
GROUPS = ("all", "DAY", "NIGHT", "complete")
VARIANTS = tuple((model, step, condition) for model in ("fall", "multi")
                 for step in (1, 2) for condition in ("intact", "blackout", "censor"))
PRIMARY = VARIANTS[0]
SIZES = {"all": (18, 69), "DAY": (9, 36), "NIGHT": (9, 33), "complete": (15, 60)}


def rate(n, d):
    return None if d == 0 else round(float(Fraction(n, d)), 8)


def aggregate(rows, separate=True):
    """Rows contain only a target class, the decisions in RULES order and coverage counts."""
    paired = {k: [0] * 9 for k in (h.CLASSES if separate else ("Fall", "daily"))}
    full = {k: [0] * 3 for k in paired}
    inputs = {k: 0 for k in ("ticks", "absent", "multiple", "usable")}
    for act, decisions, coverage in rows:
        a, b, c = (OUTCOMES.index(w) for w in decisions)
        key = act if separate or act == "Fall" else "daily"
        paired[key][3*a + b] += 1
        full[key][c] += 1
        for k in inputs:
            inputs[k] += coverage[k]
    return dict(paired=paired, wholeClip=full, inputs=inputs)


def marginal(block, name):
    results = {}
    for tag, square in block["paired"].items():
        if name == RULES[0]:
            values = [sum(square[i:i+3]) for i in range(0, 9, 3)]
        elif name == RULES[1]:
            values = [sum(square[i::3]) for i in range(3)]
        elif name == RULES[2]:
            values = block["wholeClip"][tag]
        else:
            raise ValueError("unknown method")
        results[tag] = values
    return results


def metrics(block, name):
    by_class = marginal(block, name)
    tp, fn, hp = by_class.pop("Fall")
    fp, tn, hn = map(sum, zip(*by_class.values()))
    return dict(tp=tp, fp=fp, tn=tn, fn=fn, holdPos=hp, holdNeg=hn,
                precision=rate(tp, tp + fp), recall=rate(tp, tp + fn + hp),
                falseFlagRate=rate(fp, fp + tn + hn),
                holdRate=rate(hp + hn, tp + fp + tn + fn + hp + hn))


def deltas(block):
    a, b = (metrics(block, k) for k in RULES[:2])
    pos = a["tp"] + a["fn"] + a["holdPos"]
    neg = a["fp"] + a["tn"] + a["holdNeg"]
    holds = lambda t: t["holdPos"] + t["holdNeg"]
    return dict(falseFlagRate=rate(b["fp"] - a["fp"], neg),
                recall=rate(b["tp"] - a["tp"], pos),
                holdRate=rate(holds(b) - holds(a), pos + neg))


def report(cohort, predictions):
    h.require(len(predictions) == len(cohort) == 87, "missing decisions")
    size = Counter(row.group for row in cohort)
    h.require(sorted(size.values()) == [12, 15, 15, 15, 15, 15], "participants")
    def group(v, wanted, omit=None):
        keep = []
        for row, observations in zip(cohort, predictions):
            if row.group == omit:
                continue
            if wanted in h.SESSIONS and row.session != wanted:
                continue
            if wanted == "complete" and size[row.group] != 15:
                continue
            decision, coverage = observations[v]
            keep.append((row.activity, decision, coverage))
        return aggregate(keep, wanted != "complete")
    samples = [deltas(group(PRIMARY, "all", omit=g)) for g in size]
    bounds = {key: [min(r[key] for r in samples), max(r[key] for r in samples)]
              for key in samples[0]}
    panels = []
    for v in VARIANTS:
        by_group = {g: group(v, g) for g in GROUPS}
        for body in by_group.values():
            body["metrics"] = {k: metrics(body, k) for k in RULES}
            body["difference"] = deltas(body)
        panels.append(dict(model=v[0], step=v[1], input=v[2], groups=by_group))
    return dict(panels=panels, leaveOneOut=bounds)


def check(result):
    h.check_files()
    h.require(result["planSHA256"] == h.digest((h.HERE / "hare-plan.json").read_bytes()),
              "plan digest")
    series = result["panels"]
    h.require([(p["model"], p["step"], p["input"]) for p in series] == list(VARIANTS),
              "missing or reordered conditions")
    h.require(set(result["leaveOneOut"]) == set(series[0]["groups"]["all"]["difference"]),
              "missing ranges")
    for low, high in result["leaveOneOut"].values():
        h.require(-1 <= low <= high <= 1, "invalid range")
    for i, panel in enumerate(series):
        blocks = panel["groups"]
        h.require(set(blocks) == set(GROUPS), "unknown subset")
        for g, body in blocks.items():
            pos, neg = SIZES[g]
            labels = ("Fall", "daily") if g == "complete" else h.CLASSES
            h.require(set(body["paired"]) == set(body["wholeClip"]) == set(labels), "labels")
            for label in labels:
                width = (pos if label == "Fall" else neg if label == "daily" else
                         pos - (3 if g in ("NIGHT", "all") and label == "SIT" else 0))
                for key, length in (("paired", 9), ("wholeClip", 3)):
                    cells = body[key][label]
                    h.require(len(cells) == length and all(type(n) is int and n >= 0 for n in cells)
                              and sum(cells) == width, "wrong activity counts")
                    if g == "all":
                        joined = [sum(x) for x in zip(*(blocks[t][key][label] for t in h.SESSIONS))]
                        h.require(cells == joined, "session totals differ")
            h.require(body["metrics"] == {k: metrics(body, k) for k in RULES} and
                      body["difference"] == deltas(body), "rate mismatch")
            obs = body["inputs"]
            h.require(set(obs) == {"ticks", "absent", "multiple", "usable"} and
                      all(type(x) is int and x >= 0 for x in obs.values()) and
                      obs["ticks"] >= pos + neg and
                      obs["absent"] + obs["multiple"] + obs["usable"] <= obs["ticks"],
                      "invalid coverage")
            if g == "all":
                h.require(all(obs[k] == sum(blocks[t]["inputs"][k] for t in h.SESSIONS)
                              for k in obs), "coverage totals differ")
            baseline = series[i - i % 3]["groups"][g]["inputs"]
            if panel["input"] == "censor":
                h.require(all(obs[k] == baseline[k] for k in ("ticks", "absent", "multiple"))
                          and obs["usable"] <= baseline["usable"], "wrong censoring")
            ticks = series[0]["groups"][g]["inputs"]["ticks"]
            h.require((obs["ticks"] == ticks if panel["step"] == 1 else
                      ticks <= 2 * obs["ticks"] <= ticks + pos + neg), "wrong cadence")
    return True


if __name__ == "__main__":
    import sys
    target = Path(sys.argv[1]) if len(sys.argv) > 1 else h.ROOT / "outputs/hare-results.json"
    data = json.loads(target.read_bytes())
    check(data)
    print("12 conditions × 4 subsets × 3 rules checked. Marginals, rates and paired counts agree.")
