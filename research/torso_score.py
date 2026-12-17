"""Validate rank tables and compute the paired, equal-count torso comparison.

No weights or images are needed. Each bootstrap draw samples photos with
replacement, carrying all targets and all models along. The retained budget
and the rank cut are recalculated in every draw.
"""
from __future__ import annotations

import argparse
from collections import Counter
import json
from pathlib import Path
import re

if __package__:
    from . import torso_data as d
else:
    import torso_data as d

PLAN = "f19040b81b6d6f28a9cc7aa9346b42dbf6336e0ce7e29bc2c07486cf2b46fa9c"
COLLECTOR = "09f7eb8c2c392ae83535aab929d6d3a5fad348a21a25a84e8c70ed44f64f90d9"
FROZEN = "04c083b8d4cc64371e1f0cbb5704acc58b1b9eed"
MODELS = ("fall", "multi", "rf")
CONDITIONS = ("native", "half")
METHODS = ("score", "minimum", "precision")
FILES = d.ROOT / "research/torso-records.json"
RELEASE = d.ROOT / "outputs/torso-check.json"
check = d.require
sha = d.digest


def natural(n, limit=5000):
    return type(n) is int and 0 <= n <= limit


def load(path):
    def unique(items):
        obj = dict(items)
        check(len(obj) == len(items), "Repeated key")
        return obj
    return json.loads(Path(path).read_bytes(), object_pairs_hook=unique)


def design():
    check(sha(d.DESIGN.read_bytes()) == PLAN, "Different preregistration")
    obj = load(d.DESIGN)
    for file, key in obj["pins"].items():
        check(sha((d.ROOT/file).read_bytes()) == key, "Input changed")
    check(sha((d.ROOT / "research/torso_collect.py").read_bytes()) == COLLECTOR, "Collector changed")
    return obj["data"]["selection"]


def validate(data):
    spec = design()
    check(set(data) == {"schema", "plan", "collector", "calls", "platform", "outputs", "targets", "rows"},
          "Unexpected record fields")
    check(data["schema"] == 1 and data["plan"] == PLAN and data["collector"] == COLLECTOR and
          data["calls"] == 296 * 5 * 2 * 3, "Unregistered run")
    check(data["platform"] == ["3.12.11", "Darwin", "arm64", "2.2.6", "4.12.0", "1.32.0"], "Different stack")
    check(set(data["outputs"]) == set(MODELS) and
          all(re.fullmatch("[0-9a-f]{64}", digest) for digest in data["outputs"].values()), "Output digest")
    labels = data["targets"]
    check(len(labels) == 296 and all(len(g) == 4 and all(natural(n, 100) for n in g) for g in labels),
          "Unexpected reference groups")
    check(sum(sum(g) == 0 for g in labels) == spec["noPersonAnnotation"] and
          sum(sum(g) > 1 for g in labels) == spec["severalTargets"], "Unexpected photo groups")
    a, b, c, e = [sum(col) for col in zip(*labels)]
    check(a+b+c+e == spec["targets"] and b+e == spec["hidden"] and c+e == spec["under120"] and
          e == spec["under120Hidden"], "Different label coverage")
    check(set(data["rows"]) == set(CONDITIONS), "Missing input condition")
    for row in data["rows"].values():
        check(set(row) == set(MODELS), "Unpaired inputs")
        for key, observations in row.items():
            size = 6 if key == "rf" else 5
            check(len(observations) == len(labels), "Missing photos")
            accepted = []
            for ann, (ignored, bucket) in zip(labels, observations):
                check(natural(ignored) and (sum(ann) or ignored == 0), "Bad ignore mask")
                matched = Counter()
                for item in bucket:
                    check(len(item) == size and all(natural(q) for q in item), "Unexpected pose fields")
                    g, grade, votes = item[:3]
                    check(g <= 4 and grade <= 2 and votes <= 4 and (g or not grade), "Invalid outcome")
                    if g:
                        matched[g] += 1
                        check(matched[g] <= ann[g-1], "Label used more than once")
                    accepted.append(item)
                order = [r[3] for r in bucket]
                check(order == sorted(order), "Candidate order changed")
            for j in range(3, size):
                check(sorted(a[j] for a in accepted) == list(range(len(accepted))), "Expected a rank permutation")


def pool(observations):
    return [(i, *a) for i, (_, poses) in enumerate(observations) for a in poses]


def describe(items, labels):
    # Each row starts with a photo ordinal, then group, grade and vote count.
    total = len(items)
    groups = [[0, 0, 0] for _ in range(4)]
    controls = set()
    for photo, g, grade, *_ in items:
        if g:
            r = groups[g-1]
            r[0] += 1
            r[1] += grade >= 1
            r[2] += grade >= 2
        elif not sum(labels[photo]):
            controls.add(photo)
    matched, good, strict = [sum(c) for c in zip(*groups)]
    return dict(n=total, unmatched=total-matched, outside=matched-good, good=good, strict=strict,
                controlPhotos=len(controls), byTarget=groups)


def group(items, labels, count, method):
    if method == "all":
        return describe(items, labels)
    if method == "repeat":
        return describe([a for a in items if a[3] >= 3], labels)
    rank = 4 + METHODS.index(method)
    return describe([a for a in items if a[rank] < count], labels)


def bootstrap(draws, n):
    import numpy as np
    # bincount folds repeated copies of a photo, preserving the input order
    # used to break ties within each original photo.
    counts = np.zeros((len(draws), n), dtype=np.int32)
    np.add.at(counts, (np.arange(len(draws))[:, None], draws), 1)
    return counts


def intervals(values):
    import numpy as np
    return [[round(float(v), 3) for v in row] for row in np.quantile(
        values, [.025, .975], axis=0, method="linear").T]


def weighted(rows, multiplicity, methods):
    import numpy as np
    a = np.asarray(rows, dtype=np.int32)
    membership = multiplicity[:, a[:, 0]]
    accept = membership * (a[:, 3] >= 3)
    k = accept.sum(axis=1, keepdims=True)
    hits = np.column_stack([a[:, 2] >= 1, a[:, 2] >= 2]).astype(np.int32)
    observed = accept @ hits
    differences = {}
    for j, method in enumerate(methods):
        ordered = np.argsort(a[:, 4 + j], kind="stable")
        available = membership[:, ordered]
        start = available.cumsum(axis=1) - available
        kept = np.minimum(available, np.maximum(k-start, 0))
        check(np.all(kept.sum(axis=1, keepdims=True) == k), "Bootstrap counts diverged")
        differences[method] = observed - kept @ hits[ordered]
    return differences


def model(observations, labels, rf, draws):
    import numpy as np
    rows = pool(observations)
    count = sum(a[3] >= 3 for a in rows)
    methods = METHODS if rf else METHODS[:2]
    report = {m: group(rows, labels, count, m) for m in ("all", "repeat", *methods)}
    votes = [describe([a for a in rows if a[3] == j], labels) for j in range(5)]
    parts = [weighted(rows, draws[i:i+500], methods) for i in range(0, len(draws), 500)]
    diffs = {}
    for m in methods:
        check(report[m]["n"] == report["repeat"]["n"] == count, "Different budget")
        delta = [report["repeat"][name] - report[m][name] for name in ("good", "strict")]
        diffs[m] = dict(delta=delta, interval=intervals(np.concatenate([piece[m] for piece in parts])))
    return dict(ignored=sum(n for n, _ in observations), methods=report, byVotes=votes, paired=diffs)


def score(path, copy=None):
    import numpy as np
    data = load(path)
    validate(data)
    raw = Path(path).read_bytes()
    if copy:
        check(raw == Path(copy).read_bytes(), "The two passes disagree")
    n = len(data["targets"])
    boot = bootstrap(np.random.default_rng(261217).integers(0, n, (5000, n)), n)
    results = {}
    for cond in CONDITIONS:
        results[cond] = {k: model(data["rows"][cond][k], data["targets"], k == "rf", boot) for k in MODELS}
    return dict(schema=1, plan=PLAN, revision=FROZEN, collector=COLLECTOR, records=sha(raw),
                callsPerPass=data["calls"], photos=n, controls=50, labels=469,
                counts=[sum(c) for c in zip(*data["targets"])],
                groups=["visible120plus","hidden120plus","visibleUnder120","hiddenUnder120"],
                bootstrapPhotos=5000, results=results)


def byte_string(summary):
    return (json.dumps(summary, sort_keys=True, separators=(",", ":"))+"\n").encode()


if __name__ == "__main__":
    cli = argparse.ArgumentParser(description=__doc__)
    cli.add_argument("--input", type=Path, default=FILES)
    cli.add_argument("--repeat", type=Path)
    cli.add_argument("--write", type=Path)
    args = cli.parse_args()
    report = score(args.input, args.repeat)
    if args.write:
        check(args.repeat is not None and args.input.resolve() != args.repeat.resolve(),
              "Provide two separate runs before writing a release")
        with args.write.open("xb") as out:
            out.write(byte_string(report))
    else:
        check(byte_string(report) == RELEASE.read_bytes(), "Published aggregates changed")
    print(report["photos"], "photos,", report["callsPerPass"], "calls per run,", sha(byte_string(report)))
