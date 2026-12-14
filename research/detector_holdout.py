"""Lock the FP budget on the 300-image development slice, then evaluate unseen IDs."""

from collections import defaultdict
from concurrent.futures import ThreadPoolExecutor
from hashlib import sha256
import argparse
import json
from pathlib import Path

import cv2
import numpy as np

from detector_trial import (
    CACHE,
    RT,
    RT_SHA,
    SHA,
    URL,
    cohort,
    digest,
    download,
    infer,
    photo,
    score,
    session,
)
from compare_data import dataset
from distant import distant

CUTS = [i / 100 for i in range(25, 86)]
BASE = 0.35


def select(entries):
    removed = {x["id"] for x, _ in dataset() + distant() + entries}
    raw = json.loads((CACHE / "val.json").read_bytes())
    groups = defaultdict(list)
    for a in raw["annotations"]:
        if a["category_id"] == 1:
            groups[a["image_id"]].append(a)
    pos, neg = [], []

    def rank(im):
        return sha256(f"ev-holdout-1/{im['id']}".encode()).digest()

    for im in sorted(raw["images"], key=rank):
        anns = groups[im["id"]]
        if im["id"] in removed or any(a["iscrowd"] for a in anns):
            continue
        if not anns:
            neg.append((im, anns))
        elif any(a["bbox"][2] * a["bbox"][3] < 1024 for a in anns):
            pos.append((im, anns))
    result = pos[:240] + neg[:60]
    assert len(result) == 300 and len(pos[:240]) == 240
    return sorted(result, key=lambda row: rank(row[0]))


def calibrate(entries, previous):
    budget = next(
        row["counts"][0][1]
        for row in previous["summary"]["thresholds"]
        if row["threshold"] == BASE
    )
    rt = session(RT)
    table = np.zeros((len(CUTS), 3), dtype=int)
    for j, (im, anns) in enumerate(entries):
        path = photo((im, anns))
        if (im["id"], digest(path)) != (previous["rows"][j][0], previous["rows"][j][5]):
            raise ValueError(f"Changed development input at {j}")
        pred = infer(rt, cv2.imread(str(path)), True)
        table += np.asarray(score(pred, im, anns, CUTS))
    threshold = next(c for c, (_, fp, _) in zip(CUTS, table) if fp <= budget)
    return dict(
        fpLimit=budget, cuts=CUTS, counts=table.tolist(), thresholds=[BASE, threshold]
    )


def run(development, output):
    cv2.setNumThreads(1)
    prev = json.loads(development.read_bytes())
    if digest(RT) != RT_SHA or prev["weights"] != [SHA, RT_SHA]:
        raise ValueError("Different detector graphs")
    entries = cohort()
    fresh = select(entries)
    # No held-out predictions are accessed until after this rule has been fixed.
    chosen = calibrate(entries, prev)
    print(
        "Locked cutoffs", chosen["thresholds"], "FP cap", chosen["fpLimit"], flush=True
    )
    (RT.parent / "calibration.json").write_text(json.dumps(chosen))
    with ThreadPoolExecutor(4) as pool:
        files = list(pool.map(photo, fresh))
    nets = [session(download(URL, CACHE / "26s.onnx", SHA)), session(RT)]
    rows = []
    old_hashes = {r[5] for r in prev["rows"]}
    for j, ((im, anns), path) in enumerate(zip(fresh, files)):
        image = cv2.imread(str(path))
        assert image.shape[:2] == (im["height"], im["width"])
        file_hash = digest(path)
        assert file_hash not in old_hashes
        old_hashes.add(file_hash)
        raw = [infer(net, image, i == 1) for i, net in enumerate(nets)]
        # First cell is the fixed baseline, second the calibrated alternative,
        # third the uncalibrated alternative on exactly the same held-out images.
        counts = [
            score(raw[0], im, anns, [BASE])[0],
            *score(raw[1], im, anns, [chosen["thresholds"][1], BASE]),
        ]
        rows.append(
            [
                im["id"],
                len(anns),
                sum(a["bbox"][2] * a["bbox"][3] < 1024 for a in anns),
                counts,
                file_hash,
            ]
        )
        if not (j + 1) % 50:
            print(j + 1, flush=True)
    truth = np.array([r[1:3] for r in rows])
    counts = np.array([r[3] for r in rows])
    boot = np.random.default_rng(2601).integers(0, len(rows), (5000, len(rows)))
    diff = counts[:, 1] - counts[:, 0]
    draws = diff[boot].sum(1)
    recall = 100 * draws[:, 2] / truth[boot, 1].sum(1)
    report = dict(
        calibration=chosen,
        weights=prev["weights"],
        columns=["YOLO26s", "RT-DETRv4-S calibrated", "RT-DETRv4-S 0.35"],
        sample="COCO val2017, separate image IDs and SHA-256, not a new dataset",
        seed=2601,
        bootstrap=5000,
        truth=truth.sum(0).tolist(),
        counts=counts.sum(0).tolist(),
        smallRecallDeltaCI=np.percentile(recall, [2.5, 97.5]).round(2).tolist(),
        fpDeltaCI=np.percentile(draws[:, 1], [2.5, 97.5]).round(2).tolist(),
    )
    print({k: v for k, v in report.items() if k not in ("calibration", "weights")})
    report["rows"] = rows
    output.write_text(json.dumps(report, separators=(",", ":")) + "\n")


if __name__ == "__main__":
    parser = argparse.ArgumentParser(description=__doc__)
    parser.add_argument(
        "--development", type=Path, default=Path("outputs/detector-trial.json")
    )
    parser.add_argument("--output", type=Path, default=RT.parent / "held-out.json")
    args = parser.parse_args()
    run(args.development, args.output)
