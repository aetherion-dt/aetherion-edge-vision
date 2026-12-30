"""Out-of-fold review ranking for ARMBench Stow Success Prediction.

This is a retrospective experiment on the documented initial fields. No
pixels after the attempt, strategy outcomes or operator labels enter X.
The release does not identify physical bins or guarantee feature timing.
"""

import argparse
from pathlib import Path

import cv2
import numpy as np
import pyarrow.parquet as pq
from sklearn.ensemble import HistGradientBoostingClassifier
from sklearn.metrics import average_precision_score, brier_score_loss, roc_auc_score
from sklearn.model_selection import GroupKFold
from threadpoolctl import threadpool_limits

FIELDS = [
    "binWidth",
    "binHeight",
    "binDepth",
    "itemWidthPerception",
    "itemHeightPerception",
    "itemLengthPerception",
    "weightKg",
    "numItems",
    "isEdge",
    "binGauPerception",
    "gluScore",
    "gcuScore",
]
PREFIX = "match_risk_features.initial."


def inputs(table):
    x = np.column_stack([table[PREFIX + k].to_numpy().astype(float) for k in FIELDS])
    assert np.isfinite(x).all() and (x[:, :6] > 0).all()
    # Dimension-only split. Two identical bin sizes cannot appear in both sets.
    widths = np.rint(x[:, :3] * 1000).astype(int)
    group = np.unique(widths, axis=0, return_inverse=True)[1]
    assert len(np.unique(group)) == 25
    ratios = x[:, 3:6] / x[:, 0:3]
    design = np.column_stack([x, ratios])
    failed = (~table["computed_success"].to_numpy()).astype(np.int8)
    return x, design, group, failed


def predict(table):
    x, design, group, failed = inputs(table)
    output = np.full(len(table), np.nan)
    folds = np.zeros(len(table), dtype=int)
    split = GroupKFold(n_splits=5)
    with threadpool_limits(limits=1):
        for k, (fit, test) in enumerate(split.split(design, failed, group), 1):
            assert not set(group[fit]) & set(group[test])
            model = HistGradientBoostingClassifier(
                learning_rate=0.07,
                max_iter=145,
                max_leaf_nodes=15,
                min_samples_leaf=90,
                l2_regularization=4,
                early_stopping=False,
                random_state=11,
            )
            model.fit(design[fit], failed[fit])
            assert np.isnan(output[test]).all()
            output[test] = model.predict_proba(design[test])[:, 1]
            folds[test] = k
            print(
                "Fold",
                k,
                len(test),
                "AP",
                round(average_precision_score(failed[test], output[test]), 4),
                flush=True,
            )
    assert np.isfinite(output).all() and folds.min() == 1
    rank = np.argsort(-output, kind="stable")
    return x, output, rank, failed, folds


def summary(output, rank, failed):
    total = len(output)
    assert total == 72652 and int(failed.sum()) == 10219
    print(
        "AUC",
        roc_auc_score(failed, output),
        "AP",
        average_precision_score(failed, output),
        "Brier",
        brier_score_loss(failed, output),
    )
    counts = np.cumsum(failed[rank])
    curve = [int(counts[round(total * b / 100) - 1]) for b in range(1, 101)]
    for i in (1, 5, 10, 20, 50, 100):
        print(i, "%", round(total * i / 100), "inspected", curve[i - 1], "failures")
    return {"total": total, "failed": int(failed.sum()), "hits": curve}


CASES = {
    "tin": "run_99dc956182",
    "box": "run_222c4476cb",
    "strap": "run_0b6272cb0a",
    "crowd": "run_f82eb96ac7",
}


def letterbox(image):
    h, w = image.shape[:2]
    scale = min(640 / w, 480 / h)
    a, b = round(scale * w), round(scale * h)
    out = np.full((480, 640, 3), [31, 19, 9], dtype=np.uint8)
    left, top = (640 - a) // 2, (480 - b) // 2
    out[top : top + b, left : left + a] = cv2.resize(
        image, (a, b), interpolation=cv2.INTER_AREA if scale < 1 else cv2.INTER_LINEAR
    )
    return out


def captures(root, name):
    def read(camera):
        image = cv2.imread(str(root / camera / (name + ".jpg")))
        assert image is not None
        return image

    # Secondary view is a single earlier observation of the incoming item.
    incoming = read("induct")
    assert incoming.shape == (1024, 1224, 3)
    item = cv2.resize(
        incoming[60:700, 354:994], (380, 380), interpolation=cv2.INTER_AREA
    )
    for i, phase in enumerate(("pre", "mid", "post")):
        yield {"f": i}, letterbox(read("primary_pedestal_" + phase)), item, None


def build(root, output):
    from frames import pack

    table = pq.read_table(root / "tabular/tabular_data.parquet")
    ids = table["run_id"].to_pylist()
    assert len(set(ids)) == len(table)
    x, score, order, failed, fold = predict(table)
    chart = summary(score, order, failed)
    rank = np.argsort(order) + 1
    for key, name in CASES.items():
        i = ids.index(name)
        labels = [
            k.split(".")[-1]
            for k in table.column_names
            if k.startswith("semantic_summary.operatorAnnotation.")
            and k != "semantic_summary.operatorAnnotation.etiquetteViolations"
            and table[k][i].as_py()
        ]
        meta = {
            "key": key,
            "source": "Stow",
            "trial": name,
            "illustrative": True,
            "stride": 1,
            "budget": chart,
            "rank": int(rank[i]),
            "fold": int(fold[i]),
            "hz": 1,
            "labels": labels,
            "failed": bool(failed[i]),
            "risk": round(float(score[i]), 6),
            "inputs": np.rint(x[i, :6] * 1000).astype(int).tolist(),
        }
        pack(output / (key + ".bin"), meta, captures(root / "image", name))


if __name__ == "__main__":
    parser = argparse.ArgumentParser(description=__doc__)
    parser.add_argument("root", type=Path)
    parser.add_argument("output", type=Path)
    args = parser.parse_args()
    build(args.root, args.output)
