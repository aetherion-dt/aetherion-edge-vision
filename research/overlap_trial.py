"""Exploratory ToCaDa overlap windows. Run python -m research.overlap_trial from
the repository root with the two verified campus clips, annotations and local
aerial weights. Requires Python 3.11+, OpenCV, ONNX Runtime, NumPy and Node.
Keep reference keys and tracker IDs in memory only. Never join camera views.
"""

import collections
import hashlib
import json
import subprocess
from pathlib import Path
from zipfile import ZipFile

import cv2

from research.aerial_trial import PLAN, Detector, model_path


def labels(c):
    o = json.loads(
        ZipFile("work/campus-v2/Scenario2VideoAnnotations.zip").read(
            f"annot_scenario2/bboxF2C{c}.json"
        )
    )["visualObj"]
    a = collections.defaultdict(dict)
    for i, x in enumerate(o):
        if x["category"].lower() == "human":
            for r in x["tbbox"]:
                b = [2 * r["bbox"][k] for k in ["left", "top", "right", "bot"]]
                if b[2] > b[0] and b[3] > b[1]:
                    a[r["time"]][i] = (b, r["fully_visible"])
    return a


def iou(b, c):
    x, y, r, d = b
    u, v, a, h = c
    w = max(0, min(r, a) - max(x, u)) * max(0, min(d, h) - max(y, v))
    return w / ((r - x) * (d - y) + (a - u) * (h - v) - w)


def main():
    root = Path("work/campus-v2")
    pins = json.loads(Path("research/two-view-inputs.json").read_text())

    def check(path, expected):
        with open(path, "rb") as f:
            if hashlib.file_digest(f, "sha256").hexdigest() != expected:
                raise ValueError("Input checksum mismatch")

    check(root / "Scenario2VideoAnnotations.zip", pins["annotationsSHA256"])
    out = {}
    for cam, center in [(17, 97), (24, 182)]:
        path = root / f"F2C{cam}.mp4"
        check(path, pins["videos"][str(cam)]["sha256"])
        q = labels(cam)
        cap = cv2.VideoCapture(str(path))
        if cap.get(5) != 30:
            raise ValueError("Unexpected FPS")
        start = center - 5
        cap.set(1, start * 30)
        ims = []
        for i in range(301):
            if not cap.grab():
                raise ValueError("Short clip")
            if i % 6 == 0:
                ims.append(cap.retrieve()[1])
        cap.release()
        for spec in PLAN["models"][1:]:
            model = Detector(spec, model_path(spec))
            boxes = [
                [[float(s), *map(float, b)] for s, b in model.predict(im, "full")[0]]
                for im in ims
            ]
            results = json.loads(
                subprocess.check_output(
                    ["node", "research/overlap_link.cjs"],
                    input=json.dumps(boxes).encode(),
                )
            )
            common = {}

            for mode, run in results.items():
                pairset = {}
                past, before = {}, {}
                totals = collections.Counter(
                    reference=0, paired=0, kept=0, changed=0, elsewhere=0
                )
                for i, rows in enumerate(run):
                    if i % 5:
                        continue
                    t = start + i // 5
                    refs = {j: b for j, (b, f) in q[t].items() if f}
                    hit = {}
                    for ident, score, *box in sorted(rows, key=lambda r: -r[1]):
                        ov, j = max(
                            [(iou(b, box), j) for j, b in refs.items() if j not in hit],
                            default=(0, None),
                        )
                        if ov >= 0.5:
                            hit[j] = ident

                    if i:
                        totals["reference"] += len(refs.keys() & past.keys())
                        for j in hit.keys() & before.keys():
                            pairset[(t, j)] = before[j] == hit[j]
                            totals["paired"] += 1
                            if before[j] == hit[j]:
                                totals["kept"] += 1
                            else:
                                totals["changed"] += 1
                                totals["elsewhere"] += int(before[j] in hit.values())

                    past, before = refs, hit
                key = f"{cam}-{spec['name']}-{mode}"
                common[mode] = pairset
                out[key] = {"totals": totals}
            shared = set.intersection(*(set(g) for g in common.values()))
            for mode, lookup in common.items():
                out[f"{cam}-{spec['name']}-{mode}"]["matched_subset"] = [
                    sum(lookup[k] for k in shared),
                    len(shared),
                ]

    print(
        json.dumps(
            {
                "source": "https://doi.org/10.5281/zenodo.3697806",
                "version": "2.0.0",
                "license": "CC BY 4.0",
                "credit": "Malon et al., Toulouse Campus Surveillance Dataset",
                "scenario": 2,
                "windows": {"17": [92, 102], "24": [177, 187]},
                "selection": "Ten seconds centered on the largest pairwise human annotation IoU at an integer second per view. Selected development examples, not a test set.",
                "input": "Full frame at 5 Hz, including both endpoints. One stream per view and model. No artificial gaps. Modes share identical detections.",
                "evaluation": "Each whole second, match outputs in descending score order to unused fully visible human boxes at IoU >= 0.50. Count adjacent seconds per reference. Counts are correlated.",
                "fields": {
                    "reference": "eligible pairs",
                    "paired": "matched at both endpoints",
                    "kept": "same number at both endpoints",
                    "changed": "different numbers",
                    "elsewhere": "changed and previous number assigned to another match at the later endpoint",
                    "matched_subset": "[kept, total] on the intersection of paired references across all modes for this model and view",
                },
                "limits": "Endpoint agreement cannot prove uninterrupted tracking. Overlapping boxes can cause ambiguous reference assignments. No identity inference.",
                "results": out,
            },
            indent=2,
        )
    )


if __name__ == "__main__":
    main()
