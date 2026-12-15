"""Verify the four half-hour runs using the same timing rules as the worker study.

Pure Python. This program does not open video, load ONNX files or contact a server.
"""
import argparse
import hashlib
import json
import re
from statistics import median
import subprocess
import sys

if __package__:
    from . import verify_workers as metrics
else:
    import verify_workers as metrics

ROOT, read, check, integer = metrics.ROOT, metrics.read, metrics.check, metrics.integer
DESIGN = "research/worker-endurance-plan.json"
PLAN = read(ROOT / DESIGN)
TRACES = ROOT / "research/worker-endurance-runs.json"
REPORT = ROOT / "outputs/worker-endurance.json"
PERIOD = 60_000_000
COUNT = 30
HORIZON = PERIOD*COUNT
CELLS = [(1, "1234", 1), (1, "1234", 2), (2, "1234", 2), (2, "1234", 1)]


def design():
    metrics.design()
    check(PLAN["windowMS"]*1000 == metrics.LENGTH == PERIOD and
          PLAN["durationMS"]*1000 == HORIZON and PLAN["schema"] == 1,
          "Expected thirty consecutive minutes")
    check(PLAN["reference"] == "research/worker-plan.json", "Wrong protocol reference")
    check(PLAN["assignments"] == [dict(block=b, feeds=f, workers=n) for b, f, n in CELLS],
          "The order of the longer runs changed")


def sources(data, use_git):
    design()
    paths = data["sourceSHA256"]
    check(type(paths) is dict and set(paths) == metrics.SOFTWARE | {DESIGN}, "Changed endurance inputs")
    check(paths[DESIGN] == metrics.sha(ROOT/DESIGN), "Changed endurance plan")
    if use_git:
        rev = data["revision"]
        check(isinstance(rev, str) and re.fullmatch(r"[0-9a-f]{40}", rev), "Git revision needed")
        blob = subprocess.check_output(["git", "cat-file", "blob", rev+":"+DESIGN], cwd=ROOT)
        check(hashlib.sha256(blob).hexdigest() == paths[DESIGN], "Plan differs from Git")
    check(data["revision"] != metrics.MEASURED, "A minute trial cannot be a long run")
    short = {k: v for k, v in paths.items() if k != DESIGN}
    metrics.check_sources(dict(data, sourceSHA256=short), use_git)
    check(short[metrics.RUNNER] != metrics.RUNNER_SHA, "Short-run harness is not valid here")


def partition(rows):
    """A response displayed at exactly 60 seconds belongs to the second minute."""
    pieces = [[] for _ in range(COUNT)]
    for row in rows:
        at = row["shownUS"]
        check(integer(at) and at < HORIZON, "Time outside trial")
        j = at//PERIOD
        local = row.copy()
        for key in ("capturedUS", "completedUS", "receivedUS", "shownUS"):
            local[key] -= j*PERIOD
        pieces[j].append(local)
    return pieces


def accounting(raw):
    minutes = raw["minutes"]
    check(type(minutes) is list and len(minutes) == COUNT, "Incomplete counters")
    for row in minutes:
        check(type(row) is dict and set(row) == {"cuts", "discards"}, "Unknown counter")
        for series in row.values():
            check(type(series) is list and len(series) == 4 and all(integer(n) for n in series),
                  "Invalid channel total")
    for field in ["cuts", "discards"]:
        check([sum(r[field][j] for r in minutes) for j in range(4)] == raw[field],
              "Per-minute counts differ from full run")
    return minutes


def wall(rows):
    observed = [r["shownUS"] for r in rows]
    check(observed, "No updates on this channel")
    gaps = [b-a for a, b in zip(observed, observed[1:])]
    return dict(firstUS=observed[0], lastMarginUS=HORIZON-observed[-1],
                longestGapUS=max(gaps, default=None), gapP95US=metrics.clock.quantile(gaps, 95))


def summarize(raw, slot):
    counters = accounting(raw)
    trial = {k: v for k, v in raw.items() if k != "minutes"}
    rows = metrics.parse(trial, slot, CELLS[slot-1], horizon=HORIZON)
    per_channel = [wall([r for r in rows if r["channel"] == i]) for i in range(1, 5)]
    minutes = []
    for j, piece in enumerate(partition(rows)):
        sub = {k: trial[k] for k in ("slot", "block", "feeds", "workers")}
        sub.update(counters[j])
        missed = sorted(set(range(1, 5)) - {r["channel"] for r in piece})
        if missed:
            # Preserve an outage as a failed minute. No fake coverage denominators.
            cells = [sum(r["channel"] == channel for r in piece) for channel in range(1, 5)]
            row = dict(**sub, missing=missed, updates=cells, met=False, passed=None, required=16)
        else:
            row = metrics.summary(sub, piece)
        row.update(minute=j+1)
        minutes.append(row)
    check(sum(sum(row["updates"]) for row in minutes) == len(rows), "Lost display updates")
    stats = [row["shownUS"] - row["capturedUS"] for row in rows]
    return dict(slot=slot, block=raw["block"], workers=raw["workers"], samples=len(rows),
                wall=per_channel, cuts=trial["cuts"], discards=trial["discards"],
                latencyUS=metrics.clock.percentiles(stats),
                overlapUS=metrics.overlap(rows, horizon=HORIZON), minutes=minutes)


def pair(a, b):
    check(a["block"] == b["block"] and {a["workers"], b["workers"]} == {1, 2},
          "Paired conditions required")
    for left, right in zip(a["minutes"], b["minutes"], strict=True):
        check(left["minute"] == right["minute"], "Different clock minutes")
        if left.get("missing") or right.get("missing"):
            # A missing comparison must never be silently counted as an improvement.
            for row in (left, right):
                row.update(met=False, unpaired=True, passed=None, required=16)
        else:
            metrics.compare([left, right])


def describe(rows):
    counts = [sum(r["updates"]) for r in rows]
    shares = [r["pose"]["shown"]/r["pose"]["eligible"]
              for r in rows if "pose" in r and r["pose"]["eligible"]]
    return {"updatesMean": round(sum(counts)/len(rows), 3), "updatesMin": min(counts),
            "updatesMedian": median(counts), "eligibleMinutes": len(shares),
            "visibleMean": round(sum(shares)/len(shares), 8) if len(shares) == len(rows) else None,
            "visibleMin": round(min(shares), 8) if len(shares) == len(rows) else None,
            "visibleMedian": round(median(shares), 8) if len(shares) == len(rows) else None}


def collect(session):
    rows = session["minutes"]
    hits = sum(r["met"] for r in rows)
    first, last = describe(rows[:5]), describe(rows[-5:])
    visible_delta = None
    if first["visibleMean"] is not None and last["visibleMean"] is not None:
        visible_delta = round(100*(last["visibleMean"]-first["visibleMean"]), 4)
    return dict(metMinutes=hits, sustained=hits == COUNT,
                failed=[r["minute"] for r in rows if not r["met"]],
                allMinutes=describe(rows), firstFive=first, lastFive=last,
                lastMinusFirstUpdates=round(last["updatesMean"]-first["updatesMean"], 3),
                lastMinusFirstPP=visible_delta)


def analyze(data, git_sources=False):
    sources(data, git_sources)
    runs = data["runs"]
    check(type(runs) is list and len(runs) == 4, "Require all four long sessions")
    results = [summarize(r, i) for i, r in enumerate(runs, 1)]
    check(len({r["chrome"] for r in runs}) == 1 and all(r["assets"] == runs[0]["assets"] for r in runs),
          "Browser version or assets changed")
    for left, right in zip(results[::2], results[1::2]):
        pair(left, right)
    for r in results:
        r.update(collect(r))
    totals = {}
    for n in (1, 2):
        group = [r for r in results if r["workers"] == n]
        totals[str(n)] = dict(sustained=all(r["sustained"] for r in group),
                              metMinutes=sum(r["metMinutes"] for r in group),
                              samples=sum(r["samples"] for r in group))
    return dict(schema=1, revision=data["revision"], chrome=runs[0]["chrome"], arch=data["arch"],
                platform=data["platform"], minutesPerRun=COUNT, criteria=metrics.LIMITS,
                totals=totals, runs=results, analysisSHA256={p: metrics.sha(ROOT/p) for p in
                    ("research/verify_endurance.py", "research/verify_workers.py",
                     "research/verify_slots.py", "research/slot_windows.py",
                     "research/verify_frame_clock.py")})


def derive(path, git_sources=False):
    report = analyze(read(path), git_sources)
    report["traceSHA256"] = metrics.sha(path)
    return (json.dumps(report, ensure_ascii=False, allow_nan=False, indent=2)+"\n").encode()


def main():
    cli = argparse.ArgumentParser(description=__doc__)
    cli.add_argument("--run", metavar="NAME")
    cli.add_argument("--git-sources", action="store_true")
    args = cli.parse_args()
    if args.run:
        check(re.fullmatch(r"[a-z][a-z0-9-]{0,39}", args.run), "Invalid workspace name")
        folder = ROOT/"work"/args.run
        source = folder/"runs.json"
        check(source.resolve() == source and source.is_file(), "Missing or redirected local runs")
        data = derive(source, args.git_sources)
        target = folder/"report.json"
        if target.exists():
            check(target.resolve() == target and target.read_bytes() == data, "Local result differs")
        else:
            with target.open("xb") as f:
                f.write(data)
    else:
        data = derive(TRACES, args.git_sources)
        check(REPORT.read_bytes() == data, "Published long trials disagree")
    print("Four runs, 120 minutes", json.loads(data)["totals"])


if __name__ == "__main__":
    try:
        main()
    except (TypeError, ValueError, KeyError, OSError, subprocess.CalledProcessError) as exc:
        sys.exit(str(exc))
