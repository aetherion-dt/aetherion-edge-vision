"""Audit paired Chrome workers and reuse the COCO scorer. No source pixels in the report."""

import argparse
import json
from pathlib import Path

import numpy as np

from detector_trial import CACHE, RT, cohort, digest, score
from detector_holdout import select

PLAN = Path("research/browser-input-plan.json")
WORKER = Path("dispatch-worker.js")


def load(path):
    return json.loads(path.read_bytes())


def evaluate(data, entries, reference, spec):
    if (
        data["reference"] != spec["sha256"]
        or data["weights"] != spec["modelSHA256"]
        or data["worker"] != digest(WORKER)
        or len(data["rows"]) != len(entries)
    ):
        raise ValueError("Incomplete run or changed inputs")
    rows = []
    for (meta, annotations), (image, sha, branches), ref in zip(
        entries, data["rows"], reference["rows"]
    ):
        if (
            image != meta["id"]
            or image != ref[0]
            or sha != ref[-1]
            or sha != digest(CACHE / meta["file_name"])
            or len(branches) != 2
        ):
            raise ValueError(f"Input check failed on {image}")
        groups = []
        for yolo, rt in branches:
            for box in yolo + rt:
                if not (
                    len(box) == 5
                    and 0 <= box[0] <= box[2] <= 1
                    and 0 <= box[1] <= box[3] <= 1
                    and 0.35 <= box[4] <= 1
                ):
                    raise ValueError(f"Bad box on {image}")
            groups.append(
                score(yolo, meta, annotations, [0.35])
                + score(rt, meta, annotations, [0.51, 0.35])
            )
        rows.append([image, *groups])
    return rows


def summarize(rows, ref, spec):
    a = np.array([r[1:] for r in rows], dtype=int)
    cpu = np.array([r[3] for r in ref["rows"]])
    totals = np.array([r[2] for r in ref["rows"]])
    rng = np.random.default_rng(spec["seed"])
    sample = rng.integers(0, len(rows), size=(spec["draws"], len(rows)))
    denom = totals[sample].sum(1)
    if np.any(denom == 0):
        raise ValueError("No small annotation in a draw")
    diff = a[:, 1] - a[:, 0]
    estimates = diff[sample].sum(1)
    records = []
    for i, name in enumerate(spec["policies"]):
        delta = diff[:, i]
        recall = estimates[:, i, 2] * 100 / denom
        fp = estimates[:, i, 1]
        records.append(
            {
                "policy": name,
                "viewport": a[:, 0, i].sum(0).tolist(),
                "source": a[:, 1, i].sum(0).tolist(),
                "changedImages": int(np.any(delta, axis=1).sum()),
                "changedVersusCPU": (a[:, :, i] != cpu[:, None, i])
                .any(2)
                .sum(0)
                .tolist(),
                "smallDeltaPP": round(100 * int(delta[:, 2].sum()) / int(totals.sum()), 2),
                "smallCI": np.percentile(recall, [2.5, 97.5]).round(2).tolist(),
                "fpDelta": int(delta[:, 1].sum()),
                "fpCI": np.percentile(fp, [2.5, 97.5]).round(2).tolist(),
            }
        )
    return records


def run(primary, repeat, output):
    spec = load(PLAN)
    ref_path = Path(spec["reference"])
    if digest(ref_path) != spec["sha256"]:
        raise ValueError("Unexpected baseline")
    ref = load(ref_path)
    entries = select(cohort())
    if len(entries) != spec["rows"] or len(ref["rows"]) != spec["rows"]:
        raise ValueError("Different set of evaluation images")
    run1 = load(primary)
    rows = evaluate(run1, entries, ref, spec)
    summary = summarize(rows, ref, spec)
    print(json.dumps(summary, ensure_ascii=False))
    if repeat is None:
        print("Preview only. An independent repeat is required to write the report.")
        return
    if primary.samefile(repeat):
        raise ValueError("Give two separate run files")
    run2 = load(repeat)
    again = evaluate(run2, entries, ref, spec)
    for key in ("chrome", "playwright", "weights", "worker"):
        if run1[key] != run2[key]:
            raise ValueError(f"Inconsistent {key}")
    changed = [a[0] for a, b in zip(rows, again) if a != b]
    report = {
        **{k: run1[k] for k in ("chrome", "playwright", "weights", "worker")},
        "plan": digest(PLAN),
        "reference": spec["sha256"],
        "provider": "ONNX Runtime Web 1.22.0 WASM",
        "truth": ref["truth"],
        "format": ["image_id", "viewport[policy][TP,FP,smallTP]", "source[policy][TP,FP,smallTP]"],
        "summary": summary,
        "differentCountsOnRepeat": changed,
        "runs": [digest(f) for f in (primary, repeat)],
        "rows": rows,
    }
    if changed:
        report["repeatRows"] = [r for r in again if r[0] in changed]
        report["repeatSummary"] = summarize(again, ref, spec)
    print("Images with count changes on repeat:", len(changed))
    output.write_text(json.dumps(report, separators=(",", ":")) + "\n")


if __name__ == "__main__":
    parser = argparse.ArgumentParser(description=__doc__)
    parser.add_argument("primary", type=Path)
    parser.add_argument("repeat", nargs="?", type=Path)
    parser.add_argument("--output", type=Path, default=RT.parent / "browser-inputs.json")
    args = parser.parse_args()
    run(args.primary, args.repeat, args.output)
