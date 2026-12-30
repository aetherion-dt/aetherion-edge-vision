"""Verify the paired worker experiment without a browser, network or model files.

With --run NAME, read only work/NAME/runs.json and write a new local report.
The default compares all published measurements, the report and the web summary.
"""
import argparse
from collections import Counter
from fractions import Fraction
import hashlib
import json
from pathlib import Path
import re
import subprocess
import sys

if __package__:
    from . import slot_windows as windows
else:
    import slot_windows as windows

slots = windows.study
clock = slots.clock
ROOT, read, sha, check, integer = clock.ROOT, clock.read, clock.sha, clock.require, clock.integer
PLAN = read(ROOT / "research/worker-plan.json")
LIMITS = PLAN["criteria"]
MEASURED = "1af1dd328000f43d8415f5cb1b0bb9817081a033"
TRACES = ROOT / "research/worker-runs.json"
REPORT = ROOT / "outputs/worker-study.json"
SOFTWARE = (slots.SOFTWARE - {"research/measure-slots.cjs"}) | {
    "research/worker-plan.json", "research/measure-workers.cjs",
    "research/slot_windows.py", "worker-test.js", "worker-test.css",
}
FIELDS = PLAN["columns"]
RUN_KEYS = (clock.RUN_KEYS - {"policy"}) | {"feeds", "workers", "block"}
FEEDS = ("1234", "124", "134", "234", "14", "24", "34")
CLOCKS = ("playhead", "frame")
THRESHOLDS = ("poseGap", "visible", "new", "otherGaps")
MEASURES = ("oneUS", "twoUS")
LENGTH = PLAN["durationMS"] * 1000


def design():
    """Check time reversal, within-pair balance and assignment, before any data."""
    check(PLAN["schema"] == 1 and tuple(PLAN["feeds"]) == FEEDS, "Wrong channel combinations")
    check(PLAN["columns"] == slots.PLAN["columns"] + ["worker"], "Trace columns changed")
    check(PLAN["channels"] == clock.PLAN["models"] == ["fire", "vehicle", "ppe", "multi"],
          "Channel definitions changed")
    check(PLAN["warmupEach"] == 3 and PLAN["settleMS"] == 4000 and PLAN["durationMS"] == 60_000,
          "Observation periods changed")
    slots.check_design()
    check(LIMITS == slots.LIMITS and LIMITS["windowUS"] == 1_000_000,
          "Prespecified timing tests changed")
    check(len(PLAN["blocks"]) == 4, "Expected four blocks")
    schedule, order = [], Counter()
    for block, pairs in enumerate(PLAN["blocks"], 1):
        check(sorted(p.split(":")[0] for p in pairs) == sorted(FEEDS), "Incomplete block")
        for pair in pairs:
            feeds, sequence = pair.split(":")
            check(sequence in ("12", "21"), "Worker order changed")
            order[feeds, sequence] += 1
            for n in sequence:
                schedule.append((block, feeds, int(n)))
    ids = [key[1:] for key in schedule]
    check(ids == ids[::-1] and len(ids) == 56, "Not a balanced reversal")
    check(len(order) == 14 and set(order.values()) == {2}, "Unbalanced pairs")
    return schedule


RUNNER = "research/measure-workers.cjs"
RUNNER_SHA = "1844b2fed4b492f43351094f528ed21a2343030c87ba03b0c59c3c906f2d0cff"
RUNNER_ARCHIVE = ROOT / "research/worker-v1/measure-workers.cjs.txt"


def measured_source(data, name):
    """Use archived source only for sessions that measured those exact bytes."""
    if name == "translations.js" and data["revision"] == "f5524b428e872ccb7eadb8e6e91d9f6ca9bbcb99":
        check(data["sourceSHA256"][name] == "f1e5a7b7013a135bdf14624689ec67a450139940db4f0c5784c84f5c4855f573",
              "Changed half-hour translation snapshot")
        return RUNNER_ARCHIVE.with_name("translations.js.txt")
    if name == "navigation.js" and data["revision"] == "f5524b428e872ccb7eadb8e6e91d9f6ca9bbcb99":
        check(data["sourceSHA256"][name] == "09498fb43ee783d12bcd5e2a30134d9be7091062f16c7aad6d12240950d5fc2c",
              "Changed half-hour navigation snapshot")
        return RUNNER_ARCHIVE.with_name("navigation.js.txt")
    if name == "dispatch.html" and data["revision"] in (
            MEASURED, "f5524b428e872ccb7eadb8e6e91d9f6ca9bbcb99"):
        check(data["sourceSHA256"][name] == slots.PANEL[name], "Changed worker experiment input dispatch.html")
        return slots.ARCHIVE / (name + ".txt")
    if name == "dispatch.js" and data["revision"] in (
            MEASURED, "f5524b428e872ccb7eadb8e6e91d9f6ca9bbcb99"):
        check(data["sourceSHA256"][name] == "9efeb964da5bba02de86b1ffae95a96076c26215e09eba489803f92500732062",
              "Changed worker experiment input dispatch.js")
        return RUNNER_ARCHIVE.with_name("dispatch.js.txt")
    if name == RUNNER and data["revision"] == MEASURED:
        check(data["sourceSHA256"][name] == RUNNER_SHA, "Incorrect short-session runner")
        return RUNNER_ARCHIVE
    return clock.measured_ui(data, name, MEASURED)


def check_sources(data, use_git=False):
    check(type(data) is dict and set(data) == slots.STUDY_KEYS, "Unexpected study fields")
    check(integer(data["schema"]) and data["schema"] == 1, "Unexpected schema")
    check(data["platform"] in ("darwin", "linux", "win32") and
          data["arch"] in ("arm64", "x64", "arm", "ia32"), "Unrecognized platform")
    revision = data["revision"]
    check((revision is None and not use_git) or
          (type(revision) is str and re.fullmatch(r"[a-f0-9]{40}", revision)), "Invalid Git revision")
    sources = data["sourceSHA256"]
    check(type(sources) is dict and set(sources) == SOFTWARE, "Wrong input list")
    for name in sorted(SOFTWARE):
        if use_git:
            raw = subprocess.check_output(["git", "cat-file", "blob", revision + ":" + name], cwd=ROOT)
            digest = hashlib.sha256(raw).hexdigest()
        else:
            path = measured_source(data, name)
            check(path.resolve() == path and path.is_file(), "Missing or redirected input")
            digest = sha(path)
        check(digest == sources[name], "Changed worker experiment input " + name)
    for name in ("research/worker-plan.json", "research/slot-plan.json", "research/slot_windows.py",
                 "research/frame-clock-plan.json", "research/opportunity-plan.json",
                 "research/ort-web.json", "browser-models.json"):
        check(sources[name] == sha(ROOT / name), "Analysis definition changed " + name)


def assets_for(channels):
    models = read(ROOT / "browser-models.json")
    runtime = read(ROOT / "research/ort-web.json")
    weights = {"/weights/" + models[PLAN["channels"][i-1]][0] for i in channels}
    valid = []
    for prefix in ("ort-wasm-simd-threaded", "ort-wasm-simd-threaded.jsep"):
        files = {"ort.min.js", prefix + ".mjs", prefix + ".wasm"}
        check(files <= runtime.keys(), "Unpinned runtime")
        valid.append(sorted(weights | {"/runtime/" + f for f in files}))
    return valid


def parse(run, slot, cell, *, horizon=LENGTH):
    """Rows follow display order. Jobs on different workers may overlap."""
    block, feeds, count = cell
    channels = {int(c) for c in feeds}
    check(type(run) is dict and set(run) == RUN_KEYS, "Unexpected trial fields")
    check(all(integer(run[k], 1) for k in ("slot", "block", "workers")) and
          (run["slot"], run["block"], run["feeds"], run["workers"]) == (slot, *cell),
          "Incorrect trial assignment")
    check(type(run["chrome"]) is str and re.fullmatch(r"\d+(?:\.\d+){2,3}", run["chrome"]),
          "Invalid browser version")
    check(run["assets"] in assets_for(channels), "Wrong model set or runtime")
    check(all(integer(run[k]) and run[k] == 0 for k in ("stale", "wrong", "hidden"))
          and run["cleared"] is True and run["running"] is True, "Invalid run or cleanup")
    for k in ("cuts", "discards"):
        arr = run[k]
        check(type(arr) is list and len(arr) == 4 and all(integer(n) for n in arr)
              and all(not n for i, n in enumerate(arr, 1) if i not in channels),
              "Invalid per-channel counts")
    check(type(run["rows"]) is list and integer(run["samples"], 1)
          and run["samples"] == len(run["rows"]), "Missing updates")
    step = 1_000_000 // clock.PLAN["fps"]
    parsed, latest, finishes, transitions = [], {}, {}, Counter()
    for row in run["rows"]:
        check(type(row) is list and len(row) == len(FIELDS), "Wrong trace columns")
        ch, segment, head, frame, start, done, received, shown, kind, eligible, worker = row
        check(integer(ch, 1) and ch in channels and integer(segment), "Unscheduled channel")
        check(integer(worker, 1) and worker == (2 if ch == 4 and count == 2 else 1),
              "Wrong worker assignment")
        limit = clock.PLAN["frames"][ch-1] * step
        check(integer(head) and head <= limit and integer(frame) and frame < limit
              and frame % step == 0, "Unexpected video timestamp")
        check(type(kind) is str and kind in clock.KINDS - {"loading"} and
              (kind == "other") == (ch != 4), "Unexpected score state")
        check(integer(eligible) and eligible <= 1, "Invalid eligibility flag")
        if kind in ("new", "reused", "building"):
            check(eligible, "Score without eligible pose")
        if kind in ("other", "empty", "occluded"):
            check(not eligible, "Unexpected eligible pose")
        check(all(integer(t, -horizon) for t in row[4:8]) and 0 <= shown < horizon
              and start <= received <= shown and start - 1000 <= done <= received + 1000,
              "Time outside observation or out of order")
        check(not parsed or shown >= parsed[-1]["shownUS"], "Display updates out of order")
        check(worker not in finishes or start >= finishes[worker], "Overlapping jobs on one worker")
        finishes[worker] = shown
        if ch in latest:
            previous, playhead = latest[ch]
            check(segment >= previous, "Stale segment")
            if segment == previous:
                check(head >= playhead, "Unmarked playhead cut")
            else:
                transitions[ch] += 1
        latest[ch] = (segment, head)
        parsed.append(dict(zip(FIELDS, row)))
    check(set(latest) == channels, "Missing active feed")
    check(all(transitions[ch] <= run["cuts"][ch-1] for ch in channels),
          "Unaccounted loop transition")
    return parsed

def overlap(rows, horizon=LENGTH):
    """Wall time with two displayed jobs outstanding, clipped to the study window.

    This excludes unreported computations. Receipt is the first timestamp on the
    UI thread, before painting. The result says nothing about CPU utilization.
    """
    edges = Counter()
    for row in rows:
        a, b = max(0, row["capturedUS"]), min(horizon, row["receivedUS"])
        if a < b:
            edges[a] += 1
            edges[b] -= 1
    last = depth = total = 0
    for t, delta in sorted(edges.items()):
        if depth == 2:
            total += t-last
        depth += delta
        check(0 <= depth <= 2, "Too many outstanding tasks")
        last = t
    check(depth == 0, "Unclosed job")
    return total


def channel(rows, key):
    """Use a timestamp sweep and cross-check the two-sample interval union."""
    if not rows:
        return None
    result = slots.channel(rows, key)
    if rows[0]["channel"] != 4:
        span, one, two = windows.feed(rows, key)[windows.SIZES.index(1000)]
        check((span, two) == (result["spanUS"], result["hitUS"]),
              "Sampling algorithms disagree")
        result["oneUS"], result["twoUS"] = one, two
    else:
        del result["spanUS"]
    del result["hitUS"]
    return result


def summary(run, rows):
    by_feed = [[r for r in rows if r["channel"] == i] for i in range(1, 5)]
    result = {k: run[k] for k in ("slot", "block", "feeds", "workers", "cuts", "discards")}
    elapsed = [r["shownUS"] - r["capturedUS"] for r in rows]
    result.update(updates=list(map(len, by_feed)), latencyUS=clock.percentiles(elapsed),
                  overlapUS=overlap(rows))
    check(run["workers"] == 2 or result["overlapUS"] == 0, "Single worker overlap")
    for key in CLOCKS:
        result[key] = [channel(s, key) for s in by_feed]
    pose = by_feed[3]
    kinds = Counter(r["kind"] for r in pose)
    eligible = sum(r["eligible"] for r in pose)
    fresh = kinds["new"]
    visible = fresh + kinds["reused"]
    result["pose"] = dict(eligible=eligible, shown=visible, new=fresh, reused=kinds["reused"],
                          sparse=kinds["sparse"], empty=kinds["empty"], held=kinds["occluded"],
                          building=kinds["building"])
    gap = result["playhead"][3]["gapP95US"]
    others = [s["gapP95US"] for s in result["playhead"][:3] if s is not None]
    result["timing"] = {
        "poseGap": gap is not None and gap <= LIMITS["poseP95US"],
        "visible": eligible > 0 and Fraction(visible, eligible) >= Fraction(str(LIMITS["visiblePerEligible"])),
        "new": Fraction(fresh * 1_000_000, LENGTH) >= Fraction(str(LIMITS["newPerSecond"])),
        "otherGaps": bool(others) and all(g is not None and g <= LIMITS["otherP95US"] for g in others),
    }
    return result


def retained(feed, base, measure):
    """A missing or zero reference cannot turn into an automatic pass."""
    check(measure in MEASURES, "Unknown observation target")
    if not feed["spanUS"] or not base["spanUS"]:
        return False
    value = Fraction(feed[measure], feed["spanUS"])
    reference = Fraction(base[measure], base["spanUS"])
    return (value > 0 and reference > 0 and
            100 * (value-reference) >= -LIMITS["allowedLossPP"])


def compare(pair):
    check(len(pair) == 2 and {r["workers"] for r in pair} == {1, 2} and
          len({(r["block"], r["feeds"]) for r in pair}) == 1, "Unpaired comparison")
    base, = [r for r in pair if r["workers"] == 1]
    for row in pair:
        row["baselineSlot"] = base["slot"]
        tests = list(row["timing"].values())
        for key in CLOCKS:
            for i, feed in enumerate(row[key][:3]):
                if feed is None:
                    continue
                flags = [retained(feed, base[key][i], kind) for kind in MEASURES]
                feed["keptOne"], feed["keptTwo"] = flags
                tests.extend(flags)
        check(len(tests) == 4*len(row["feeds"]), "Missing sampling checks")
        row.update(passed=sum(tests), required=len(tests), met=all(tests))


def aggregate(runs):
    groups = {}
    for n in (1, 2):
        selected = [r for r in runs if r["workers"] == n]
        met = {}
        for feeds in FEEDS:
            matched = [r for r in selected if r["feeds"] == feeds]
            check(len(matched) == 4 and len({r["block"] for r in matched}) == 4,
                  "Incomplete set of repetitions")
            met[feeds] = sum(r["met"] for r in matched)
        consistent = [size for size in (2, 3, 4)
                      if all(hits == 4 for key, hits in met.items() if len(key) == size)]
        groups[str(n)] = {
            "met": met,
            "consistentChannelCounts": consistent,
            "updates": sum(sum(r["updates"]) for r in selected),
            "cuts": sum(sum(r["cuts"]) for r in selected),
            "discards": sum(sum(r["discards"]) for r in selected),
        }
    return groups


def analyze(data, git_sources=False):
    schedule = design()
    check_sources(data, git_sources)
    raw = data["runs"]
    check(type(raw) is list and len(raw) == len(schedule), "Expected 56 runs")
    results, assets = [], {}
    for i, (run, cell) in enumerate(zip(raw, schedule), 1):
        rows = parse(run, i, cell)
        check(run["chrome"] == raw[0]["chrome"], "Browser changed between runs")
        runtime = [s for s in run["assets"] if s.startswith("/runtime/")]
        check(runtime == assets.setdefault("runtime", runtime), "Runtime changed")
        results.append(summary(run, rows))
        if i % 2 == 0:
            compare(results[-2:])
    return {
        "schema": 1, "scope": "matched-browser-worker-comparison",
        "revision": data["revision"], "chrome": raw[0]["chrome"],
        "platform": data["platform"], "arch": data["arch"],
        "durationMS": PLAN["durationMS"], "criteria": LIMITS,
        "feeds": list(FEEDS), "channels": PLAN["channels"],
        "totals": aggregate(results), "runs": results,
        "analysisSHA256": {path: sha(ROOT / path) for path in (
            "research/verify_workers.py", "research/verify_frame_clock.py",
            "research/verify_slots.py", "research/slot_windows.py")},
    }


def derive(path, git_sources=False):
    data = read(path)
    if path == TRACES:
        check(data["revision"] == MEASURED, "Unexpected published revision")
    report = analyze(data, git_sources)
    report["traceSHA256"] = sha(path)
    return (json.dumps(report, indent=2, allow_nan=False) + "\n").encode()

def web_summary(report):
    """Small, self-contained comparison. Exclude source paths and raw timestamps."""
    result = {k: report[k] for k in ("schema", "traceSHA256", "revision", "chrome", "arch",
                                     "durationMS", "feeds", "criteria", "totals")}
    result["runs"] = []
    for r in report["runs"]:
        row = {k: r[k] for k in ("slot", "block", "feeds", "workers", "updates", "cuts", "discards",
                                  "latencyUS", "overlapUS", "timing", "baselineSlot",
                                  "passed", "required", "met")}
        row["pose"] = {k: r["pose"][k] for k in ("eligible", "shown", "new")}
        for basis in CLOCKS:
            row[basis] = [
                None if s is None else {k: v for k, v in s.items() if k not in ("reversals", "repeats")}
                for s in r[basis]]
        result["runs"].append(row)
    return result


def verify_web(report, path=ROOT / "timing.html"):
    body = path.read_text(encoding="utf-8")
    found = re.findall(r'<script id="workerEvidence" type="application/json">\s*(.*?)\s*</script>',
                       body, re.S)
    check(len(found) == 1, "Expected a single worker comparison")
    embedded = json.loads(found[0], object_pairs_hook=clock.distinct)
    check(json.dumps(embedded, sort_keys=True) == json.dumps(web_summary(report), sort_keys=True),
          "Worker comparison differs from recorded measurements")


def save_local(name, git_sources=False):
    check(re.fullmatch(r"[a-z][a-z0-9-]{0,39}", name), "Use a local study name, not a path")
    folder = ROOT / "work" / name
    payload = derive(folder / "runs.json", git_sources)
    target = folder / "report.json"
    if target.exists():
        check(target.resolve() == target and target.read_bytes() == payload,
              "A different local report already exists")
    else:
        with target.open("xb") as f:
            f.write(payload)
    print("Checked local report", target)
    return json.loads(payload)


def main():
    cli = argparse.ArgumentParser(description=__doc__)
    cli.add_argument("--run", help="Name of a separate measurement inside work/")
    cli.add_argument("--git-sources", action="store_true", help="Verify the measured commit using Git")
    args = cli.parse_args()
    if args.run:
        report = save_local(args.run, args.git_sources)
    else:
        expected = derive(TRACES, args.git_sources)
        check(expected == REPORT.read_bytes(), "Worker report differs from the supplied trace")
        report = json.loads(expected)
        verify_web(report)
    print(len(SOFTWARE), "input hashes checked")
    print(len(report["runs"]), "runs,", sum(v["updates"] for v in report["totals"].values()), "updates")
    for n, summary_row in report["totals"].items():
        print(n, "worker(s), runs meeting every criterion out of four", summary_row["met"])


if __name__ == "__main__":
    try:
        main()
    except (OSError, ValueError, KeyError, TypeError, subprocess.CalledProcessError) as error:
        sys.exit(str(error))
