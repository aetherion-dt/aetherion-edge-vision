"""Replay four causal fall decisions on the annotated GMDCSA-24 subset.

Requires NumPy, Node, the earlier pose caches and verified CSVs. Only
aggregate counters are exported. See alert-plan.json before running.
"""
import argparse
import json
from pathlib import Path
import subprocess

import numpy as np

if __package__:
    from . import action_features as features, action_study as actions
    from . import alert_labels as labels, alert_score as scoring
else:
    import action_features as features
    import action_study as actions
    import alert_labels as labels
    import alert_score as scoring

ROOT, PLAN, REQUIRE = labels.ROOT, labels.PLAN, labels.REQUIRE
source = labels.source
TCN = Path(__file__).resolve().with_name("alert-tcn.cjs")


def integrity():
    for key, value in PLAN["files"].items():
        REQUIRE(source.digest(ROOT / key) == value, f"Unexpected method revision in {key}")
    locked = json.loads((ROOT / "outputs/locked.json").read_bytes())
    head = json.loads((ROOT / "gap-head.json").read_bytes())
    REQUIRE(head["onnx"] == locked["hashes"]["gap"] and len(locked["train"]) == 16 and
            {row["subject"] for row in locked["train"]} == {1},
            "Not the participant-1 reference head")
    REQUIRE(actions.PLAN["rate"] == 5 and actions.PLAN["resetSeconds"] == .55,
            "Changed sampling rate or gap policy")


def training(clips):
    batch = []
    for clip in clips:
        frames = [features.posture(p, 0) for p in clip.samples]
        x, _, _ = features.describe_clip(frames, actions.PLAN["conditions"][0])
        batch.append(x)
    heads = {}
    for method in ("instant", "trend"):
        heads[method], dropped = actions.fit(clips, batch, list(range(len(clips))), method)
        REQUIRE(dropped == 0, "Changed training set")
    return heads


def clean(frame, bottom):
    if frame is None:
        return None
    # Check the four mandatory joints and scale before any method sees a pose.
    # The original TCN also ignores points at or below the frame boundary.
    pose = [[0, 0, 0] if p < actions.PLAN["jointCutoff"] or (bottom and y >= 1-bottom)
            else [x, y, p] for x, y, p in frame]
    if features.posture(pose, 0) is None or any(pose[i][1] >= 1 for i in (0, 1, 6, 7)):
        return None
    return pose


def geometry(pose):
    def distance(i):
        return abs(pose[6][i]+pose[7][i]-pose[0][i]-pose[1][i])/2
    x = distance(0)*16/9
    return "fall" if x > distance(1) and x > .045 else "daily"


def decide(scores):
    REQUIRE(scores.shape == (5,) and np.isfinite(scores).all(), "Nonfinite action score")
    ordered = np.argsort(-scores, kind="stable")
    if scores[ordered[0]]-scores[ordered[1]] < actions.PLAN["minMargin"]:
        return "margin"
    return "fall" if ordered[0] == 0 else "daily"


def sequence(samples, setting, heads):
    ticks, poses, history = [], [], []
    values = {name: [] for name in ("instant", "trend", "geometry")}
    for i in range(setting["phase"], len(samples), setting["stride"]):
        frame = clean(samples[i], setting["bottom"])
        ticks.append(i*200)
        poses.append(frame)
        if frame is None:
            for v in values.values():
                v.append("missing")
            continue
        if history and 200*(i-history[-1][0]) > 550:
            history.clear()
        history = [(j, p) for j, p in history if (i-j)*200 <= 1500]
        history.append((i, features.posture(frame, 0)))
        x = features.describe(history)[None, :]
        for method, head in heads.items():
            values[method].append(decide(head.scores(x)[0]))
        values["geometry"].append(geometry(frame))
    return ticks, poses, values


def tcn(batch):
    payload = [list(zip(ticks, poses, strict=True)) for ticks, poses, _ in batch]
    result = json.loads(subprocess.check_output(
        ["node", str(TCN)], input=json.dumps(payload, allow_nan=False).encode(), timeout=120))
    for (_, poses, values), stream in zip(batch, result, strict=True):
        REQUIRE(len(poses) == len(stream) and set(stream) <= {"fall", "daily", "warmup", "missing"}
                and all((p is None) == (k == "missing") for p, k in zip(poses, stream, strict=True)),
                "TCN input mismatch")
        values["tcn16"] = stream


def widths(records, batch, step, method):
    # Added after the first comparison to investigate short TCN responses.
    # These are descriptive bounds and never alter a match.
    predicted, expected, too_short, positive_count = [], [], 0, 0
    for (clip, ref), (ticks, _, values) in zip(records, batch, strict=True):
        spans = scoring.merge(ticks, values[method], step, 200*len(clip.samples))
        predicted.extend(b-a for a, b in spans)
        if ref is not None:
            size = ref[1]-ref[0]
            expected.append(size)
            too_short += sum(10*(b-a) < 3*size for a, b in spans)
            positive_count += len(spans)
    return dict(medianMS=scoring.percentile(predicted, .5),
                referenceMedianMS=scoring.percentile(expected, .5),
                inPositive=positive_count, shorterThanThirtyPercent=too_short)


def collect(records, batch, step, threshold):
    results = {}
    for method in PLAN["methods"]:
        counts = [scoring.one(ref, len(clip.samples)*200, ticks, seq[method], step, threshold)
                  for (clip, ref), (ticks, _, seq) in zip(records, batch, strict=True)]
        results[method] = scoring.aggregate(counts)
    REQUIRE(len({(row["sampled"], row["holds"]["missing"]) for row in results.values()}) == 1,
            "Different pose inputs")
    return results


def run(reproduction=False):
    integrity()
    clips, hashes = source.load(reproduction)
    records, counts = labels.records(clips["gmd"])
    heads = training(clips["cauca"])
    conditions, durations, boundary = {}, {}, {}
    for setting in actions.PLAN["conditions"]:
        batch = [sequence(c.samples, setting, heads) for c, _ in records]
        tcn(batch)
        step = 200*setting["stride"]
        durations[setting["name"]] = {
            m: widths(records, batch, step, m) for m in PLAN["methods"]
        }
        # TCN's original frontend suppresses off-screen feet at the bottom.
        # Quantify whether imposing the same constraint on the ridge features
        # changes any tick. Keep the original, fixed comparison in results.
        if setting["bottom"] == 0:
            changed = {m: 0 for m in heads}
            joints = 0
            for (clip, _), (_, poses, values) in zip(records, batch, strict=True):
                n = sum(1 for p in poses if p for x, y, c in p if y >= 1 and c >= .3)
                if n:
                    joints += n
                    bounded = [[[x, y, c if y < 1 else 0] for x, y, c in p] if p else None
                               for p in clip.samples]
                    _, _, complete = sequence(bounded, setting, heads)
                    for m in heads:
                        changed[m] += sum(a != b for a, b in zip(
                            values[m], complete[m], strict=True))
            boundary[setting["name"]] = dict(joints=joints, changedTicks=changed)
        conditions[setting["name"]] = {
            str(t): collect(records, batch, 200*setting["stride"], t)
            for t in PLAN["thresholds"]
        }
    files = [Path(__file__), Path(labels.__file__), Path(scoring.__file__), TCN, labels.FILE]
    return dict(schema=1, unit="fall interval", clock="nominal 5 Hz", priorExposure=True,
                numpy=np.__version__, node=subprocess.check_output(["node", "-v"], text=True).strip(),
                matchingInputs=all(it["matches"] for it in hashes.values()), inputs=hashes,
                files={p.name: source.digest(p) for p in files}, sources=counts,
                methods=PLAN["methods"], thresholds=PLAN["thresholds"],
                settings=actions.PLAN["conditions"], results=conditions,
                retrospective=dict(duration=durations, lowerBoundary=boundary))


if __name__ == "__main__":
    cli = argparse.ArgumentParser(description=__doc__)
    cli.add_argument("output", type=Path)
    cli.add_argument("--reproduction", action="store_true")
    args = cli.parse_args()
    dest = args.output.absolute()
    REQUIRE(dest.resolve() == dest and dest.is_relative_to(ROOT / "work") and
            not dest.exists(), "Use a new output path under work/")
    report = run(args.reproduction)
    dest.parent.mkdir(parents=True, exist_ok=True)
    with dest.open("x", encoding="utf-8") as f:
        f.write(json.dumps(report, separators=(",", ":"), allow_nan=False) + "\n")
    print(report["sources"])
    for k, v in report["results"]["full"]["0.3"].items():
        print(k, {j: v[j] for j in ("tp", "fp", "fn", "held", "sampled", "delayMS")})
