"""Rebuild the browser timing report from the three local, compressed trace directories.

The output contains counts and timing summaries only. See cadence-plan.json and
opportunity-plan.json for cohort selection, sampling and interpretation.
"""
import argparse
from collections import Counter, defaultdict
from hashlib import sha256
import gzip
import json
from math import ceil, isfinite
from pathlib import Path

ROOT = Path(__file__).resolve().parents[1]
PLAN = json.loads((ROOT / "research/cadence-plan.json").read_bytes())
OPPORTUNITY = json.loads((ROOT / "research/opportunity-plan.json").read_bytes())
CROSS = json.loads((ROOT / "research/crossover-plan.json").read_bytes())
FIELDS = ("channel media captured completed received shown compute provider policy kind "
          "loop eligible held sparse fresh reused domScore domLabel pressure limited").split()
BOOL_FIELDS = FIELDS[10:]
PREVIEW_MS = 8000


def check(condition, reason):
    if not condition:
        raise ValueError(reason)


def sha(file):
    return sha256(file.read_bytes()).hexdigest()


def measured_sources(suite):
    names = set("""
        dispatch.html dispatch.js dispatch-worker.js navigation.js studio.css
        cadence.js cadence-ui.js cadence.css telemetry.js gap.js gap-head.json expanded-head.json
        scene-policy.js track.js visual-live.js onnx-common.js browser-models.json i18n.js
        translations.js public-files.json media/scenes.json media/roads.json media/dispatch.json
        media/industrial.json media/fire-distance.json offline.py quickstart.py research/ort-web.json
        research/check-cadence.cjs research/cadence-plan.json
    """.split())
    if suite == "crossover":
        names.add("research/crossover-plan.json")
    return names | {f"media/{clip}.mp4" for clip in PLAN["models"]}


def verify_sources(data, suite, measured):
    # Never accept an incomplete inventory or a source path supplied by a trace.
    expected = measured_sources(suite)
    check(set(data["sources"]) == expected, "Unexpected measurement source list")
    check(data["sources"]["research/cadence-plan.json"] == sha(ROOT/"research/cadence-plan.json"),
          "Plan hash mismatch")
    if suite == "crossover":
        key = "research/crossover-plan.json"
        check(data["sources"][key] == sha(ROOT/key), "Follow-up plan changed")
    base = measured.resolve()
    for key in sorted(expected):
        path = base / key
        check(path.resolve() == path and path.is_file() and sha(path) == data["sources"][key],
              f"Measured file changed or missing: {key}")


def fraction(a, b):
    return round(a / b, 6) if b else None


def quantiles(xs):
    data = sorted(xs)
    if not data:
        return dict(p50=None, p95=None, max=None)
    return dict(p50=round(data[ceil(len(data)*0.50)-1], 3),
                p95=round(data[ceil(len(data)*0.95)-1], 3), max=round(data[-1], 3))


def interval_coverage(segments, duration, required):
    """Union length of start times with at least k samples, in milliseconds."""
    check(isfinite(duration) and duration > 0 and isinstance(required, int) and required > 0,
          "Invalid opportunity window")
    possible = covered = 0.0
    for ticks in segments:
        check(all(b > a for a, b in zip(ticks, ticks[1:])), "Rewind inside a segment")
        if len(ticks) < 2:
            continue
        t0, t1 = ticks[0], ticks[-1] - duration
        if t1 <= t0:
            continue
        possible += t1 - t0
        right = t0
        for i in range(len(ticks) - required + 1):
            left = max(t0, ticks[i+required-1]-duration)
            end = min(t1, ticks[i])
            if end > left:
                covered += max(0, end - max(right, left))
                right = max(right, end)
    return fraction(covered, possible), round(possible, 1)


def windows(rows):
    segments = []
    for r in rows:
        if not segments or r["loop"]:
            segments.append([])
        segments[-1].append(r["media"] * 1000)
    values = []
    for duration in OPPORTUNITY["durationsMS"]:
        one, possible = interval_coverage(segments, duration, 1)
        two, _ = interval_coverage(segments, duration, 2)
        values.append(dict(ms=duration, startSpanMS=possible, atLeastOne=one, atLeastTwo=two))
    return values


def motion(rows, seconds):
    counts = Counter(r["kind"] for r in rows)
    eligible = sum(r["eligible"] for r in rows)
    visible = sum(r["domScore"] for r in rows)
    check(visible == counts["new"] + counts["reused"] <= eligible, "Incorrect score denominator")
    return dict(eligible=eligible, visible=visible, fresh=counts["new"], reused=counts["reused"],
                noScore=len(rows)-visible, missingShare=fraction(len(rows)-visible, len(rows)),
                visiblePerEligible=fraction(visible, eligible), freshHz=fraction(counts["new"], seconds),
                held=sum(r["held"] for r in rows),
                heldShare=fraction(sum(r["held"] for r in rows), len(rows)),
                sparse=sum(r["sparse"] for r in rows),
                unclear=counts["occluded"], empty=counts["empty"], building=counts["building"])


def channel_stats(rows, pose, seconds):
    gaps = []
    for j, r in enumerate(rows):
        has_score = bool(r["fresh"] or r["reused"])
        check(r["domLabel"] and (r["domScore"] == has_score), "Status or readout disagreement")
        check(not has_score or r["eligible"], "Ineligible score")
        if not pose:
            check(r["kind"] == "other" and not (has_score or r["eligible"] or r["sparse"]),
                  "Motion flags on non-pose channel")
        else:
            allowed = {"new", "reused", "building", "sparse", "occluded", "empty"}
            check(r["kind"] in allowed, "Unknown motion state")
            check((r["kind"] == "new") == bool(r["fresh"]), "Incorrect new score")
            check((r["kind"] == "reused") == bool(r["reused"] and not r["fresh"]), "Incorrect reuse")
            if not has_score:
                expected = ("sparse" if r["sparse"] else "building" if r["eligible"] else
                            "occluded" if r["held"] else "empty")
                check(r["kind"] == expected, "Unexplained missing score")
            if r["loop"]:
                check(not (r["sparse"] or has_score), "State crossed a loop")
        if j and not r["loop"]:
            delta = r["media"] - rows[j - 1]["media"]
            check(delta > 0, "A rewind was not marked")
            gaps.append(delta * 1000)
            if pose:
                check((delta > 0.55) == bool(r["sparse"]), "Continuity state does not match media time")
    arrival = [r["shown"] - p["shown"] for p, r in zip(rows, rows[1:])]
    stats = dict(n=len(rows), hz=fraction(len(rows), seconds), nGaps=len(gaps),
                 gapMS=quantiles(gaps), over550=sum(x > 550 for x in gaps),
                 over1000=sum(x > 1000 for x in gaps),
                 arrivalMS=quantiles(arrival),
                 computeMS=quantiles(r["compute"] for r in rows),
                 completeMS=quantiles(r["completed"]-r["captured"] for r in rows),
                 receiveMS=quantiles(r["received"]-r["captured"] for r in rows),
                 displayMS=quantiles(r["shown"]-r["captured"] for r in rows),
                 pressure=sum(r["pressure"] for r in rows))
    if pose:
        stats["motion"] = motion(rows, seconds)
    return stats


def preview(rows):
    """Relative DOM submission time, score state, loop. No coordinates, frames or identifiers."""
    return [[round(row["shown"], 1), row["kind"], row["loop"]]
            for row in rows if row["shown"] < PREVIEW_MS]


def gate(channels, provider_ok=True):
    limits = PLAN["soakGate"]
    reasons = []
    check(any(c.get("motion") for c in channels), "No pose channel to evaluate")
    if not provider_ok:
        reasons.append("provider")
    for c in channels:
        timing = c["gapMS"]["p95"]
        m = c.get("motion")
        if timing is None or timing > limits["maxPoseGapP95" if m else "maxOtherGapP95"]:
            reasons.append(f"gap-{c['channel']}")
        if m:
            if not m["eligible"] or m["visible"]/m["eligible"] < limits["minVisiblePerEligible"]:
                reasons.append(f"coverage-{c['channel']}")
            if m["freshHz"] < limits["minFreshPerSecond"]:
                reasons.append(f"new-{c['channel']}")
    return dict(passed=not reasons, missed=reasons)


def history(rows):
    # Each minute retains only pairs whose DOM submissions are both in the bin.
    # The full trial also counts within-loop pairs across minute boundaries.
    bins = defaultdict(list)
    for row in rows:
        bins[int(row["shown"]//60000)].append(row)
    minutes = []
    for i, sample in sorted(bins.items()):
        gaps = [(v["media"]-u["media"])*1000 for u, v in zip(sample, sample[1:]) if not v["loop"]]
        minutes.append(dict(minute=i+1, n=len(sample), gapP95=quantiles(gaps)["p95"],
                            displayP95=quantiles(r["shown"]-r["captured"] for r in sample)["p95"],
                            visible=sum(r["domScore"] for r in sample),
                            eligible=sum(r["eligible"] for r in sample),
                            fresh=sum(r["fresh"] for r in sample)))
    return minutes


def complete_loops(rows):
    segments = []
    active = None
    for row in rows:
        if row["loop"]:
            if active:
                segments.append(active)
            active = []
        if active is not None:
            active.append(row)
    waits = []
    for segment in segments:
        first = next((r for r in segment if r["fresh"]), None)
        if first is not None:
            waits.append((first["media"]-segment[0]["media"])*1000)
    return dict(complete=len(segments), withoutFresh=len(segments)-len(waits),
                firstNewMS=quantiles(waits))


def designed_jobs(suite):
    jobs = []

    def add(provider, cohort, seconds, block=0, key=""):
        layout, policy = cohort
        jobs.append(dict(trial=len(jobs)+1, provider=provider, layout=layout, policy=policy,
                         seconds=seconds, block=block, check=key))

    if suite == "regression":
        for label in PLAN["regression"]:
            add(PLAN["regressionProvider"], PLAN["checks"][label], PLAN["trialSeconds"], key=label)
    elif suite == "crossover":
        for i, (provider, reverse) in enumerate(PLAN["blockOrder"], start=1):
            for layout in CROSS["order"][::(-1 if reverse else 1)]:
                add(provider, (layout, CROSS["policy"]), PLAN["trialSeconds"], i)
    elif suite in {"matrix", "soak"}:
        for i, (provider, reverse) in enumerate(PLAN["blockOrder"], start=1):
            if suite == "soak":
                add(provider, PLAN["soak"], PLAN["soakSeconds"], i)
            else:
                for cohort in PLAN["block"][::(-1 if reverse else 1)]:
                    add(provider, cohort, PLAN["trialSeconds"], i)
    else:
        raise ValueError("Unrecognized suite")
    return jobs


def summarize_run(raw, job, suite):
    check(raw["task"] == job, "Trial configuration differs from the plan")
    check(raw["fields"] == FIELDS, "Trace schema changed")
    clips = (CROSS["clips"] if suite == "crossover" and job["layout"] == CROSS["layout"]
             else PLAN["inputs"][job["layout"]])
    seconds = job["seconds"]
    check(raw["rows"] and len(raw["config"]) == 4, "Missing channel data")
    check(not any(raw[k] for k in ["blocked", "pageErrors", "unexpected", "hidden", "stopped"])
          and raw["erased"], "Invalid run, inspect worker, tab and network logs")
    for key in ("cuts", "discard"):
        check(len(raw[key]) == 4 and all(isinstance(n, int) and n >= 0 for n in raw[key]),
              "Bad boundary count")
    check(len(raw["thermal"]) == (31 if suite == "soak" else 3), "Thermal polling count")
    check(all(v in (None, "nominal", "fair", "serious", "critical") for v in raw["thermal"]),
          "Unknown OS thermal state")
    labels = set()
    by_channel = defaultdict(list)
    previous = None
    for values in raw["rows"]:
        check(len(values) == len(FIELDS), "Truncated row")
        r = dict(zip(FIELDS, values))
        channel = r["channel"]
        check(channel in (1, 2, 3, 4) and clips[channel-1], "Inactive channel update")
        check(all(isinstance(r[k], (float, int)) and isfinite(r[k]) for k in FIELDS[1:7]),
              "Non-finite clock")
        check(all(r[k] in (0, 1) for k in BOOL_FIELDS) and r["limited"] == 0, "Unexpected flag")
        check(r["policy"] == job["policy"], "Policy changed")
        check(r["provider"] in ("WASM", "WebGPU"), "Unknown execution provider")
        labels.add(r["provider"])
        check(0 <= r["shown"] < seconds * 1000 and r["media"] >= 0, "Outside observation window")
        # Offset of the two monotonic clocks is rounded in Chrome. Include a
        # result captured before t0 only if its DOM submission lies inside.
        check(r["captured"] <= r["completed"] <= r["received"] + 0.25 and
              r["received"] <= r["shown"] and r["compute"] >= 0, "Clock reversal")
        check(previous is None or r["captured"] >= previous, "More than one main frame in flight")
        previous = r["shown"]
        by_channel[channel].append(r)
    check(labels == set(raw["labels"]), "Incorrect backend labels")
    provider_ok = labels == {job["provider"]}
    check(raw["validProvider"] == provider_ok, "Incorrect fallback report")
    check(raw["graphCount"] == len({PLAN["models"][c] for c in clips if c}), "Graph count")
    channels = []
    for idx, clip in enumerate(clips):
        if not clip:
            check(raw["config"][idx][0] == "off", "Unplanned active feed")
            continue
        rows = by_channel[idx+1]
        check(len(rows) >= 2, "No usable samples for an active channel")
        model = PLAN["models"][clip]
        speed = 0.25 if job["layout"] == "quarter" and idx == 3 else 1
        check(raw["config"][idx] == [clip, model, speed, True, True],
              "Source, model, rate, loop or camera setting changed")
        stat = channel_stats(rows, model == "multi", seconds)
        stat.update(channel=idx+1, clip=clip, loops=raw["cuts"][idx], discarded=raw["discard"][idx])
        check(abs(stat["loops"]-sum(r["loop"] for r in rows)) <= 1,
              "Unexplained loop boundary")
        if suite == "crossover" and model == "multi":
            stat["cycles"] = complete_loops(rows)
        if suite == "matrix":
            stat["preview"] = preview(rows)
        if job["layout"] == "four" and model != "multi":
            stat["opportunity"] = windows(rows)
        if suite == "soak":
            stat["minutes"] = history(rows)
            check(len(stat["minutes"]) == 30, "Missing observation minute")
        channels.append(stat)
    output = dict(job, labels=sorted(labels), validProvider=provider_ok, thermal=raw["thermal"],
                  n=len(raw["rows"]), channels=channels)
    if suite == "soak":
        output["gate"] = gate(channels, provider_ok)
    return output


def summarize(root, suites=("regression", "matrix", "soak"), measured=ROOT):
    check("crossover" not in suites or len(suites) == 1, "Keep the follow-up separate")
    stamp = None
    reports = {}
    browsers = set()
    adapters = {}
    for suite in suites:
        loc = root / suite
        data = json.loads((loc / "manifest.json").read_bytes())
        identity = {k: data[k] for k in ("revision", "sources")}
        stamp = stamp or identity
        check(stamp == identity, "Cannot pool different builds")
        check(data["suite"] == suite and data["jobs"] == designed_jobs(suite), "Design or order mismatch")
        verify_sources(data, suite, measured)
        runs = []
        check(len(list(loc.glob("*.json.gz"))) == len(data["jobs"]), f"Incomplete {suite}")
        for job in data["jobs"]:
            trace = loc / f"{job['trial']:02d}.json.gz"
            with gzip.open(trace) as stream:
                raw = json.load(stream)
            browsers.add(raw["chrome"])
            if raw["hardware"]:
                safe = {k: raw["hardware"].get(k) for k in ("vendor", "architecture", "fallback")}
                adapters[json.dumps(safe, sort_keys=True)] = safe
            row = summarize_run(raw, job, suite)
            row["traceSHA256"] = sha(trace)
            runs.append(row)
            del raw
        reports[suite] = runs
    all_rows = [run for runs in reports.values() for run in runs]
    return dict(schema=1, **stamp, previewMS=PREVIEW_MS,
                analysis={"research/summarize_cadence.py": sha(Path(__file__)),
                          "research/opportunity-plan.json": sha(ROOT/"research/opportunity-plan.json")},
                chrome=sorted(browsers), adapters=list(adapters.values()),
                trials=len(all_rows), seconds=sum(r["seconds"] for r in all_rows),
                updates=sum(r["n"] for r in all_rows), disagreements=0, blocked=0, pageErrors=0,
                limits=PLAN["soakGate"], **reports)


if __name__ == "__main__":
    cli = argparse.ArgumentParser(description=__doc__)
    cli.add_argument("root", type=Path, help="Directory with regression/, matrix/ and soak/")
    cli.add_argument("output", type=Path)
    cli.add_argument("--suite", action="append", choices=["regression", "matrix", "soak", "crossover"])
    cli.add_argument("--measured", type=Path, default=ROOT,
                     help="Source tree where the measurement driver ran")
    args = cli.parse_args()
    result = summarize(args.root, args.suite or ("regression", "matrix", "soak"), args.measured)
    args.output.write_text(json.dumps(result, separators=(",", ":")) + "\n", encoding="utf-8")
    print(result["trials"], "trials,", result["updates"], "displayed updates")
