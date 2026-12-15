"""Rebuild the viewport crossover and check chart data without network or models."""

import argparse
from collections import Counter
from itertools import permutations
import json
from pathlib import Path
import re
from statistics import median
import subprocess

if __package__:
    from . import verify_frame_clock as clock
else:
    import verify_frame_clock as clock

ROOT, read, require, integer, sha = clock.ROOT, clock.read, clock.require, clock.integer, clock.sha
DESIGN = ROOT / "research/viewport-plan.json"
PLAN = read(DESIGN)
TRACES = ROOT / "research/viewport-runs.json"
REPORT = ROOT / "outputs/viewport-study.json"
ROLES = ("visible", "all", "outside")
SOURCES = {"research/viewport-plan.json", "research/measure-viewport.cjs"}
SESSION_KEYS = set("slot chrome assets hidden wrong stale running cleared blocks".split())
BLOCK_KEYS = set("condition visibility checks geometryErrors cuts discards samples rows".split())


def role(condition, channel):
    if condition == "all":
        return "all"
    return "visible" if PLAN["expectedVisible"][condition][channel-1] else "outside"


def verify_plan():
    require(PLAN["columns"] == clock.PLAN["columns"] and PLAN["policy"] == "round"
            and PLAN["blockMS"] == 30000 and PLAN["settleMS"] == 4000
            and PLAN["viewport"] == clock.PLAN["config"]["viewport"], "Design differs from the pilot")
    require(PLAN["expectedVisible"] == {"top": [1,1,0,0], "bottom": [0,0,1,1], "all": [1,1,1,1]},
            "Row visibility changed")
    require(sorted(map(tuple, PLAN["orders"])) == sorted(permutations(["top", "all", "bottom"])),
            "Incomplete order counterbalancing")


def summary(rows):
    s = clock.statistics(rows)
    return dict(updates=s["updates"], paired=s["paired"], unavailable=s["unavailable"],
                outside25=s["halfFrameOrMore"], absoluteUS=s["absoluteDifferenceUS"]["p50"],
                domUS=s["captureToDomUS"]["p50"])


def verify_session(session, slot):
    """Keep playback, trial and scroll order separate. No pair spans two time blocks."""
    require(type(session) is dict and set(session) == SESSION_KEYS
            and integer(session["slot"]) and session["slot"] == slot, "Session fields or order")
    blocks = session["blocks"]
    require(type(blocks) is list and len(blocks) == 3, "Incomplete session")
    totals = {}
    previous = {}
    for index, block in enumerate(blocks):
        require(type(block) is dict and set(block) == BLOCK_KEYS, "Unexpected block fields")
        condition = block["condition"]
        require(condition == PLAN["orders"][slot-1][index], "Unexpected scroll order")
        require(block["visibility"] == PLAN["expectedVisible"][condition]
                and all(integer(v) for v in block["visibility"])
                and integer(block["checks"]) and block["checks"] == block["samples"]
                and integer(block["geometryErrors"]) and block["geometryErrors"] == 0,
                "Incomplete viewport checks")
        samples = clock.verify_updates({**session, **block}, slot, PLAN["blockMS"])
        for r in samples:
            key = r["channel"]
            require(r["segment"] >= previous.get(key, 0), "Older channel segment")
            previous[key] = r["segment"]
        totals[condition] = dict(checks=block["checks"], cuts=sum(block["cuts"]),
                                 discards=sum(block["discards"]),
                                 channels=[summary([r for r in samples if r["channel"] == k])
                                           for k in range(1,5)])
    return totals


def subtract(a, b):
    return a-b if a is not None and b is not None else None


def middle(values):
    finite = [v for v in values if v is not None]
    if not finite:
        return None
    result = median(finite)
    return int(result) if int(result) == result else result


def by_channel(sessions, channel):
    """First summarize each condition *within* a session, then pair medians."""
    rows = []
    for slot, session in enumerate(sessions, 1):
        data = {role(k, channel): v["channels"][channel-1] for k, v in session.items()}
        require(set(data) == set(ROLES), "Missing matched condition")
        outside = data["outside"]["absoluteUS"]
        rows.append(dict(slot=slot, **data,
                         outsideMinusVisibleUS=subtract(outside, data["visible"]["absoluteUS"]),
                         outsideMinusAllUS=subtract(outside, data["all"]["absoluteUS"])))
    per_role = {}
    for key in ROLES:
        entries = [r[key] for r in rows]
        counts = {field: sum(e[field] for e in entries)
                  for field in ("updates", "paired", "unavailable", "outside25")}
        per_role[key] = dict(**counts, medianOfMediansUS=middle(e["absoluteUS"] for e in entries),
                             medianOfDomMediansUS=middle(e["domUS"] for e in entries))
    shifts = [r["outsideMinusVisibleUS"] for r in rows if r["outsideMinusVisibleUS"] is not None]
    return dict(channel=channel, clip=clock.PLAN["clips"][channel-1], sessions=rows,
                conditions=per_role, comparisons=len(shifts), larger=sum(v>0 for v in shifts),
                smaller=sum(v<0 for v in shifts), tied=sum(v==0 for v in shifts),
                medianPairedDifferenceUS=middle(shifts),
                medianOutsideMinusAllUS=middle(r["outsideMinusAllUS"] for r in rows))


def analyze(study, git_sources=False):
    verify_plan()
    require(type(study) is dict and set(study) == {"schema", "revision", "platform", "arch",
                                                 "baseStudy", "sourceSHA256", "sessions"}
            and integer(study["schema"]) and study["schema"] == 1, "Unexpected study fields")
    require(study["revision"] is None or re.fullmatch(r"[a-f0-9]{40}", study["revision"]),
            "Unrecognized source revision")
    require(set(study["sourceSHA256"]) == SOURCES, "Incorrect measurement sources")
    for key in sorted(SOURCES):
        require(sha(ROOT/key) == study["sourceSHA256"][key], "Plan or runner changed")
        if git_sources:
            require(study["revision"] is not None, "Run has no Git source")
            raw = subprocess.check_output(["git", "cat-file", "blob", study["revision"]+":"+key], cwd=ROOT)
            require(clock.sha256(raw).hexdigest() == sha(ROOT/key), "Git source mismatch")
    require(study["baseStudy"] == PLAN["firstStudySHA256"] == sha(clock.TRACES), "Wrong pilot")
    clock.analyze(read(clock.TRACES), git_sources)
    require(study["platform"] in {"darwin", "linux", "win32"}
            and study["arch"] in {"x64", "arm64", "arm", "ia32"}, "Unrecognized host platform")
    runs = study["sessions"]
    require(type(runs) is list and len(runs) == len(PLAN["orders"]), "Incomplete balanced study")
    sessions = [verify_session(run,i) for i,run in enumerate(runs,1)]
    require(len({r["chrome"] for r in runs}) == 1, "Different browser versions")
    channels = [by_channel(sessions,i) for i in range(1,5)]
    totals = Counter()
    for session in sessions:
        for block in session.values():
            for key in ("checks", "cuts", "discards"):
                totals[key] += block[key]
    totals["paired"] = sum(s["paired"] for c in channels for s in c["conditions"].values())
    totals["updates"] = sum(s["updates"] for c in channels for s in c["conditions"].values())
    totals["comparisons"] = sum(c["comparisons"] for c in channels)
    totals["larger"] = sum(c["larger"] for c in channels)
    require(totals["checks"] == totals["updates"], "Incomplete geometry coverage")
    return dict(schema=1, scope="exploratory-viewport-crossover", revision=study["revision"],
                platform=study["platform"], arch=study["arch"], chrome=runs[0]["chrome"],
                provider=clock.PLAN["config"]["provider"], policy=PLAN["policy"],
                sessions=len(sessions), blocks=len(sessions)*3, blockMS=PLAN["blockMS"],
                measuredSources=len(SOURCES)+len(clock.SOFTWARE),
                totals=dict(totals), channels=channels,
                analysisSHA256=sha(Path(__file__)), clockAnalysisSHA256=sha(Path(clock.__file__)))


def derive(path, git_sources=False):
    result = analyze(read(path), git_sources)
    result["traceSHA256"] = sha(path)
    return (json.dumps(result, indent=2, allow_nan=False)+"\n").encode()


def web_summary(result):
    def compact(values, median_key):
        return {key: dict(offset=values[key][median_key], n=values[key]["updates"]) for key in ROLES}
    return dict(orders=PLAN["orders"], totals=result["totals"],
                channels=[dict(
                    channel=c["channel"], pairedUS=c["medianPairedDifferenceUS"],
                    **compact(c["conditions"], "medianOfMediansUS"),
                    runs=[dict(pairedUS=s["outsideMinusVisibleUS"], **compact(s, "absoluteUS"))
                          for s in c["sessions"]]
                ) for c in result["channels"]])


def verify_web(result):
    page = (ROOT / "timing.html").read_text(encoding="utf-8")
    spans = re.findall(r'<script id="viewportEvidence" type="application/json">(.*?)</script>', page, re.S)
    require(len(spans) == 1, "Missing viewport chart data")
    content = json.loads(spans[0], object_pairs_hook=clock.distinct)
    require(json.dumps(content,sort_keys=True) == json.dumps(web_summary(result),sort_keys=True),
            "Chart differs from the paired comparison")


def main():
    cli = argparse.ArgumentParser(description=__doc__)
    cli.add_argument("--run", help="Summarize a local, non-public run below work/")
    cli.add_argument("--git-sources", action="store_true", help="Check measured files in Git")
    args = cli.parse_args()
    if args.run:
        require(re.fullmatch(r"[a-z][a-z0-9-]{0,39}", args.run), "Use a study code")
        folder = ROOT / "work" / args.run
        report = derive(folder / "runs.json", args.git_sources)
        with (folder / "report.json").open("xb") as f:
            f.write(report)
    else:
        report = derive(TRACES, args.git_sources)
        require(report == REPORT.read_bytes(), "Report and measurements differ")
        verify_web(json.loads(report))
    result = json.loads(report)
    totals = result["totals"]
    print(result["sessions"], "sessions,", result["blocks"], "blocks,", totals["checks"], "viewport checks")
    print(totals["larger"], "of", totals["comparisons"], "paired medians larger outside the viewport")
    print(result["measuredSources"], "source hashes verified")


if __name__ == "__main__":
    main()
