"""Audit a check-endurance.cjs trace. Partial traces never count as completed runs."""

import argparse
from collections import Counter, defaultdict
from hashlib import sha256
import json
import math
from pathlib import Path


def require(condition, message):
    if not condition:
        raise ValueError(message)


def quantiles(values):
    """Linear interpolation between adjacent order statistics."""
    data = sorted(values)

    def q(p):
        x = (len(data) - 1) * p
        i = math.floor(x)
        return round(data[i] + (data[math.ceil(x)] - data[i]) * (x - i), 2)

    return {"p50": q(0.5), "p95": q(0.95), "max": data[-1]}


def natural(x):
    return type(x) is int and x >= 0


def summarize(records, partial=False, include_samples=False):
    require(len(records) >= 2 and records[0]["kind"] == "setup", "Missing setup")
    setup = records[0]
    require(setup["clip"] == "mdina" and setup["provider"] == "WASM", "Wrong study")
    plan = setup.get("plan", "transformer")
    require(plan in ("transformer", "source"), "Unknown input policy")
    target = setup["minutes"] * 60_000
    interval = setup["cadence"] * 1_000
    require(0 < target <= 36_000_000 and 2_000 <= interval <= 60_000, "Bad schedule")
    scheduled = math.ceil(target / interval)
    finished = records[-1]["kind"] == "finish"
    require(finished or partial, "No clean finish. Use --partial only for monitoring.")
    samples = records[1:-1] if finished else records[1:]
    require(samples, "No observations")
    slot, count, offset, misses, violations = -1, 0, -1, 0, 0
    visits = defaultdict(Counter)
    for n, row in enumerate(samples, 1):
        require(row["kind"] == "sample", f"Interrupted at row {n}")
        require(
            all(natural(row[k]) for k in ("slot", "offset", "n", "elapsed", "violations", "skipped")),
            f"Bad counter at row {n}",
        )
        require(
            slot < row["slot"] < scheduled and row["n"] > count and row["offset"] > offset,
            f"Nonmonotonic trace at row {n}",
        )
        misses += row["slot"] - slot - 1
        slot, count, offset = row["slot"], row["n"], row["offset"]
        require(row["frame"] == ((slot * 7 + 2) % 40) * 4, f"Unexpected seek at row {n}")
        require(
            len(row["hits"]) == len(row["ms"]) == 2
            and all(natural(v) for v in row["hits"] + row["ms"])
            and row["workers"] is True,
            f"Missing result at row {n}",
        )
        require(row["heap"] is None or natural(row["heap"]), f"Bad heap at row {n}")
        violations += int(row["elapsed"] >= interval)
        require(
            row["skipped"] == misses and row["violations"] == violations,
            f"Counter mismatch at row {n}",
        )
        hits = tuple(row["hits"])
        if plan == "source":
            strict = row.get("strictHits")
            require(natural(strict) and strict <= hits[1], f"Invalid rescore at row {n}")
            hits += (strict,)
        visits[row["frame"]][hits] += 1
    if finished:
        done = records[-1]
        require(
            done["elapsed"] >= target
            and done["elapsed"] >= offset + samples[-1]["elapsed"]
            and done["stopped"] is True
            and done["errors"] == []
            and done["blocked"] == []
            and done["skipped"] == misses
            and done["violations"] == violations,
            "Invalid finish record",
        )
    observed = len(samples)
    missing = (scheduled - observed) if finished else misses
    times = [s["elapsed"] for s in samples]
    heaps = [s["heap"] for s in samples if s["heap"] is not None]
    width = min(observed // 2, max(1, math.floor(3_600_000 / interval)))
    counts = [
        [frame, [[*pair, n] for pair, n in sorted(by_pair.items())]]
        for frame, by_pair in sorted(visits.items())
    ]
    varied = [frame for frame, pairs in counts if len(pairs) > 1]
    result = {
        "status": "partial" if not finished else "review" if missing or violations or varied else "complete",
        "clip": setup["clip"],
        "plan": plan,
        "browser": setup["browser"],
        "provider": setup["provider"],
        "workers": ["YOLO26s", "RT-DETRv4-S"],
        "minutes": setup["minutes"],
        "cadenceSeconds": setup["cadence"],
        "elapsedMS": records[-1]["elapsed"] if finished else offset + times[-1],
        "scheduled": scheduled,
        "observed": observed,
        "missed": missing,
        "overruns": violations,
        "cleanStop": finished,
        "seekToDisplayMS": quantiles(times),
        "workerMS": [quantiles(s["ms"][i] for s in samples) for i in (0, 1)],
        "scheduleDeviationMS": quantiles(abs(s["offset"] - s["slot"] * interval) for s in samples),
        "windowSamples": width,
        "firstWindowMS": quantiles(times[:width]) if width else None,
        "lastWindowMS": quantiles(times[-width:]) if width else None,
        "pageHeapBytes": quantiles(heaps) if heaps else None,
        "distinctFrames": len(visits),
        "changedFrames": varied,
        "frameCounts": counts,
    }
    if plan == "source":
        result["rescored"] = observed
        result["rescoreChanged"] = sum(r["strictHits"] < r["hits"][1] for r in samples)
    if include_samples:
        result["columns"] = [
            "slot", "offset_ms", "elapsed_ms", "worker_a_ms", "worker_b_ms",
            "hits_a", "hits_b", "page_heap_bytes",
        ]
        result["samples"] = [
            [r["slot"], r["offset"], r["elapsed"], *r["ms"], *r["hits"], r["heap"]]
            for r in samples
        ]
        if plan == "source":
            result["columns"].append("hits_b_at_0.51")
            for row, r in zip(result["samples"], samples):
                row.append(r["strictHits"])
    return result


def read(path, partial=False, include_samples=False):
    raw = path.read_bytes()
    result = summarize([json.loads(line) for line in raw.splitlines()], partial, include_samples)
    result["traceSHA256"] = sha256(raw).hexdigest()
    return result


if __name__ == "__main__":
    parser = argparse.ArgumentParser(description=__doc__)
    parser.add_argument("trace", type=Path)
    parser.add_argument("--partial", action="store_true", help="Inspect a running trace")
    parser.add_argument("--samples", action="store_true", help="Include anonymous per-visit observations")
    parser.add_argument("--output", type=Path)
    args = parser.parse_args()
    report = read(args.trace, args.partial, args.samples)
    if args.output:
        args.output.write_text(json.dumps(report, separators=(",", ":")) + "\n")
    print(json.dumps({k: v for k, v in report.items() if k not in ("frameCounts", "samples")}))
