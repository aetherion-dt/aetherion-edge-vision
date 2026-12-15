"""Read the two local 5 Hz pose caches and verify their provenance.

No video, pose, filename or individual prediction is written to a report.
"""

from collections import Counter
from dataclasses import dataclass
from hashlib import sha256
import json
from pathlib import Path
import re
from urllib.parse import unquote

import numpy as np

ROOT = Path(__file__).resolve().parents[1]
PLAN_PATH = ROOT / "research/action-plan.json"
PLAN = json.loads(PLAN_PATH.read_bytes())


def require(ok, message):
    if not ok:
        raise ValueError(message)


def digest(path):
    return sha256(path.read_bytes()).hexdigest()


@dataclass(frozen=True)
class Clip:
    subject: int
    label: int
    samples: list


def cache_digest(records):
    h = sha256()
    for source, clip in records:
        encoded = json.dumps(clip.samples, separators=(",", ":"), allow_nan=False)
        h.update((source + " " + encoded + "\n").encode())
    return h.hexdigest()


def read_cache(root, name):
    require(name in {"cauca5", "catalogue", "temporal-trial"}, "Unknown inventory")
    folder = "research" if name == "cauca5" else "outputs"
    return json.loads((root / folder / (name + ".json")).read_bytes())


def sources(root=ROOT):
    pinned = PLAN["inputs"]
    for file, hexdigest in pinned["files"].items():
        require(digest(root / file) == hexdigest, f"Inventory or pose extractor changed at {file}")
    require(json.loads((root / "browser-models.json").read_bytes())["multi"][1] ==
            pinned["weightsSHA256"], "Unexpected pose model")
    weights = root / "work/ab/multi.onnx"
    if weights.exists():
        require(digest(weights) == pinned["weightsSHA256"], "Unexpected local pose weights")

    previous = read_cache(root, "temporal-trial")["inventory"]
    catalogue = read_cache(root, "catalogue")
    require(len(catalogue["items"]) == len(previous) == 160, "Incomplete transfer inventory")
    primary, transfer = [], []
    for item in read_cache(root, "cauca5"):
        source = item["sha256"]
        raw = json.loads((root / "work/cauca5" / (source + ".json")).read_bytes())
        label = PLAN["classes"].index(PLAN["actions"][item["action"]])
        require(raw["label"] == int(label == 0), "CAUCAFall label changed")
        primary.append((source, Clip(item["subject"], label, raw["samples"])))
    for item, prior in zip(catalogue["items"], previous):
        match = re.fullmatch(r"Subject ([1-4])/(ADL|Fall)/(\d+)\.mp4", item["path"])
        require(match is not None, "Unknown file naming convention")
        subject, kind, number = match.groups()
        if subject == "1":
            continue
        base = f"{subject}-{kind}-{number}"
        raw = json.loads((root / "work/six" / (base + ".json")).read_bytes())
        require(raw["id"] == base and raw["subject"] == int(subject) and
                raw["label"] == int(kind == "Fall"), "Transfer metadata mismatch")
        require(unquote(raw["url"]).endswith("/" + catalogue["rev"] + "/" + item["path"]),
                "Unexpected recording revision")
        require(prior == [raw["sha256"], len(raw["samples"]), raw["label"]], "Recording changed")
        transfer.append((raw["sha256"], Clip(int(subject), int(kind != "Fall"), raw["samples"])))
    require(len({h for h, _ in primary + transfer}) == len(primary) + len(transfer),
            "Duplicate source clip")
    require(Counter(c.subject for _, c in primary) == Counter({s: 10 for s in range(1, 11)}),
            "Incomplete participants")
    require(Counter(c.subject for _, c in transfer) == Counter({2: 48, 3: 43, 4: 37}),
            "Incomplete transfer participants")
    return {"cauca": primary, "gmd": transfer}


def load(reproduction=False):
    groups = sources()
    manifests = {}
    for name, rows in groups.items():
        n, absent = 0, 0
        for _, clip in rows:
            require(len(clip.samples) > 5, "Truncated clip")
            for frame in clip.samples:
                n += 1
                if frame is None:
                    absent += 1
                    continue
                a = np.asarray(frame, dtype=float)
                require(a.shape == (12, 3) and np.isfinite(a).all() and
                        ((a[:, 2] >= 0) & (a[:, 2] <= 1)).all(), "Invalid joint data")
        audit = dict(clips=len(rows), samples=n, absent=absent, sha256=cache_digest(rows))
        reference = PLAN["inputs"][name]
        require(audit["samples"] == reference["samples"] and audit["clips"] == reference["clips"],
                "Different clip or sample counts")
        require(audit == reference or reproduction,
                "Pose cache differs. Use --reproduction to record a separate run with its own digest")
        manifests[name] = dict(**audit, matches=audit == reference)
    return {k: [clip for _, clip in rows] for k, rows in groups.items()}, manifests


def folds(clips):
    people = {clip.subject for clip in clips}
    assignment = [p for group in PLAN["heldOut"] for p in group]
    require(len(assignment) == len(people) and set(assignment) == people,
            "Each subject must be tested once")
    for held in PLAN["heldOut"]:
        train = [i for i, c in enumerate(clips) if c.subject not in held]
        test = [i for i, c in enumerate(clips) if c.subject in held]
        require(len(set(held)) == 2 and len(train) == 80 and len(test) == 20,
                "Unexpected participant split")
        yield train, test


if __name__ == "__main__":
    print(load()[1])
