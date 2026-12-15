"""A grouped, clip-level comparison on earlier 5 Hz pose caches.

Run from the project root. Requires NumPy only. See research/action-plan.json.
Every treatment acts on the same samples, with no refitting on impaired data.
"""

import argparse
from collections import Counter
from dataclasses import dataclass
import json
from pathlib import Path

import numpy as np

if __package__:
    from . import action_features as features, action_inputs as source
else:
    import action_features as features
    import action_inputs as source

PLAN = source.PLAN
LABELS = PLAN["classes"]
CONDITIONS = [t["name"] for t in PLAN["conditions"]]
METHODS = PLAN["methods"]
K = len(LABELS)


@dataclass(frozen=True)
class Head:
    mean: np.ndarray
    scale: np.ndarray
    coefficients: np.ndarray
    intercept: np.ndarray

    def scores(self, x):
        z = np.clip((x[:, :len(self.mean)] - self.mean)/self.scale, -4, 4)
        return product(z, self.coefficients) + self.intercept


def product(a, b):
    """Small dense contractions without platform-dependent BLAS dispatch."""
    return np.einsum("...i,ij->...j", a, b, optimize=False)


def fit(clips, clean, train, method):
    dim = features.DIMS[method]
    selected = [i for i in train if len(clean[i]) >= PLAN["pool"]]
    by_label = Counter(clips[i].label for i in selected)
    source.require(set(by_label) == set(range(K)), "No usable training clip in one class")
    x, y, weights = [], [], []
    for i in selected:
        values = clean[i][:, :dim]
        label = clips[i].label
        x.append(values)
        y.extend([label]*len(values))
        weights.extend([1/(K*by_label[label]*len(values))]*len(values))
    x, y, w = np.vstack(x), np.eye(K)[y], np.array(weights)
    mu = product(w, x)
    scale = np.maximum(.05, np.sqrt(product(w, (x-mu)**2)))
    z = np.clip((x-mu)/scale, -4, 4)
    mx, my = product(w, z), product(w, y)
    left = (w[:, None]*(z-mx)).T
    gram = product(left, z-mx) + PLAN["penalty"]*np.eye(dim)
    rhs = product(left, y-my)
    beta = np.linalg.solve(gram, rhs)
    source.require(np.isfinite(beta).all() and np.allclose(product(gram, beta), rhs, atol=1e-10, rtol=1e-10),
                   "Unexpected fitting residual")
    head = Head(mu, scale, beta, my-product(mx, beta))
    return head, len(train)-len(selected)


def decide(scores):
    if len(scores) < PLAN["pool"]:
        return K, "short"
    source.require(np.isfinite(scores).all(), "Non-finite decision input")
    largest = np.sort(scores, axis=0)[-PLAN["pool"]:]
    pooled = largest.mean(axis=0)
    order = np.argsort(-pooled, kind="stable")
    if pooled[order[0]]-pooled[order[1]] < PLAN["minMargin"]:
        return K, "margin"
    return int(order[0]), "decided"


def predicted(clips, banks, transfer):
    predictions = {(ds, t, m): {} for ds in banks for t in CONDITIONS for m in METHODS}
    dropped = []
    all_train = list(range(len(clips)))
    jobs = [("cauca", train, test) for train, test in source.folds(clips)]
    jobs.append(("gmd", all_train, list(range(len(transfer)))))
    for ds, train, test in jobs:
        skipped = set()
        for method in METHODS:
            head, count = fit(clips, banks["cauca"]["full"], train, method)
            skipped.add(count)
            for t in CONDITIONS:
                row = predictions[ds, t, method]
                for i in test:
                    source.require(i not in row, "Duplicate prediction for one clip")
                    label, flag = decide(head.scores(banks[ds][t][i]))
                    if ds == "gmd":
                        label = 2 if label == K else int(label != 0)
                    row[i] = (label, flag)
        source.require(len(skipped) == 1, "Training inputs differ")
        dropped.append(skipped.pop())
    return predictions, dropped


def ratio(a, b):
    return round(int(a)/int(b), 6) if b else None


def recall(matrix, primary):
    counts = matrix.sum(axis=1)
    source.require((counts > 0).all(), "Absent class")
    return float((matrix.diagonal()/counts)[:primary].mean())


def outcome(truth, guesses, classes, primary):
    n = len(classes)
    matrix = np.zeros((n, n+1), dtype=np.int64)
    np.add.at(matrix, (truth, guesses), 1)
    source.require(matrix.sum() == len(truth), "A clip was lost")
    correct, held = int(matrix.trace()), int(matrix[:, -1].sum())
    metrics = []
    for i, key in enumerate(classes):
        total, found, called = (int(v) for v in (matrix[i].sum(), matrix[i, i], matrix[:, i].sum()))
        metrics.append(dict(label=key, support=total, correct=found, called=called,
                            recall=ratio(found, total), precision=ratio(found, called)))
    return dict(matrix=matrix.tolist(), metrics=metrics, correct=correct, held=held,
                wrong=int(len(truth)-correct-held), focusRecall=round(recall(matrix, primary), 6),
                accuracy=ratio(correct, len(truth)), decidedAccuracy=ratio(correct, len(truth)-held))


def paired(truth, a, b, n):
    """B versus A, counting a held clip as unsuccessful in both columns."""
    same = a == b
    good_a, good_b = truth == a, truth == b
    return dict(both=int((good_a & good_b).sum()), gained=int((~good_a & good_b).sum()),
                lost=int((good_a & ~good_b).sum()), neither=int((~good_a & ~good_b).sum()),
                unchanged=int(same.sum()), enteredHold=int(((a != n) & (b == n)).sum()),
                leftHold=int(((a == n) & (b != n)).sum()))


def bootstrap(subjects, truth, a, b):
    # Each held subject has the same five fall clips and one clip for each
    # named daily action. Resample complete paired subject contributions.
    fractions = []
    changes = (truth == b).astype(int) - (truth == a).astype(int)
    for s in sorted(set(subjects)):
        per_class = []
        for k in range(4):
            part = changes[(subjects == s) & (truth == k)]
            source.require(len(part) == (5 if k == 0 else 1), "Wrong subject/class support")
            per_class.append(part.mean())
        fractions.append(np.mean(per_class)*100)
    rng = np.random.default_rng(PLAN["bootstrap"]["seed"])
    sample = rng.choice(fractions, size=(PLAN["bootstrap"]["draws"], len(fractions)))
    ci = np.quantile(sample.mean(axis=1), [.025, .975])
    return dict(method="trend-instant", deltaPP=round(float(np.mean(fractions)), 6),
                intervalPP=[round(float(v), 6) for v in ci])


def summarize(clips, ds, predictions, stats):
    classes, primary = (LABELS, 4) if ds == "cauca" else (["fall", "daily"], 2)
    truth = np.array([c.label for c in clips])
    n = len(classes)
    cases, guesses = {}, {}
    for condition in CONDITIONS:
        counts = {}
        for method in METHODS:
            indexed = predictions[ds, condition, method]
            source.require(set(indexed) == set(range(len(clips))), "Missing evaluation clip")
            flags = Counter(v[1] for v in indexed.values())
            source.require(flags["short"] == stats[condition]["underMinimum"], "Unequal support")
            y = np.array([indexed[i][0] for i, _ in enumerate(clips)])
            guesses[condition, method] = y
            counts[method] = dict(**outcome(truth, y, classes, primary), marginHolds=flags["margin"])
            source.require(counts[method]["held"] == flags["short"]+flags["margin"], "Hold mismatch")
        between = {m: paired(truth, guesses[condition, "instant"], guesses[condition, m], n)
                   for m in METHODS[1:]}
        baseline = {m: paired(truth, guesses["full", m], guesses[condition, m], n) for m in METHODS}
        cases[condition] = dict(**stats[condition], methods=counts, vsInstant=between, vsClean=baseline)
    phase = {}
    for first, second in [("even", "odd"), ("lowerEven", "lowerOdd")]:
        phase[first] = {m: paired(truth, guesses[first, m], guesses[second, m], n) for m in METHODS}
    result = dict(labels=classes, clips=len(clips), classesInMean=primary, conditions=cases,
                  phaseSensitivity=phase)
    if ds == "cauca":
        result["bootstrap"] = bootstrap(np.array([c.subject for c in clips]), truth,
                                        guesses["full", "instant"], guesses["full", "trend"])
    return result


def run(reproduction=False):
    records, hashes = source.load(reproduction)
    banks, stats = {}, {}
    for group, clips in records.items():
        banks[group], stats[group] = features.build(clips)
    predictions, dropped = predicted(records["cauca"], banks, records["gmd"])
    results = {ds: summarize(rows, ds, predictions, stats[ds]) for ds, rows in records.items()}
    scripts = [source.PLAN_PATH, Path(source.__file__), Path(features.__file__), Path(__file__)]
    return dict(schema=1, unit="clip", priorExposure=True, numpy=np.__version__,
                matchingInputs=all(item["matches"] for item in hashes.values()),
                files={p.name: source.digest(p) for p in scripts},
                inputs=hashes, droppedTrainingClips=dropped, features=features.DIMS,
                methods=METHODS, settings=PLAN["conditions"], results=results)


if __name__ == "__main__":
    cli = argparse.ArgumentParser(description=__doc__)
    cli.add_argument("output", type=Path)
    cli.add_argument("--reproduction", action="store_true", help="Report a separate pose cache digest")
    args = cli.parse_args()
    dest = args.output.absolute()
    source.require(dest.resolve() == dest and dest.is_relative_to(source.ROOT / "work") and
                   not dest.exists(), "Use a new report path under work/")
    report = run(args.reproduction)
    dest.parent.mkdir(parents=True, exist_ok=True)
    with dest.open("x", encoding="utf-8") as output:
        json.dump(report, output, allow_nan=False, separators=(",", ":"))
        output.write("\n")
    for group, result in report["results"].items():
        print(group, result["clips"], "clips,", result["classesInMean"], "classes in mean")
        for key, row in result["conditions"].items():
            print(key, [(m, v["correct"], v["held"], v["focusRecall"]) for m, v in row["methods"].items()])
