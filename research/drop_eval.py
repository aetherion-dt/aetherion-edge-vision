"""Paired clip evaluation, GMDCSA-24 subjects 2–4, ADL/Fall 09–12."""

from pathlib import Path
import json, sys
import numpy as np
import onnxruntime as ort
from locked import ROOT, tensor, sha, manifest


def descent(samples, step, mask):
    """Require a fast shoulder descent, lowered pelvis and two consecutive low poses."""
    past = []
    for j in range(0, len(samples), step):
        sample = samples[j]
        if sample is None:
            past.clear()
            continue
        p = np.asarray(sample)[[0, 1, 6, 7]]
        if (p[:, 2] < 0.3).any() or (p[:, 1] >= 1 - mask).any():
            past.clear()
            continue
        shoulder, hip = p[:2, :2].mean(0), p[2:, :2].mean(0)
        dx, dy = (hip - shoulder) * [16 / 9, 1]
        past = [a for a in past if j - a[0] <= 7]
        if past:
            for _, sy, hy, height, upright in past[:-1]:
                if not upright:
                    continue
                if all(
                    y - sy >= 0.85 * height
                    and h - hy >= 0.25 * height
                    and abs(h - y) <= 0.65 * height
                    for y, h in [(past[-1][1], past[-1][2]), (shoulder[1], hip[1])]
                ):
                    return True
        past.append((j, shoulder[1], hip[1], dy, dy > max(0.06, abs(dx))))
    return False


def run():
    keys = [(s, k, i) for s in (2, 3, 4) for k in ("ADL", "Fall") for i in range(9, 13)]
    if "--extract" in sys.argv:
        import cohort

        cohort.net = cohort.model("multi", [0])
        for key in keys:
            cohort.extract(key)
    old = json.loads(Path("outputs/locked.json").read_text())
    seen = {
        r["sha256"]
        for r in old["train"]
        + old["test"]
        + json.loads(Path("outputs/extension.json").read_text())["test"]
    }
    weights = (ROOT / "tcn.onnx").read_bytes()
    assert sha(weights) == old["hashes"]["tcn"]
    net = ort.InferenceSession(weights, providers=["CPUExecutionProvider"])
    rows = []
    for s, k, i in keys:
        name = f"{s}-{k}-{i:02}"
        r = json.loads((ROOT / (name + ".json")).read_text())
        assert (r["id"], r["subject"], r["label"]) == (name, s, int(k == "Fall"))
        assert r["sha256"] not in seen and r["samples"]
        seen.add(r["sha256"])
        rows.append(r)
    results = []
    for step, mask in [(1, 0), (2, 0), (1, 0.2), (2, 0.2)]:
        predictions = []
        for row in rows:
            x, rule = tensor(row, step, mask)
            valid = x[0, 37].numpy() > 0
            if valid.sum() < 3:
                predictions.append([None] * 3)
                continue
            logits = net.run(None, {"pose": x.numpy()})[0][0, valid]
            predictions.append(
                [
                    bool(np.sort(logits)[-3:].mean() >= 0),
                    bool(rule),
                    descent(row["samples"], step, mask),
                ]
            )
        results.append(dict(hz=5 / step, mask=mask, predictions=predictions))
    Path("outputs/drop-eval.json").write_text(
        json.dumps(
            dict(
                tcn=sha(weights),
                models=["TCN", "Rule", "Descent"],
                test=manifest(rows),
                conditions=results,
            ),
            indent=2,
        )
        + "\n"
    )


if __name__ == "__main__":
    run()
