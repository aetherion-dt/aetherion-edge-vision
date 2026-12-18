"""Rebuild the frozen recording-level comparisons from anonymous scalar traces."""
from __future__ import annotations

from argparse import ArgumentParser
from collections import Counter
from fractions import Fraction
from hashlib import sha256
import json
from math import sqrt
from pathlib import Path
from statistics import median

if __package__:
    from . import indoor_collect as collect
else:
    import indoor_collect as collect


clock = collect.clock
check = clock.check
ROOT = clock.HERE.parent
REVISION = "3ecab2eb480c64bab5e94fd6a3e41fce27120ac5"
COLLECTOR = "410cec82a15b639b839c7043e561698dedad1135fe541e8a6f0c0c3e2b31511d"
OUTPUT = ROOT / "outputs" / "indoor-study.json"
TRACES = [ROOT / "outputs" / ("indoor-" + key + ".json") for key in ("traces", "repeat")]
SCALE = 1_000_000


def sha(raw):
    return sha256(raw).hexdigest()


def valid_int(x):
    return type(x) is int and abs(x) <= 2**31 - 1


def validate(data, config, meta, grid):
    check(set(data) == {"schema", "plan", "collector", "cpu", "digests", "fields", "signals",
                        "forwards", "records"}, "Unexpected observation fields")
    check(data["schema"] == 1 and data["plan"] == collect.PIN and data["collector"] == COLLECTOR
          and sha(Path(collect.__file__).read_bytes()) == COLLECTOR, "Collector or design mismatch")
    check(set(data["digests"]) == {"input", *collect.METHODS} and
          len(set(data["digests"].values())) == len(collect.METHODS) + 1 and
          all(len(v) == 64 and all(c in "0123456789abcdef" for c in v)
              for v in data["digests"].values()), "Pooled digests")
    check(data["cpu"] == ["Darwin", "arm64", "3.12.11", "2.2.6", "4.12.0", "1.32.0", "8.1.1"],
          "CPU environment differs from reference")
    headers = [k + "." + cls for k in collect.METHODS for cls in config["models"][k]["outputs"]]
    check(data["fields"] == headers and data["signals"] == meta["signals"], "Column order")
    calls = 0
    check(len(data["records"]) == len(grid["series"]), "Wrong number of records")
    for row, spec in zip(data["records"], grid["series"], strict=True):
        check(set(row) == {"id", "camera", "sensor"} and row["id"] == spec["id"], "Different record")
        check(len(row["camera"]) == len(row["sensor"]) == len(spec["slots"]), "Clock length")
        for vis, signal, slot in zip(row["camera"], row["sensor"], spec["slots"], strict=True):
            check((vis is None) == (slot[2] is None) and (signal is None) == (slot[1] == 0),
                  "Changed availability")
            if vis is not None:
                check(isinstance(vis, list) and len(vis) == len(headers)
                      and all(valid_int(v) and 0 <= v <= 10_000 for v in vis), "Visual score range")
                calls += len(collect.METHODS)
            if signal is not None:
                check(isinstance(signal, list) and len(signal) == len(meta["signals"])
                      and all(valid_int(v) for v in signal), "Signal format")
    check(calls == data["forwards"] == 27504, "Forward count")


def quantile(values, q):
    check(values and 0 < q <= 100, "Undefined quantile")
    return sorted(values)[(len(values) * q - 1) // 100]


def ranks(seq):
    """Twice the centered midrank. This preserves ties exactly."""
    count = Counter(seq)
    offset = 0
    lookup = {}
    for val in sorted(count):
        lookup[val] = 2 * offset + count[val] - len(seq)
        offset += count[val]
    return [lookup[x] for x in seq]


def spearman(a, b):
    check(len(a) == len(b) and a, "Mismatched ranks")
    x, y = ranks(a), ranks(b)
    den = sum(k*k for k in x) * sum(k*k for k in y)
    if not den:
        return None
    num = sum(u*v for u, v in zip(x, y, strict=True))
    return round(SCALE * (num / sqrt(den)))


def timing(vision, sensor):
    offsets = (-6, 0, 6)
    shared = [v is not None and s is not None for v, s in zip(vision, sensor, strict=True)]
    centers = [i for i in range(8, len(shared) - 6) if shared[i] and
               all(shared[i+j] and shared[i+j-2] for j in offsets)]
    series = [max(vision[i]) for i in centers]
    values = []
    for channel in range(6):
        r = [spearman(series, [abs(sensor[i+j][channel] - sensor[i+j-2][channel]) for i in centers])
             for j in offsets] if len(centers) >= 12 else []
        values.append(r if r and None not in r else None)
    return dict(positions=len(centers), rho=values)


def pairs(row, fields, names):
    mode = [fields.index(key + "." + cls)
            for key, cls in zip(names, ["flame", "smoke"], strict=True)] if names else [
                fields.index("lookout.smoke")]
    return [None if slot is None else [slot[j] for j in mode] for slot in row["camera"]]


def features(vision, sensor):
    check(len(vision) == len(sensor), "Different timelines")
    ok = [i for i, (v, s) in enumerate(zip(vision, sensor, strict=True)) if v is not None and s is not None]
    if len(ok) < 12 or 10 * len(ok) < 7 * len(vision):
        return len(ok), None
    c = [quantile([vision[i][k] for i in ok], 95) for k in range(2)]
    s = []
    for j in range(6):
        values = [sensor[i][j] for i in ok]
        s.append(quantile(values, 95) - quantile(values, 5))
    return len(ok), {"C": c, "S": s, "C+S": c+s, "duration": [len(vision)]}


def fit(x, material, train, test, spec):
    import numpy as np
    check(set(train).isdisjoint(test) and len(set(train)) == len(train) and len(set(test)) == len(test),
          "Training overlap")
    counts = Counter(material[k] for k in train)
    check(len(counts) == 2, "A class is missing from training")
    a = np.array([x[k] for k in train], dtype=np.float64)
    b = np.array([x[k] for k in test], dtype=np.float64)
    y = np.array([1 if material[k] else -1 for k in train], dtype=np.float64)
    w = np.array([0.5 / counts[material[k]] for k in train], dtype=np.float64)
    active = np.ptp(a, axis=0) != 0
    mean = np.average(a[:, active], axis=0, weights=w)
    sigma = np.sqrt(np.average((a[:, active] - mean)**2, axis=0, weights=w))
    check(np.all(sigma > 0), "Scale was zero")
    def design(data):
        subs = (data[:, active] - mean) / sigma
        return np.column_stack([np.ones(len(data)), np.clip(subs, -spec["clamp"], spec["clamp"])])
    tr, te = design(a), design(b)
    reg = np.eye(tr.shape[1]) * spec["ridge"]
    reg[0, 0] = 0
    gram = np.einsum("ni,nj,n->ij", tr, tr, w) + reg
    rhs = np.einsum("ni,n,n->i", tr, y, w)
    check(np.isfinite(gram).all() and np.isfinite(rhs).all(), "Non-finite normal equation")
    beta = np.linalg.solve(gram, rhs)
    f = np.einsum("ni,i->n", te, beta)
    check(np.isfinite(f).all(), "Non-finite fit")
    return [round(float(q) * SCALE) for q in f], np.where(active)[0].tolist()


def predict(features_by_row, records, plan):
    ids = [r["id"] for r in records]
    days = [r["day"] for r in records]
    material = [r["material"] for r in records]
    selected = [i for i, v in enumerate(features_by_row) if v is not None]
    results = [None if v is None else {} for v in features_by_row]
    folds = []
    for day in plan["cohort"]["calendar"]:
        train = [i for i in selected if days[i] != day]
        test = [i for i in selected if days[i] == day]
        fold = dict(day=day, train=[ids[i] for i in train], test=[ids[i] for i in test], columns={})
        check(len({material[k] for k in train}) == 2, "Single training class")
        if test:
            for mode in plan["fit"]["models"]:
                x = {k: features_by_row[k][mode] for k in selected}
                scores, active = fit(x, material, train, test, plan["fit"])
                fold["columns"][mode] = active
                for k, q in zip(test, scores, strict=True):
                    results[k][mode] = q
        folds.append(fold)
    check(all(set(results[k]) == set(plan["fit"]["models"]) for k in selected), "Incomplete folds")
    return folds, results


def signal_flags(series, cutoff):
    valid = [k for k, slot in enumerate(series) if slot is not None]
    marks = [k for k in valid if max(series[k]) >= cutoff]
    def adjacent(ids):
        return any(b - a == 1 for a, b in zip(ids, ids[1:]))
    return [int(bool(marks)) if valid else None, int(adjacent(marks)) if adjacent(valid) else None]


def counts(flags):
    return dict(marked=flags.count(1), quiet=flags.count(0), held=flags.count(None))


def summarize_flags(rows, cutoffs):
    out = {}
    for cut in cutoffs:
        out[str(cut)] = {}
        for model in rows[0]["marks"][str(cut)]:
            by_condition = {}
            for key in ("material", "control", *sorted({r["condition"] for r in rows})):
                subset = [r for r in rows if r["condition"] == key or
                          ("material" if r["material"] else "control") == key]
                by_condition[key] = [counts([r["marks"][str(cut)][model][i] for r in subset])
                                     for i in range(2)]
            out[str(cut)][model] = by_condition
    return out


def ranked(positive, control):
    wins = sum(x > y for x in positive for y in control)
    ties = sum(x == y for x in positive for y in control)
    total = len(positive) * len(control)
    value = Fraction(wins * 2 + ties, total * 2) if total else None
    return dict(material=len(positive), control=len(control), pairs=total, wins=wins, ties=ties,
                losses=total - wins - ties, aucPPM=round(SCALE * value) if total else None), value


def difference(rows, plan, omit_blank):
    groups, effects = [], []
    for day in plan["cohort"]["mixed"]:
        subset = [r for r in rows if r["day"] == day and r["scores"] is not None
                  and (not omit_blank or r["condition"] != "blank")]
        table, raw = {}, {}
        for key in plan["fit"]["models"]:
            points = [[r["scores"][key] for r in subset if r["material"] == cls] for cls in (True, False)]
            table[key], raw[key] = ranked(*points)
        delta = None
        if raw["C"] is not None and raw["C+S"] is not None:
            delta = raw["C+S"] - raw["C"]
            effects.append(delta)
        groups.append(dict(day=day, rows=table, deltaPPM=None if delta is None else round(SCALE * delta)))
    count = len(plan["cohort"]["mixed"])
    effect = sum(effects, Fraction()) / count if len(effects) == count else None
    return dict(dates=groups, deltaPPM=None if effect is None else round(effect * SCALE),
                exact=None if effect is None else [effect.numerator, effect.denominator])


def confusion(rows, key):
    out = {}
    for group, truth in [("material", True), ("control", False)]:
        out[group] = counts([None if r["scores"] is None else int(r["scores"][key] >= 0)
                             for r in rows if r["material"] == truth])
    return out


def lag_results(items, channels):
    out = {}
    for j, name in enumerate(channels):
        series = [row["timing"]["rho"][j] for row in items if row["timing"]["rho"][j] is not None]
        values = [median(v) for v in zip(*series, strict=True)] if series else [None] * 3
        out[name] = dict(used=len(series), unavailable=len(items) - len(series), medianPPM=values)
    return out


def summarize(data):
    plan, config, meta, grid = collect.pinned()
    validate(data, config, meta, grid)
    cutoffs = config["rules"]["thresholds"]
    names = plan["visual"]["comparators"] | {"lookout": None}
    rows = []
    feats = []
    for sample, record, timeline in zip(data["records"], meta["records"], grid["series"], strict=True):
        curves = {key: pairs(sample, data["fields"], pair) for key, pair in names.items()}
        supported, x = features(curves["viewer"], sample["sensor"])
        feats.append(x)
        marks = {str(q): {m: signal_flags(c, q) for m, c in curves.items()} for q in cutoffs}
        offsets = [v[2][2] for v in timeline["slots"] if v[2] is not None]
        rows.append(dict(id=sample["id"], day=record["day"], condition=record["condition"],
                         material=record["material"], start=timeline["start"], paired=supported,
                         scheduled=len(timeline["slots"]), camera=len(offsets),
                         offsets=[offsets.count(k) for k in (-1, 0, 1)], marks=marks,
                         timing=timing(curves["viewer"], sample["sensor"])))
    folds, scores = predict(feats, rows, plan)
    for row, score in zip(rows, scores, strict=True):
        row["scores"] = score
    return dict(sessions=rows, folds=folds, held=sum(v is None for v in feats),
                sameDay=difference(rows, plan, False), noBlank=difference(rows, plan, True),
                decisions={k: confusion(rows, k) for k in plan["fit"]["models"]},
                presence=summarize_flags(rows, cutoffs), offsets=lag_results(rows, meta["signals"]),
                forwards=data["forwards"])


def compare(path_a, path_b):
    sources = [path_a.read_bytes(), path_b.read_bytes()]
    fingerprints = [sha(b) for b in sources]
    same = sources[0] == sources[1]
    reports = []
    for source in sources[:1 if same else 2]:
        trace = json.loads(source)
        check(source == clock.encode(trace), "Non-canonical scalar trace")
        reports.append(summarize(trace))
    return dict(schema=1, plan=collect.PIN, revision=REVISION, coverage=collect.pinned()[0]["coverage"],
                records=fingerprints, identical=same, passes=reports)


def main():
    p = ArgumentParser(description=__doc__)
    p.add_argument("--input", type=Path, nargs=2, help="Two independently collected trace files")
    p.add_argument("--write", type=Path, help="New aggregate destination, requires separate inputs")
    args = p.parse_args()
    first, other = TRACES
    paths = args.input or [first, other if other.exists() else first]
    report = compare(*paths)
    payload = clock.encode(report)
    if args.write:
        check(args.input and not paths[0].samefile(paths[1]), "Provide two independent files")
        with args.write.open("xb") as f:
            f.write(payload)
    else:
        check(payload == OUTPUT.read_bytes(), "Unlike the released study")
    print("sha256", sha(payload), "identical", report["identical"])
    for item in report["passes"]:
        table = item["sameDay"]
        print("pairs", [v["rows"]["C"]["pairs"] for v in table["dates"]],
              "mean AUC change", table["exact"], "withheld", item["held"])


if __name__ == "__main__":
    main()
