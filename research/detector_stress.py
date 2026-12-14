"""Re-score the published holdout under controlled image changes. No image output."""

from pathlib import Path
from argparse import ArgumentParser
import json

import numpy as np
import cv2
import onnxruntime as ort

from detector_trial import RT, RT_SHA, SHA, CACHE, infer, score, session, digest
from detector_holdout import cohort, select

PLAN_PATH = Path("research/stress-plan.json")
PLAN = json.loads(PLAN_PATH.read_bytes())
KEYS = [v["key"] for v in PLAN["variants"]]


def change(image, key):
    if key not in KEYS:
        raise ValueError(key)
    h, w = image.shape[:2]
    if key in ("half", "half-jpeg"):
        image = cv2.resize(image, (w // 2, h // 2), interpolation=cv2.INTER_AREA)
    if key in ("jpeg", "half-jpeg"):
        ok, buf = cv2.imencode(".jpg", image, [cv2.IMWRITE_JPEG_QUALITY, 30])
        if not ok:
            raise ValueError("JPEG encoding failed")
        image = cv2.imdecode(buf, cv2.IMREAD_COLOR)
    if image.shape[:2] != (h, w):
        image = cv2.resize(image, (w, h), interpolation=cv2.INTER_LINEAR)
    return image


def summarize(rows, reference):
    conf = PLAN["uncertainty"]
    n = len(rows)
    if n != 300 or n != len(reference["rows"]):
        raise ValueError("Expected the complete locked sample")
    counts = np.array([r[1] for r in rows], dtype=np.int64)
    small = np.array([r[2] for r in reference["rows"]], dtype=np.int64)
    draws = np.random.default_rng(conf["seed"]).integers(0, n, (conf["draws"], n))
    denominators = small[draws].sum(1)
    result = []
    for k, key in enumerate(KEYS):
        cells = []
        for j in range(len(PLAN["policies"])):
            tp, fp, hits = map(int, counts[:, k, j, :].sum(0))
            diff = counts[:, k, j, :] - counts[:, 0, j, :]
            delta = diff[draws].sum(1)
            intervals = (
                np.percentile(
                    np.column_stack([delta[:, 2] * 100 / denominators, delta[:, 1]]),
                    conf["percentiles"],
                    axis=0,
                )
                .T.round(2)
                .tolist()
            )
            cells.append(
                dict(
                    counts=[tp, fp, hits],
                    recall=round(100 * hits / int(small.sum()), 2),
                    deltaPP=round(100 * int(diff[:, 2].sum()) / int(small.sum()), 2),
                    deltaFP=int(diff[:, 1].sum()),
                    deltaPPCI=intervals[0],
                    deltaFPCI=intervals[1],
                )
            )
        result.append(dict(key=key, cells=cells))
    return result


def posthoc(rows, reference):
    """After observing the results, check the difference in losses at locked cutoffs."""
    conf = PLAN["uncertainty"]
    small = np.asarray([r[2] for r in reference["rows"]], dtype=np.int64)
    draws = np.random.default_rng(conf["seed"]).integers(
        0, len(rows), (conf["draws"], len(rows))
    )
    denominators = small[draws].sum(1)
    counts = np.array([r[1] for r in rows], dtype=np.int64)
    contrast = counts[:, :, 1, 2] - counts[:, :, 0, 2]

    def estimate(d):
        return dict(
            pp=round(100 * int(d.sum()) / int(small.sum()), 2),
            interval=np.percentile(
                100 * d[draws].sum(1) / denominators, conf["percentiles"]
            )
            .round(2)
            .tolist(),
        )

    return dict(
        description="Exploratory after seeing measurements. RT 0.51 minus YOLO 0.35, small recall in percentage points. Interaction subtracts original contrast per image.",
        paired=[
            dict(
                key=key,
                contrast=estimate(contrast[:, i]),
                interaction=estimate(contrast[:, i] - contrast[:, 0]),
            )
            for i, key in enumerate(KEYS)
        ],
    )


def run(output):
    cv2.setNumThreads(1)
    reference_path = Path(PLAN["reference"])
    ref = json.loads(reference_path.read_bytes())
    if (
        KEYS != ["original", "half", "jpeg", "half-jpeg", "swap"]
        or len(ref["rows"]) != 300
    ):
        raise ValueError("Unexpected design")
    paths = [CACHE / "26s.onnx", RT]
    if [digest(p) for p in paths] != [SHA, RT_SHA] or ref["weights"] != [SHA, RT_SHA]:
        raise ValueError("Unexpected detector graphs")
    cut = [p[1] for p in PLAN["policies"]]
    if cut != ref["calibration"]["thresholds"] + [0.35]:
        raise ValueError("Use original cutoffs")
    data = select(cohort())
    if len(data) != len(ref["rows"]):
        raise ValueError("Changed sample size")
    nets = [session(p) for p in paths]
    rows = []
    for i, ((meta, anns), truth) in enumerate(zip(data, ref["rows"])):
        path = CACHE / meta["file_name"]
        if (meta["id"], digest(path)) != (truth[0], truth[4]):
            raise ValueError("Changed or missing photo")
        if [len(anns), sum(a["bbox"][2] * a["bbox"][3] < 1024 for a in anns)] != truth[
            1:3
        ]:
            raise ValueError("Changed annotation counts")
        pixels = cv2.imread(str(path))
        if pixels.shape[:2] != (meta["height"], meta["width"]):
            raise ValueError("Incorrect resolution")
        sample = []
        for key in KEYS:
            frame = change(pixels, key)
            raw = [
                infer(net, frame, j == 1, swap_geometry=key == "swap")
                for j, net in enumerate(nets)
            ]
            values = [
                score(raw[0], meta, anns, cut[:1])[0],
                *score(raw[1], meta, anns, cut[1:]),
            ]
            if key == "original" and values != truth[3]:
                raise ValueError(f"Baseline changed at image {truth[0]}")
            sample.append(values)
        rows.append([truth[0], sample])
        if not (i + 1) % 25:
            print(f"{i + 1}/{len(data)}", flush=True)
    summary = summarize(rows, ref)
    for row in summary:
        print(
            row["key"],
            [(c["counts"], c["deltaPP"], c["deltaFP"]) for c in row["cells"]],
        )
    report = dict(
        referenceSHA=digest(reference_path),
        planSHA=digest(PLAN_PATH),
        weights=ref["weights"],
        policies=PLAN["policies"],
        truth=ref["truth"],
        opencv=cv2.__version__,
        ort=ort.__version__,
        numpy=np.__version__,
        uncertainty=PLAN["uncertainty"],
        summary=summary,
        posthoc=posthoc(rows, ref),
        format=["image_id", "[variant][policy][TP,FP,smallTP]"],
        rows=rows,
    )
    output.write_text(json.dumps(report, separators=(",", ":")) + "\n")


if __name__ == "__main__":
    parser = ArgumentParser(description=__doc__)
    parser.add_argument("--output", type=Path, default=RT.parent / "stress.json")
    run(parser.parse_args().output)
