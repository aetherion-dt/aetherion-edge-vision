"""One extra detector pass. Train only on other synthetic scene pairs.

Uses exact integer normal equations and a fraction-free solver. NumPy is
optional for inference and mandatory only for the training command.
"""
from __future__ import annotations

from argparse import ArgumentParser
from fractions import Fraction
from hashlib import sha256
import json
from pathlib import Path

if __package__:
    from . import zoom_score as parent, zoom_rules as rules, zoom_measure as det
else:
    import zoom_score as parent
    import zoom_rules as rules
    import zoom_measure as det

PLAN = "37d1cf7efeaa61f5da65de4a46a2b39bbb82854bd8f67b2e0ea70b97d2da467a"
WINDOWS = range(rules.N)
SCENES = range(4)
INPUTS = 67
VIEWS = ("position", "content", "shifted", "full")
SLICES = {"position": slice(15), "content": slice(15, 28),
          "shifted": slice(None), "full": slice(None)}
POLICIES = ("baseline", "uniform", "residual", *VIEWS)
BANDS = ("1–47", "48–95", "96+")
PROFILES = ("both", "Aonly", "Bonly", "neither", "gain", "loss")
COUNTS = ("shared", "different", "Aonly", "Bonly", "none")
EXTRA = ("unmatchedA", "unmatchedB", "emptyA", "emptyB")
RESULTS, WEIGHTS = "zoom-selector.json", "zoom-weights.json"
check, digest = det.check, det.z.src.digest
N = len(WINDOWS)
SCALE = 10**9
MAX_SAFE_INTEGER = (1 << 53) - 1


def plan():
    path = det.z.HERE / "zoom-selector-plan.json"
    check(digest(path) == PLAN, "Selection study has changed")
    info = json.loads(path.read_bytes())
    check(info["parent"]["sha256"] == det.z.PLAN_HASH, "Parent protocol mismatch")
    return info


def features(motion, residual, whole, cut):
    """Only current-render, pre-crop information is accepted here."""
    check(len(motion) == len(residual) == N and
          all(0 <= v <= u <= 63 * 72**2 for u, v in zip(motion, residual)),
          "Motion summaries outside the fixed grid")
    out = [[256 * (j == k) for k in WINDOWS] for j in WINDOWS]
    removed = [a-b for a, b in zip(motion, residual)]
    for values in (motion, residual, removed):
        largest = max(1, *values)
        for row, v in zip(out, values):
            rank = sum(t < v for t in values)
            row.extend((256*v//largest, 256*rank//(N-1), min(256, 16*v.bit_length())))
    keep = [b for b in whole if b[4] >= cut]
    for j, (x, y) in enumerate(det.WINDOWS):
        counts = [0, 0, 0, 0]
        for l, t, r, b, _ in keep:
            if (2000*(x+24) <= l+r < 2000*(x+456) and
                    2000*(y+24) <= t+b < 2000*(y+456)):
                k = sum(b-t >= edge for edge in (48000, 96000, 192000))
                counts[k] += 1
        row = out[j]
        row.extend(64*min(4, v) for v in counts)
        row.extend(row[15:28] if j < 5 else [0]*13)
        row.extend(row[15:28] if 5 <= j < 10 else [0]*13)
        row.extend(row[15:28] if j >= 10 else [0]*13)
    return out


def encode(view, m):
    # slots[0] is the full field. No crop output is passed to the feature code.
    residual, _, slots = view[3][m]
    return features(view[1], residual, slots[0], det.CUTS[m])


def scores(x, w, control="full"):
    sub = SLICES[control]
    check(len(x) == N and len(x[0][sub]) == len(w)
          and all(type(v) is int for v in w)
          and 256*sum(map(abs, w)) <= MAX_SAFE_INTEGER, "Invalid selector weights")
    return [sum(v*a for v, a in zip(row[sub], w, strict=True)) for row in x]


def select(x, w, control="full"):
    return det.choose(scores(x, w, control))


def matches(row, m):
    ref, pair = row[3:]
    return [rules.hits(ref, view[3][m][2], det.CUTS[m], 50) for view in pair]


def target(row, m):
    low = rules.masks(row[3])[0]
    left, right = matches(row, m)
    seen = left[-1][0] & right[-1][0] & low
    labels = [(left[j][0] & right[j][0] & low).bit_count()-seen.bit_count()
              for j in WINDOWS]
    check(min(labels) >= 0, "The full-field matches must be retained")
    return labels


def solve(matrix, rhs):
    """Bareiss elimination, then exact back-substitution. The system is SPD."""
    size = len(matrix)
    check(size == len(rhs) and all(len(row) == size for row in matrix),
          "Incompatible normal equations")
    a = [[int(v) for v in row] + [int(y)] for row, y in zip(matrix, rhs)]
    last = 1
    for i in range(size):
        pivot = a[i][i]
        check(pivot > 0, "Expected positive pivots")
        for j in range(i+1, size):
            mult = a[j][i]
            for k in range(i+1, size+1):
                a[j][k], rem = divmod(pivot*a[j][k] - mult*a[i][k], last)
                check(rem == 0, "Inexact elimination")
            a[j][i] = 0
        last = pivot
    result = [Fraction(0)]*size
    for j in reversed(range(size)):
        residual = sum(a[j][i]*result[i] for i in range(j+1, size))
        result[j] = (Fraction(a[j][-1])-residual)/a[j][j]
    for row, y in zip(matrix, rhs):
        check(sum(int(a)*b for a, b in zip(row, result)) == int(y), "Solver residual")
    return [round(SCALE*c) for c in result]


def equations(rows, m):
    """One additive sufficient statistic per scene, separately for each detector."""
    import numpy as np
    check(len(rows) > 0 and len({row[0] for row in rows}) == 1, "Mixing training scenes")
    x, y = [], []
    for row in rows:
        label = target(row, m)
        for view in row[4]:
            x.append(encode(view, m))
            y.append(label)
    # All dot products have a conservative bound below 2^63 for this cohort.
    x = np.array(x, dtype=np.int64)
    y = np.array(y, dtype=np.int64)
    n = len(rows)*2*N
    check(x.shape == (len(rows)*2, N, INPUTS) and 0 <= x.min() <= x.max() <= 256
          and 0 <= y.min() <= y.max() <= 29, "Unexpected design matrix")
    x = (N*x-x.sum(axis=1, keepdims=True)).reshape(n, INPUTS)
    y = N*y-y.sum(axis=1, keepdims=True)
    # Rolling by -7 gives the label at (j+7) mod 15 to the features at j.
    y = np.stack([y.reshape(n), np.roll(y, -7, axis=1).reshape(n)], axis=1)
    check(n*4*(N*256)**2 < (1 << 63), "Potential integer overflow")
    return x.T @ x, x.T @ y, n


def fit(parts, train, control):
    from numpy import int64, eye
    check(len(set(train)) == len(train) and set(train) <= set(SCENES), "Split")
    use = SLICES[control]
    # Do not compute a global fit and then attempt to remove the test examples.
    matrix = sum(parts[i][0][use, use] for i in train)
    rhs = sum(parts[i][1][use, int(control == "shifted")] for i in train)
    n = sum(parts[i][2] for i in train)
    penalty = n*N*N*256*256//1024
    return solve((matrix + penalty*eye(len(rhs), dtype=int64)).tolist(), rhs.tolist())


def fit_folds(rows, m):
    parts = [equations([r for r in rows if r[0] == i], m) for i in SCENES]
    folds = []
    for held in SCENES:
        train = [j for j in SCENES if j != held]
        folds.append(dict(held=held, train=train, nTrain=sum(parts[j][2] for j in train),
                          w={name: fit(parts, train, name) for name in VIEWS}))
    return folds, parts


def possibilities(a, b):
    """Per-reference coverage. Different people may need different crop locations."""
    left = right = common = 0
    for j in WINDOWS:
        x, y = a[j][0], b[j][0]
        left |= x
        right |= y
        common |= x & y
    return common, left & right & ~common, left & ~right, right & ~left, ~(left | right)


def relative(result):
    # The selector is the proposed intervention here, residual is the comparator.
    v = result[:18] + result[26:30]
    for j in (4, 10, 16):
        v[j], v[j+1] = v[j+1], v[j]
    return v


def vector(bands, base, a, b):
    return relative(rules.outcome(bands, base, a, b))


def empty():
    return dict(count=0, images=0, refs=[0]*3, empty=0,
                outcomes={p: [0]*22 for p in POLICIES},
                same={p: 0 for p in ("residual", *VIEWS)},
                windows={p: [0]*N for p in ("residual", *VIEWS)},
                switched={p: 0 for p in VIEWS},
                missed={p: [0]*len(COUNTS) for p in ("baseline", "residual", "full")})


def update(acc, ref, a, b, routes):
    acc["count"] += 1
    acc["images"] += 2
    acc["empty"] += int(not ref)
    bands = rules.masks(ref)
    for i in range(3):
        acc["refs"][i] += bands[i].bit_count()
    chosen = routes["residual"]
    residual = a[chosen[0]][0] & b[chosen[1]][0]
    possible = possibilities(a, b)
    for p in POLICIES:
        totals = acc["outcomes"][p]
        if p == "uniform":
            for j in WINDOWS:
                for k, v in enumerate(vector(bands, residual, a[j], b[j])):
                    totals[k] += v
            continue
        left, right = routes[p]
        for k, v in enumerate(vector(bands, residual, a[left], b[right])):
            totals[k] += v*N
        if p in acc["same"]:
            acc["same"][p] += int(left == right)
            acc["windows"][p][left] += 1
            acc["windows"][p][right] += 1
        if p in acc["switched"]:
            acc["switched"][p] += int(left != chosen[0]) + int(right != chosen[1])
        if p in acc["missed"]:
            missed = bands[0] & ~(a[left][0] & b[right][0])
            for k, field in enumerate(possible):
                acc["missed"][p][k] += (missed & field).bit_count()


def decision(view, m, weights):
    x = encode(view, m)
    outputs = {name: scores(x, weights[name], name) for name in VIEWS}
    picks = {name: det.choose(row) for name, row in outputs.items()}
    return picks, [outputs[name] for name in VIEWS]


def assess(rows, m, folds):
    scenes = [empty() for _ in SCENES]
    total = empty()
    signature = sha256()
    for row in rows:
        i, cam, frame, ref, pair = row
        fold = folds[i]
        check(fold["held"] == i and fold["train"] == [j for j in SCENES if i != j],
              "Incorrect evaluation split")
        found = []
        for render, view in enumerate(pair):
            picked, outputs = decision(view, m, fold["w"])
            # Pin every score and every choice in camera/time/render order.
            record = [i, cam, frame, render, [picked[n] for n in VIEWS], outputs]
            signature.update((json.dumps(record, separators=(",", ":"))+"\n").encode())
            found.append(picked)
        routes = dict(baseline=(-1, -1),
                      residual=[view[3][m][1] for view in pair])
        routes.update({name: [p[name] for p in found] for name in VIEWS})
        # Labels and extra-crop detections are used only after both decisions.
        a, b = matches(row, m)
        for candidates in (a, b):
            check(all(candidates[-1][0] & ~candidates[j][0] == 0 for j in WINDOWS),
                  "Full-field match lost")
        for dest in (scenes[i], total):
            update(dest, ref, a, b, routes)
    return dict(scenes=scenes, overall=total, decisionSHA256=signature.hexdigest())


def crosscheck(results, source):
    base = source["tables"]["native"]
    for m, item in enumerate(results):
        for j, acc in enumerate([*item["scenes"], item["overall"]]):
            counts = base[m]["scenes"][j] if j < 4 else base[m]["overall"]
            for values in acc["windows"].values():
                check(len(values) == N and sum(values) == acc["images"], "Missing crop choice")
            if j == 4:
                check(acc["windows"]["residual"] == source["positions"][m]["residual"],
                      "Motion counts differ from parent")
            for p in ("baseline", "uniform", "residual"):
                known = counts[rules.POLICIES.index(p)]
                check(acc["outcomes"][p] == relative(known),
                      "Divergence from the parent comparison")
            for p, v in acc["outcomes"].items():
                for k in range(0, 18, 6):
                    check(sum(v[k:k+4]) == N*acc["refs"][k//6], "Missing references")
                    check(v[k+4]-v[k+5] == v[k]-acc["outcomes"]["residual"][k],
                          "Gains and losses do not balance")
                if p in acc["missed"]:
                    check(N*sum(acc["missed"][p])+v[0] == N*acc["refs"][0],
                          "Inconsistent missed group")


def files(folder, expected):
    protocol = plan()
    raw, info = folder/parent.BASE, folder/parent.REPORT
    result = json.loads(info.read_bytes())
    data = json.loads(raw.read_bytes())
    parent.validate(data)
    check("layoutTest" not in data and "layoutTest" not in result and
          result["runs"] == 2 and result["plan"] == det.z.PLAN_HASH and
          result["dataSHA256"] == digest(raw) and result["population"] == parent.population(data["rows"])
          and result["population"]["bands"][0] == protocol["sample"]["small"],
          "Unverified parent records")
    links = dict(plan=PLAN, parent=det.z.PLAN_HASH, recordsSHA256=digest(raw),
                 resultsSHA256=digest(info))
    if expected is not None:
        check(expected["input"] == links, "Unexpected source hash")
    return links, data["rows"], result


def build(folder):
    links, rows, result = files(folder, None)
    folds, parts = zip(*(fit_folds(rows, m) for m in (0, 1)))
    study = [assess(rows, m, folds[m]) for m in (0, 1)]
    crosscheck(study, result)
    # This separate refit uses all scenes and never scores the study.
    refit = [fit(by_scene, list(SCENES), "full") for by_scene in parts]
    common = dict(schema=1, input=links, detectors=[d["name"] for d in det.MODELS],
                  coefficientScale=SCALE,
                  source="NVIDIA Physical AI Smart Spaces, MTMC_Tracking_2026, synthetic train "
                         "000–007, CC BY 4.0. Computed features and labels. See media/SOURCES.md.")
    weights = det.z.compact(dict(**common, use="Refit on all four pairs for independent examples "
                                 "and optional local inputs only. Not held-out evaluation.",
                                 features=INPUTS, w=refit))
    report = det.z.compact(dict(**common, weightsSHA256=sha256(weights).hexdigest(),
                                allFitExcluded=True, groups=BANDS, profiles=PROFILES,
                                tail=EXTRA, methods=POLICIES, scale=N, missing=COUNTS,
                                layout="Only outcomes use 15 units per count. Each height group "
                                "has six values. Gain and loss describe this row versus residual. "
                                "Unmatched counts pool all heights. same counts paired choices, "
                                "windows counts choices by position in row-major order over images. "
                                "switched counts single views changed from residual. missed counts "
                                "small misses by possible locations for each reference separately.",
                                models=[dict(folds=f, **r) for f, r in zip(folds, study)]))
    return {RESULTS: report, WEIGHTS: weights}


def verify(folder):
    summary = json.loads((folder/RESULTS).read_bytes())
    w = json.loads((folder/WEIGHTS).read_bytes())
    links, rows, result = files(folder, summary)
    check(w["input"] == links and digest(folder/WEIGHTS) == summary["weightsSHA256"]
          and summary["allFitExcluded"] is True and summary["scale"] == N
          and len(w["w"]) == len(summary["models"]) == 2,
          "Selector file mismatch")
    predicted = []
    for m, item in enumerate(summary["models"]):
        folds = item["folds"]
        check(len(folds) == 4 and all(f["nTrain"] == 2*N*sum(1 for r in rows if r[0] != i)
                                      for i, f in enumerate(folds)), "Unexpected training size")
        value = assess(rows, m, folds)
        check(dict(folds=folds, **value) == item, "Held-out routing changed")
        predicted.append(value)
    crosscheck(predicted, result)


def main():
    cli = ArgumentParser(description=__doc__)
    cli.add_argument("--input", type=Path, default=Path("outputs"))
    mode = cli.add_mutually_exclusive_group(required=True)
    mode.add_argument("--check", action="store_true", help="No NumPy or refit required")
    mode.add_argument("--refit", action="store_true", help="Compare a fresh fit byte for byte")
    mode.add_argument("--out", type=Path, help="Write both files in a new folder")
    args = cli.parse_args()
    if args.check:
        verify(args.input)
        print("All held-out routes, scores, controls and counts agree")
    else:
        files_out = build(args.input)
        if args.refit:
            for name, data in files_out.items():
                check(data == (args.input/name).read_bytes(), "Different learned file "+name)
            print("Exact refit matches both files")
        else:
            args.out.mkdir(exist_ok=False, parents=True)
            for name, data in files_out.items():
                (args.out/name).write_bytes(data)


if __name__ == "__main__":
    main()
