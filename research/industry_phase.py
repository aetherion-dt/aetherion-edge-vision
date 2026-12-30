"""Train causal cable-handling phase estimators and export a browser replay."""

import argparse
import json
from pathlib import Path

import numpy as np
import pyarrow.parquet as pq
import sklearn
from sklearn.ensemble import RandomForestClassifier
from sklearn.tree import DecisionTreeClassifier

LABEL = "paddy.subtask_index"
STATE = ("observation.eef_pose.left", "observation.eef_pose.right", "observation.state")
CLASSES = ("pick", "handover", "sort")
NAMES = ["leftX", "leftY", "leftZ", "rightX", "rightY", "rightZ", "leftOpen", "rightOpen"]
LAG = 15
SEED = 42


def metadata(root):
    columns = [
        "episode_index",
        "paddy/episode_uuid",
        "data/chunk_index",
        "data/file_index",
        "length",
    ]
    items = {}
    for path in sorted((root / "meta/episodes").rglob("*.parquet")):
        for row in pq.read_table(path, columns=columns).to_pylist():
            idx = row["episode_index"]
            uuid = row["paddy/episode_uuid"]
            if not uuid or idx in items:
                raise ValueError("Missing identifier or repeated episode")
            file = (
                root
                / "data"
                / f"chunk-{row['data/chunk_index']:03d}"
                / f"file-{row['data/file_index']:03d}.parquet"
            )
            items[idx] = (uuid, file, row["length"])
    if len({item[0] for item in items.values()}) != len(items):
        raise ValueError("Repeated episode UUID")
    return items


def split(sample, full):
    by_uuid = {item[0]: i for i, item in sample.items()}
    excluded = [by_uuid[full[i][0]] for i in sorted(full)]
    if (
        sorted(sample) != list(range(25))
        or sorted(full) != list(range(4))
        or excluded != [10, 13, 14, 17]
    ):
        raise ValueError("Unexpected dataset overlap")
    for i, expected in enumerate((1147, 983, 1123, 890)):
        if full[i][2] != expected:
            raise ValueError("Unexpected full recording length")
    # UUID, not row count: sample 14 includes more rows than full 2.
    return sorted(set(sample) - set(excluded)), excluded


def features(left, right, state):
    """Current millimetres and gripper thousandths, then signed trailing deltas."""
    current = np.column_stack((left[:, :3], right[:, :3], state[:, [7, 15]]))
    if not np.isfinite(current).all():
        raise ValueError("Missing state")
    current = np.rint(current * 1000).astype(np.int32)
    previous = current[np.maximum(0, np.arange(len(current)) - LAG)]
    return np.column_stack((current, current - previous))


def load(meta, i):
    _, path, length = meta[i]
    table = pq.read_table(path, columns=[*STATE, LABEL, "episode_index", "frame_index"])
    # Assert alignment; never use either index as a predictor.
    if (
        len(table) != length
        or not np.all(table["episode_index"].to_numpy() == i)
        or not np.array_equal(table["frame_index"].to_numpy(), np.arange(length))
    ):
        raise ValueError("Unexpected source row order")
    x = features(*(np.asarray(table[key].to_pylist(), dtype=float) for key in STATE))
    y = table[LABEL].to_numpy()
    if not np.isin(y, [-1, 0, 1, 2]).all():
        raise ValueError("Unknown phase")
    return x, y


def train(records):
    x, y = (np.concatenate(arrays) for arrays in zip(*records))
    x, y = x[y >= 0], y[y >= 0]
    options = {"random_state": SEED, "class_weight": "balanced", "min_samples_leaf": 30}
    baseline = DecisionTreeClassifier(max_depth=3, **options).fit(x[:, 6:8], y)
    model = RandomForestClassifier(
        n_estimators=15, max_depth=6, max_features="sqrt", n_jobs=1, **options
    ).fit(x, y)
    if not np.array_equal(model.classes_, np.arange(3)):
        raise ValueError("Missing training phase")
    return baseline, model


def metrics(matrix):
    m = np.array(matrix, dtype=int)
    rows = m.sum(axis=1)
    return {
        "confusion": m.tolist(),
        "n": int(m.sum()),
        "accuracy": round(float(m.trace() / m.sum()), 6),
        "balancedAccuracy": round(float(np.mean(m.diagonal()[rows > 0] / rows[rows > 0])), 6),
    }


def compare(y, baseline, prediction):
    def score(p):
        selected = y >= 0
        m = np.zeros((3, 3), dtype=int)
        np.add.at(m, (y[selected], p[selected]), 1)
        return metrics(m)

    return {"unmarked": int(sum(y < 0)), "baseline": score(baseline), "model": score(prediction)}


def pool(parts):
    return dict(
        unmarked=sum(p["unmarked"] for p in parts),
        **{
            k: metrics(np.sum([p[k]["confusion"] for p in parts], axis=0))
            for k in ("baseline", "model")
        },
    )


def export_tree(estimator):
    tree = estimator.tree_
    nodes = []
    for i, left in enumerate(tree.children_left):
        if left < 0:
            value = tree.value[i, 0]
            nodes.append((value / value.sum()).tolist())
        else:
            nodes.append(
                [
                    int(tree.feature[i]),
                    float(tree.threshold[i]),
                    int(left),
                    int(tree.children_right[i]),
                ]
            )
    return nodes


def replay(forest, x):
    """Same split, class order and tie handling as a JS array traversal."""
    probs = np.zeros((len(x), 3))
    for tree in forest:
        for i, row in enumerate(x):
            node = tree[0]
            while len(node) == 4:
                f, threshold, left, right = node
                node = tree[left if row[f] <= threshold else right]
            probs[i] += node
    return probs / len(forest)


def build(sample_root, full_root):
    sample, full = metadata(sample_root), metadata(full_root)
    ids, excluded = split(sample, full)
    records = {i: load(sample, i) for i in ids}
    folds = []
    for held in ids:
        baseline, model = train([records[i] for i in ids if i != held])
        x, y = records[held]
        result = compare(y, baseline.predict(x[:, 6:8]), model.predict(x))
        folds.append(dict(sample=held, **result))
    baseline, model = train(list(records.values()))
    trees = [export_tree(t) for t in model.estimators_]
    episodes = []
    # No full observations or labels are read until both estimators are frozen.
    for i in sorted(full):
        x, y = load(full, i)
        probabilities = replay(trees, x)
        np.testing.assert_allclose(probabilities, model.predict_proba(x), rtol=0, atol=1e-12)
        predicted = probabilities.argmax(axis=1)
        np.testing.assert_array_equal(predicted, model.predict(x))
        base = baseline.predict(x[:, 6:8])
        report = compare(y, base, predicted)
        ordered = np.sort(probabilities, axis=1)
        rows = [
            [int(label), int(p), round(float(s[-1]), 5), round(float(s[-1] - s[-2]), 5), int(b)]
            for label, p, s, b in zip(y, predicted, ordered, base)
        ]
        episodes.append(dict(full=i, sample=excluded[i], rows=rows, inputs=x.tolist(), **report))
    return {
        "source": {
            "credit": "Paddy Data",
            "license": "CC BY 4.0",
            "licenseUrl": "https://creativecommons.org/licenses/by/4.0/",
            "datasets": [
                "PaddyDataCollection/cable_sorting_sample",
                "PaddyDataCollection/cable_sorting_sample_full",
            ],
            "changes": "Quantized state, trailing differences, phase estimates and metrics.",
        },
        "classes": CLASSES,
        "rowFields": ["operator", "prediction", "score", "margin", "baseline"],
        "features": NAMES + ["delta" + name[0].upper() + name[1:] for name in NAMES],
        "lagRows": LAG,
        "sampleTrain": ids,
        "excludedSample": excluded,
        "cv": dict(folds=folds, **pool(folds)),
        "heldOut": pool(episodes),
        "episodes": episodes,
        "model": {
            "kind": "RandomForestClassifier",
            "trees": trees,
            "seed": SEED,
            "maxDepth": 6,
            "minLeaf": 30,
            "classWeight": "balanced",
            "baseline": "Depth 3 balanced decision tree on both current gripper openings.",
            "sklearn": sklearn.__version__,
        },
        "notes": [
            "Full episode rows and inputs align to original zero-based frame indices. Each arm uses its own base frame. XYZ in mm; opening in thousandths. Deltas subtract the row 15 steps back, clamped to the first observation.",
            "Start at node 0. Branch [feature, threshold, left, right] goes left for <=. Leaves are three class scores. Average leaves over trees; first maximum wins. Score is the maximum, margin its gap to second place. Neither is calibrated.",
            "Operator -1 rows are predicted but excluded from fitting and scoring. Confusion rows are operator phases, columns predictions. Balanced accuracy averages recall over supported classes. Aggregate scores pool counts, not fold averages.",
            "Leave one training episode out per fold. Four UUID-matched full episodes are reserved for evaluation. One operator and session; adjacent rows are correlated. Operator marks may be delayed or corrected.",
            "Phase estimates do not establish successful grasp, cable position, failure, cause or safety.",
        ],
    }


if __name__ == "__main__":
    parser = argparse.ArgumentParser()
    parser.add_argument("sample", type=Path)
    parser.add_argument("full", type=Path)
    parser.add_argument("output", type=Path)
    args = parser.parse_args()
    payload = build(args.sample, args.full)
    args.output.write_text(
        json.dumps(payload, separators=(",", ":"), allow_nan=False) + "\n", encoding="utf-8"
    )
