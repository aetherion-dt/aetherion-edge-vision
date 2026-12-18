"""Recompute four-channel scheduling outcomes from the public, non-image trace."""

import argparse
from collections import Counter
from fractions import Fraction
import hashlib
import json
from pathlib import Path
import re
import subprocess

if __package__:
    from . import verify_frame_clock as clock
else:
    import verify_frame_clock as clock

ROOT, read, sha, integer, require = clock.ROOT, clock.read, clock.sha, clock.integer, clock.require
PLAN = read(ROOT / "research/slot-plan.json")
LIMITS = PLAN["thresholds"]
TRACES = ROOT / "research/slot-runs.json"
REPORT = ROOT / "outputs/slot-study.json"
MEASURED = "5c0155c589857380f740fbe63cc1bb3f1d7ad79d"
ARCHIVE = ROOT / "research/slot-v1"
PANEL = {
    "dispatch.html": "d26712a5e39a961f9fd354ac7c6ac1ce04ddd7bd57d34e6eac93da33e7513740",
    "dispatch.js": "892f4ebb5c4f5d02af40f5b9c1a6efd7b79e04b6caf02267dfef213dab623309",
    "slot-order.css": "4a2e51999fdb295e6823c7c0c18c5c3b899846b8f2ce1668d4e431b9f4fab2fc",
    "slot-order.js": "d0dbbbf35fbb71488f6bd1727c17f3e13aa73efc4f44458ac11ee98b44b4a517",
}
SOFTWARE = clock.SOFTWARE.difference({"research/measure-frame-clock.cjs", "public-files.json"}) | {
    "slot-order.css", "slot-order.js", "research/slot-plan.json",
    "research/opportunity-plan.json", "research/measure-slots.cjs",
} | {f"media/{k}.jpg" for k in clock.PLAN["clips"]}
CLOCKS = ("playhead", "frame")
STUDY_KEYS = set("schema revision platform arch sourceSHA256 runs".split())


def check_design():
    blocks, policies = PLAN["blocks"], PLAN["policies"]
    require(PLAN["schema"] == 1 and policies == ["round", "pose", "deadline", "reserve"],
            "Unexpected policies")
    require(PLAN["reserve"] == [4, 2, 4, 1, 4, 2, 4, 3], "Unexpected reservation")
    require(len(blocks) == 4 and all(sorted(b) == sorted(policies) for b in blocks),
            "Missing policy in block")
    require(all(len(set(p)) == 4 for p in zip(*blocks)), "Unbalanced positions")
    adjacent = Counter((a, b) for block in blocks for a, b in zip(block, block[1:]))
    require(len(adjacent) == 12 and all(n == 1 for n in adjacent.values()), "Unbalanced transitions")
    require(PLAN["columns"] == clock.PLAN["columns"] + ["eligible"], "Unexpected row schema")
    require(PLAN["durationMS"] == 60000 and PLAN["settleMS"] == 4000 and PLAN["warmupEach"] == 3,
            "Time budget changed")
    require(LIMITS == dict(poseP95US=500000, visiblePerEligible=.85, newPerSecond=1.5,
                            otherP95US=1500000, windowUS=1000000, allowedLossPP=5),
            "Evaluation criteria changed")


def local_source(data, name):
    """The live panel changed after these runs. Use it only for new measurements."""
    if data["revision"] == MEASURED and name in PANEL:
        path = ARCHIVE / (name + ".txt")
        require(path.resolve() == path and path.is_file() and
                data["sourceSHA256"][name] == PANEL[name] == sha(path),
                "Changed scheduling snapshot")
        return path
    return clock.measured_ui(data, name, MEASURED)


def check_sources(data, git_sources):
    require(type(data) is dict and set(data) == STUDY_KEYS, "Unexpected study fields")
    require(integer(data["schema"]) and data["schema"] == 1, "Wrong schema")
    rev = data["revision"]
    require((rev is None and not git_sources)
            or (type(rev) is str and re.fullmatch(r"[0-9a-f]{40}", rev)), "No valid revision")
    require(data["platform"] in ("darwin", "linux", "win32")
            and data["arch"] in ("arm64", "x64", "arm", "ia32"), "Unexpected platform")
    require(type(data["sourceSHA256"]) is dict and set(data["sourceSHA256"]) == SOFTWARE,
            "Incorrect source list")
    for name in sorted(SOFTWARE):
        if git_sources:
            blob = subprocess.check_output(["git", "cat-file", "blob", rev+":"+name], cwd=ROOT)
            digest = hashlib.sha256(blob).hexdigest()
        else:
            path = local_source(data, name)
            require(path.resolve() == path, "Input symlink")
            digest = sha(path)
        require(digest == data["sourceSHA256"][name], "Changed study source " + name)
    for name in ("research/slot-plan.json", "research/frame-clock-plan.json",
                 "browser-models.json", "research/ort-web.json", "research/opportunity-plan.json"):
        require(sha(ROOT / name) == data["sourceSHA256"][name], "Changed definition " + name)


def opportunity(segments, window):
    """Return integers, before any rounding. Each start is weighted equally."""
    require(integer(window, 1), "Invalid window")
    covered = span = 0
    for ticks in segments:
        if len(ticks) < 2:
            continue
        require(all(a < b for a, b in zip(ticks, ticks[1:])), "Expected distinct ascending times")
        left, right = ticks[0], ticks[-1]-window
        if right <= left:
            continue
        span += right-left
        stop = left
        # Two consecutive samples u,v lie in the window for starts in [v-window,u].
        # Intervals are sorted by both ends. Count only the part not yet covered.
        for u, v in zip(ticks, ticks[1:]):
            start, end = max(stop, v-window), min(u, right)
            if end > start:
                covered += end-start
                stop = end
    require(0 <= covered <= span, "Invalid coverage")
    return {"hitUS": covered, "spanUS": span}


def channel(rows, key):
    """Keep duplicates for interval diagnostics. Count distinct images for coverage."""
    segments, gaps = [], []
    last_segment = None
    repeats = reversals = 0
    for r in rows:
        t = r[key+"US"]
        if r["segment"] != last_segment:
            segments.append([])
            last_segment = r["segment"]
        seq = segments[-1]
        if seq and t < seq[-1]:
            # Never create a synthetic interval across a timestamp reset.
            reversals += 1
            seq = []
            segments.append(seq)
        if seq:
            gaps.append(t-seq[-1])
            if t == seq[-1]:
                repeats += 1
                continue
        seq.append(t)
    return {"gapP95US": clock.quantile(gaps, 95), "repeats": repeats, "reversals": reversals,
            **opportunity(segments, LIMITS["windowUS"])}


def parse(run, slot, policy):
    require(type(run) is dict and set(run) == clock.RUN_KEYS, "Unexpected run fields")
    require(integer(run["slot"], 1) and run["slot"] == slot and run["policy"] == policy,
            "Trial order changed")
    require(type(run["rows"]) is list and all(type(r) is list and len(r) == 10 for r in run["rows"]),
            "Unexpected per-sample fields")
    base = {**run, "rows": [r[:9] for r in run["rows"]]}
    rows = clock.verify_updates(base, slot, PLAN["durationMS"])
    for record, raw in zip(rows, run["rows"]):
        require(record["frameUS"] is not None, "Missing frame PTS")
        eligible, kind = raw[-1], record["kind"]
        require(integer(eligible) and eligible <= 1, "Invalid eligibility")
        if kind in ("new", "reused", "building"):
            require(eligible == 1, "Ineligible score")
        elif kind in ("empty", "occluded", "other"):
            require(eligible == 0, "Unexpected eligibility")
        else:
            require(kind == "sparse", "Unexpected motion state")
        record["eligible"] = eligible
    return rows


def summary(run, rows):
    streams = [[r for r in rows if r["channel"] == i] for i in range(1, 5)]
    pose = streams[3]
    kinds = Counter(r["kind"] for r in pose)
    eligible = sum(r["eligible"] for r in pose)
    fresh = kinds["new"]
    shown = fresh + kinds["reused"]
    require(shown <= eligible, "Unexpected score count")
    elapsed = [r["shownUS"]-r["capturedUS"] for r in rows]
    result = dict(slot=run["slot"], block=(run["slot"]-1)//4+1, policy=run["policy"],
                  updates=[len(s) for s in streams], cuts=run["cuts"], discards=run["discards"],
                  elapsedP50US=clock.quantile(elapsed, 50),
                  pose=dict(eligible=eligible, shown=shown, new=fresh, reused=kinds["reused"],
                            sparse=kinds["sparse"], empty=kinds["empty"], held=kinds["occluded"]))
    for key in CLOCKS:
        result[key] = [channel(s, key) for s in streams]
    p95 = [s["gapP95US"] for s in result["playhead"]]
    result["timing"] = {
        "poseGap": p95[3] is not None and p95[3] <= LIMITS["poseP95US"],
        "visible": eligible > 0 and Fraction(shown, eligible) >= Fraction(str(LIMITS["visiblePerEligible"])),
        "new": Fraction(fresh*1000, PLAN["durationMS"]) >= Fraction(str(LIMITS["newPerSecond"])),
        "otherGaps": all(x is not None and x <= LIMITS["otherP95US"] for x in p95[:3]),
    }
    return result


def contrast(feed, baseline):
    if not feed["spanUS"] or not baseline["spanUS"]:
        return {"deltaPP": None, "retained": False}
    a = Fraction(feed["hitUS"], feed["spanUS"])
    b = Fraction(baseline["hitUS"], baseline["spanUS"])
    delta = 100 * (a-b)
    # A zero on either side is not evidence of a preserved opportunity.
    return {"deltaPP": round(float(delta), 7),
            "retained": a > 0 and b > 0 and delta >= -LIMITS["allowedLossPP"]}


def compare(block):
    base, = [r for r in block if r["policy"] == "round"]
    for row in block:
        row["baselineSlot"] = base["slot"]
        row["vehicle"] = {k: contrast(row[k][1], base[k][1]) for k in CLOCKS}
        row["met"] = (all(row["timing"].values())
                      and all(s["retained"] for s in row["vehicle"].values()))


def analyze(data, git_sources=False):
    check_design()
    check_sources(data, git_sources)
    runs = data["runs"]
    require(type(runs) is list and len(runs) == 16, "Incomplete crossover")
    results = []
    for i, policy in enumerate(p for block in PLAN["blocks"] for p in block):
        run = runs[i]
        result = summary(run, parse(run, i+1, policy))
        require(run["chrome"] == runs[0]["chrome"], "Browser changed")
        require(run["assets"] == runs[0]["assets"], "Runtime files changed")
        results.append(result)
        if len(results) % 4 == 0:
            compare(results[-4:])
    totals = {"updates": sum(sum(r["updates"]) for r in results),
              "cuts": sum(sum(r["cuts"]) for r in results),
              "discards": sum(sum(r["discards"]) for r in results),
              "stale": sum(run["stale"] for run in runs),
              "met": {p: sum(r["met"] for r in results if r["policy"] == p) for p in PLAN["policies"]}}
    return {"schema": 1, "scope": "four-channel-scheduling-crossover", "revision": data["revision"],
            "platform": data["platform"], "arch": data["arch"], "chrome": runs[0]["chrome"],
            "provider": clock.PLAN["config"]["provider"], "measuredSources": len(SOFTWARE),
            "durationMS": PLAN["durationMS"], "policies": PLAN["policies"],
            "reserve": PLAN["reserve"], "clips": clock.PLAN["clips"], "thresholds": LIMITS,
            "totals": totals, "runs": results,
            "analysisSHA256": sha(Path(__file__).resolve()),
            "clockAnalysisSHA256": sha(Path(clock.__file__).resolve())}


def derive(path, git_sources=False):
    report = analyze(read(path), git_sources)
    report["traceSHA256"] = sha(path)
    return (json.dumps(report, indent=2, allow_nan=False)+"\n").encode()


def web_summary(report):
    return {k: report[k] for k in ("durationMS", "thresholds", "policies", "reserve",
                                    "clips", "totals", "runs", "traceSHA256")}


def verify_web(report):
    matches = re.findall(r'<script id="slotEvidence" type="application/json">\s*(.*?)\s*</script>',
                         (ROOT/"timing.html").read_text(encoding="utf8"), re.S)
    require(len(matches) == 1 and json.loads(matches[0], object_pairs_hook=clock.distinct)
            == web_summary(report), "The schedule panel differs from the measured runs")


def main():
    cli = argparse.ArgumentParser(description=__doc__)
    cli.add_argument("--run", help="Recompute a separate local measurement under work/")
    cli.add_argument("--git-sources", action="store_true", help="Check inputs at the measured Git commit")
    args = cli.parse_args()
    if args.run:
        require(re.fullmatch(r"[a-z][a-z0-9-]{0,39}", args.run), "Use a short study name")
        folder = ROOT / "work" / args.run
        report = derive(folder/"runs.json", args.git_sources)
        with (folder/"report.json").open("xb") as f:
            f.write(report)
    else:
        report = derive(TRACES, args.git_sources)
        require(report == REPORT.read_bytes(), "Changed summary")
        verify_web(json.loads(report))
    result = json.loads(report)
    print(result["measuredSources"], "input hashes verified")
    print(len(result["runs"]), "runs,", result["totals"]["updates"], "updates")
    print("Runs meeting every condition out of four each:", result["totals"]["met"])


if __name__ == "__main__":
    main()
