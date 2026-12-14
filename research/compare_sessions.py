"""Pair fresh browser traces with two windows of an existing source-input session."""

import argparse
from datetime import datetime
from hashlib import sha256
import json
from pathlib import Path
from statistics import median, quantiles

if __package__:
    from .summarize_endurance import summarize, require
else:
    from summarize_endurance import summarize, require


PLAN = Path(__file__).with_name("session-age-plan.json")
MEASURES = ["seekToDisplayMS", "workerAMS", "workerBMS"]


def read_trace(path, *, partial=False):
    raw = path.read_bytes()
    rows = [json.loads(line) for line in raw.splitlines()]
    report = summarize(rows, partial=partial)
    report["traceSHA256"] = sha256(raw).hexdigest()
    start = datetime.fromisoformat(rows[0]["start"].replace("Z", "+00:00"))
    require(start.utcoffset() is not None, "Need timezone in start timestamp")
    return report, start, {r["slot"]: r for r in rows[1:] if r["kind"] == "sample"}


def compare_block(aged, fresh, block):
    """Validate frame, order and separation. Never select a more favorable window."""
    left, t0, before = aged
    right, t1, after = fresh
    low, high = block["slots"]
    n = high - low + 1
    require(
        left["browser"] == right["browser"]
        and left["plan"] == right["plan"] == "source"
        and left["cadenceSeconds"] == right["cadenceSeconds"] == 30,
        "Different browser, input method or cadence",
    )
    require(
        n == 40 and n == right["scheduled"] == len(after) and right["cleanStop"],
        "Incomplete control window",
    )
    gap = round((t1 - t0).total_seconds() * 1000)
    rows = []
    mismatches = []
    direction = 1 if block["target"] == "after" else -1
    for i in range(n):
        require(low + i in before and i in after, f"Missing pair {low+i}")
        a = before[low + i]
        b = after[i]
        require(a["frame"] == b["frame"], f"Different frame at {low+i}")
        dt = gap + b["offset"] - a["offset"]
        require(0 < direction * dt <= 12_000, f"Bad timing at {low+i}")
        a_counts = [*a["hits"], a["strictHits"]]
        b_counts = [*b["hits"], b["strictHits"]]
        if a_counts != b_counts:
            mismatches.append(a["frame"])
        rows.append([
            a["frame"], dt, a["elapsed"], b["elapsed"], a["ms"][0], b["ms"][0],
            a["ms"][1], b["ms"][1], *a_counts, *b_counts,
        ])
    require(len({r[0] for r in rows}) == 40, "Repeated frame")
    results = {}
    for j, measure in enumerate(MEASURES):
        pairs = [r[2 + 2*j:4 + 2*j] for r in rows]
        delta = [b - a for a, b in pairs]
        q1, _, q3 = quantiles(delta, n=4, method="inclusive")
        results[measure] = {
            "aged": median(a for a, _ in pairs),
            "fresh": median(b for _, b in pairs),
            "deltaMedian": median(delta),
            "deltaIQR": [q1, q3],
            "deltaRange": [min(delta), max(delta)],
            "deltaMedianExcludingFirst": median(delta[1:]),
        }
    return {
        "slots": [low, high],
        "order": block["target"],
        "frameCount": n,
        "gapMS": [min(r[1] for r in rows), max(r[1] for r in rows)],
        "changedFrames": mismatches,
        "measures": results,
        "freshTraceSHA256": right["traceSHA256"],
        "rows": rows,
    }


def output(source, viewport, controls, *, preview=False):
    plan = json.loads(PLAN.read_bytes())
    source_trace = read_trace(source, partial=preview)
    check = source_trace[0]
    require(check["minutes"] == plan["long"]["minutes"], "Wrong duration")
    require(check["plan"] == "source", "Wrong source trace")
    other = read_trace(viewport, partial=preview)[0]
    require(
        other["plan"] == "transformer" and other["minutes"] == 480
        and other["cadenceSeconds"] == 10,
        "Wrong 16:9 trace",
    )
    require(len(controls) == len(plan["fresh"]) or preview, "Missing control")
    paired = [
        compare_block(source_trace, read_trace(path), block)
        for path, block in zip(controls, plan["fresh"])
    ]
    return {
        "planSHA256": sha256(PLAN.read_bytes()).hexdigest(),
        "builds": ["b88fc36", plan["revision"]],
        "basis": "Overlapping sessions on one machine. Raw box counts only. No speed or detection-quality ranking.",
        "longRuns": [other, check],
        "columns": [
            "frame", "signedGapMS", "agedMS", "freshMS",
            "agedWorkerA", "freshWorkerA", "agedWorkerB", "freshWorkerB",
            "agedA", "agedB", "agedStrictB", "freshA", "freshB", "freshStrictB",
        ],
        "paired": paired,
    }


if __name__ == "__main__":
    parser = argparse.ArgumentParser(description=__doc__)
    parser.add_argument("source", type=Path)
    parser.add_argument("viewport", type=Path)
    parser.add_argument("controls", nargs="+", type=Path)
    parser.add_argument("--preview", action="store_true")
    parser.add_argument("--output", type=Path)
    args = parser.parse_args()
    obj = output(args.source, args.viewport, args.controls, preview=args.preview)
    if args.output:
        require(not args.preview, "Partial results may only be printed")
        args.output.write_text(json.dumps(obj, separators=(",", ":")) + "\n")
    for pair in obj["paired"]:
        print(json.dumps({k: v for k, v in pair.items() if k != "rows"}))
