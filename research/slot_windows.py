"""Secondary, descriptive sampling windows. Never used to change the study criteria."""
import json
from pathlib import Path
import re
from collections import Counter

if __package__:
    from . import verify_slots as study
else:
    import verify_slots as study

ROOT = study.ROOT
OUTPUT = ROOT / "outputs/slot-windows.json"
DESIGN = ROOT / "research/opportunity-plan.json"
SIZES = tuple(study.read(DESIGN)["durationsMS"])
check, sha = study.require, study.sha


def integrate(groups, width):
    """Sweep endpoints to count admissible start times with >=1 and >=2 samples."""
    check(study.integer(width, 1), "Use a positive window in microseconds")
    span = single = double = 0
    for samples in groups:
        if not samples:
            continue
        check(all(study.integer(t) for t in samples), "Invalid timestamp")
        check(all(b >= a for a, b in zip(samples, samples[1:])), "Separate timestamp resets")
        left, right = samples[0], samples[-1]-width
        if right <= left:
            continue
        span += right-left
        events = Counter()
        events[left] = events[right] = 0
        for time in set(samples):
            lo = max(time-width, left)
            hi = min(time, right)
            if lo < hi:
                events[lo] += 1
                events[hi] -= 1
        count, prev = 0, left
        for x in sorted(events):
            if count >= 1:
                single += x-prev
            if count >= 2:
                double += x-prev
            count += events[x]
            prev = x
        check(count == 0, "Unclosed interval")
    check(0 <= double <= single <= span, "Invalid observation length")
    return [span, single, double]


def feed(rows, key):
    groups = []
    prev = None
    for row in rows:
        time = row[key+"US"]
        if row["segment"] != prev or groups[-1][-1] > time:
            groups.append([])
        groups[-1].append(time)
        prev = row["segment"]
    return [integrate(groups, size*1000) for size in SIZES]


def derive():
    check(SIZES == (250, 500, 1000, 1500, 2000), "Window choices changed")
    check(study.derive(study.TRACES) == study.REPORT.read_bytes(), "Recompute the primary report")
    report = study.read(study.REPORT)
    result = []
    for primary, run in zip(report["runs"], study.read(study.TRACES)["runs"], strict=True):
        rows = study.parse(run, primary["slot"], primary["policy"])
        extra = {"slot": run["slot"]}
        for key in study.CLOCKS:
            panels = []
            for ch in range(3):
                stats = feed([r for r in rows if r["channel"] == ch+1], key)
                main = primary[key][ch]
                span, _, two = stats[SIZES.index(1000)]
                check(span == main["spanUS"] and two == main["hitUS"], "One-second result changed")
                panels.append(stats)
            extra[key] = panels
        result.append(extra)
    summary = {
        "schema": 1, "scope": "post-hoc-sampling-opportunities",
        "unit": "microseconds of eligible start time, summed within continuous segments",
        "channels": ["roof", "tipper", "crane"],
        "durationsMS": list(SIZES),
        "layout": "runs[slot-1][clock][channel-1][durationIndex][fieldIndex]",
        "fields": ["spanUS", "atLeastOneUS", "atLeastTwoUS"],
        "zeroSpan": "Unavailable. Never substitute zero percent.",
        "traceSHA256": sha(study.TRACES), "primarySHA256": sha(study.REPORT),
        "definitionSHA256": sha(DESIGN), "analysisSHA256": sha(Path(__file__).resolve()),
        "runs": result,
    }
    return (json.dumps(summary, indent=2, allow_nan=False)+"\n").encode()


def web_summary(result):
    return {k: result[k] for k in ("durationsMS", "runs", "traceSHA256")}


def verify_web(result):
    text = (ROOT/"timing.html").read_text(encoding="utf-8")
    match = re.findall(r'<script id="windowEvidence" type="application/json">\s*(.*?)\s*</script>', text, re.S)
    check(len(match) == 1 and json.loads(match[0], object_pairs_hook=study.clock.distinct)
          == web_summary(result), "Sampling controls differ from the secondary analysis")


if __name__ == "__main__":
    expected = derive()
    check(OUTPUT.read_bytes() == expected, "Check sampling window report")
    verify_web(json.loads(expected))
    print("480 channel, duration and clock combinations verified. All 96 original one-second pairs match.")
