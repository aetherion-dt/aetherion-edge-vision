"""Run node research/world.cjs first. Requires trackeval 1.3.0."""

import json
from pathlib import Path
import numpy as np
from trackeval.metrics import HOTA, Identity
from trackeval.datasets._base_dataset import _BaseDataset

frames = json.loads(Path("work/v1/world.json").read_text())


def evaluate(index):
    data = {}
    for tag, rows in [
        ("gt", [r["truth"] for r in frames]),
        ("tracker", [r["tracks"][index] for r in frames]),
    ]:
        ids = sorted({b[0] for row in rows for b in row})
        data[tag + "_ids"] = [
            np.array([ids.index(b[0]) for b in row], dtype=int) for row in rows
        ]
        data["num_" + tag + "_ids"] = len(ids)
        data["num_" + tag + "_dets"] = sum(map(len, rows))
    data["num_timesteps"] = len(frames)
    data["similarity_scores"] = [
        _BaseDataset._calculate_box_ious(
            np.array(f["truth"])[:, 1:],
            np.array(f["tracks"][index])[:, 1:],
            box_format="x0y0x1y1",
        )
        for f in frames
    ]
    return dict(
        HOTA=float(HOTA().eval_sequence(data)["HOTA"].mean()),
        IDF1=float(Identity({"PRINT_CONFIG": False}).eval_sequence(data)["IDF1"]),
    )


scores = list(map(evaluate, range(2)))
print(scores)
Path("outputs/world.json").write_text(
    json.dumps(dict(frames=frames, scores=scores), separators=(",", ":")) + "\n"
)
