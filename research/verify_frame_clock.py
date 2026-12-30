"""Verify/recompute the four-channel clock pilot. No model or network needed."""
import argparse
from collections import Counter, defaultdict
from hashlib import sha256
import json
from pathlib import Path
import re
import subprocess

ROOT = Path(__file__).resolve().parents[1]
PLAN = json.loads((ROOT / "research/frame-clock-plan.json").read_bytes())
TRACES = ROOT / "research/frame-clock-runs.json"
REPORT = ROOT / "outputs/frame-clock.json"
PILOT_REVISION = "f5e81e5c063588ff28f5059beef89d4feecee6b4"
PILOT_SCRIPT = ROOT / "research/clock-v1/dispatch.js.txt"
PILOT_SHA = "4ee4963a2ad6a717834b3ef0978a39824672b926c4d487addcd5ea706bbd10fb"
SHARED_LAUNCHERS = {
    "offline.py": "e1d5299138a840a23462a3df4680b04e46f7a41a2c5220daee4b4af4d48062d4",
    "quickstart.py": "fef16786c9cfd458d76a25519aec94406d0ea069675f15f65f8679795d4f3b19",
}
SHARED_STYLES = {
    "fall-review.css": "253d1508f834d9774e9af623cd547077bb932c68a8ae6fcf7d8429a875b035d8",
    "studio.css": "86469e793162b6a5b2f8212cbe82c4888d464e633e6bfbf1747589fad8042945",
}
SHARED_UI = {
    **SHARED_STYLES,
    **SHARED_LAUNCHERS,
    "navigation.js": "8eb933aebab384c79f8cf5dc4c64fc2da970d3c60dbdae8e55370ab0d7af5324",
    "translations.js": "c4bb5d08c1d47d633a92f85ed2fb88bd5bd61625545154a523de0890a1c5cdd5",
}
PILOT_INPUTS = {
    **SHARED_UI,
    "dispatch.js": PILOT_SHA,
    "dispatch.html": "c16e28926f3562a6efd278412326fcb9949a965f016fd1227bb4d56195342997",
    "public-files.json": "36030590f0f8e69b72b4818e11a3ed55955fe76ff28d3305ae29841c3096eec9",
}
SOFTWARE = set("""
browser-models.json cadence-ui.js cadence.css cadence.js dispatch-review.js dispatch-worker.js
dispatch.html dispatch.js expanded-head.json expanded-report.json fall-player.js fall-review-labels.js
fall-review.css frame-clock.css frame-clock.js gap-head.json gap-summary.json gap.js i18n.js
media/dispatch.json media/distance.json media/fire-distance.json media/industrial.json
media/roads.json media/scenes.json navigation.js offline.py onnx-common.js outputs/dispatch.json
public-files.json quickstart.py research/frame-clock-plan.json research/measure-frame-clock.cjs
research/ort-web.json scene-policy.js studio.css telemetry.js track.js translations.js visual-live.js
""".split()) | {f"media/{k}.mp4" for k in PLAN["clips"]}
KINDS = {"other", "new", "reused", "sparse", "empty", "occluded", "building", "loading"}
RUN_KEYS = set("""slot policy chrome assets cleared rows cuts discards stale wrong hidden
                  samples running""".split())


def require(ok, message):
    if not ok:
        raise ValueError(message)


def distinct(pairs):
    require(len(pairs) == len(dict(pairs)), "Repeated JSON key")
    return dict(pairs)


def read(path):
    require(path.resolve() == path and path.is_file(), "Missing file or symlink")
    return json.loads(path.read_bytes(), object_pairs_hook=distinct)


def sha(path):
    return sha256(path.read_bytes()).hexdigest()


def integer(n, lower=0):
    return type(n) is int and lower <= n < 2**53


def quantile(values, p):
    """Nearest rank for integer percentiles. Retain signed differences."""
    if not values:
        return None
    return sorted(values)[(len(values)*p+99)//100 - 1]


def percentiles(values):
    return {f"p{p}": quantile(values, p) for p in [50, 95]}


def statistics(rows):
    """Input maps include slot, since identical clip time recurs in each trial."""
    deltas, completion, tail, total = [], [], [], []
    points = set()
    prior = {}
    regressions = 0
    for r in rows:
        pts = r["frameUS"]
        if pts is not None:
            key = (r["slot"], r["channel"], r["segment"])
            deltas.append(pts - r["playheadUS"])
            points.add((*key, pts))
            regressions += int(pts < prior.get(key, 0))
            prior[key] = pts
        completion.append(r["completedUS"] - r["capturedUS"])
        tail.append(r["shownUS"] - r["completedUS"])
        total.append(r["shownUS"] - r["capturedUS"])
    absolute = [abs(d) for d in deltas]
    return dict(
        updates=len(rows), paired=len(deltas), unavailable=len(rows)-len(deltas),
        distinctFramesWithinSegments=len(points), repeatedWithinSegments=len(deltas)-len(points),
        regressionsWithinSegments=regressions,
        signedFrameMinusPlayheadUS=percentiles(deltas),
        absoluteDifferenceUS=percentiles(absolute),
        halfFrameOrMore=sum(d >= 25000 for d in absolute),
        maximumAbsoluteUS=max(absolute, default=None),
        captureToCompletionUS=percentiles(completion),
        completionToDomUS=percentiles(tail),
        captureToDomUS=percentiles(total),
        kinds=dict(sorted(Counter(r["kind"] for r in rows).items())),
    )


def verify_trial(run, slot):
    require(type(run) is dict and set(run) == RUN_KEYS, "Unexpected measurement fields")
    require(integer(run["slot"]) and run["slot"] == slot
            and run["policy"] == PLAN["order"][slot-1], "Trial order changed")
    return verify_updates(run, slot, PLAN["durationMS"])


def verify_updates(run, slot, duration_ms):
    """Validate one contiguous clock block after its study-specific design checks."""
    require(all(integer(run[k]) and run[k] == 0 for k in ("stale", "wrong", "hidden"))
            and run["cleared"] is True and run["running"] is True, "Invalid execution")
    for k in ("cuts", "discards"):
        require(type(run[k]) is list and len(run[k]) == 4 and all(map(integer, run[k])),
                "Invalid boundary counts")
    require(re.fullmatch(r"\d+(?:\.\d+){2,3}", run["chrome"]), "Unrecognized browser version")
    require(type(run["rows"]) is list and integer(run["samples"], 1)
            and run["samples"] == len(run["rows"]), "Updates and trace rows differ")
    require(type(run["assets"]) is list and run["assets"] == sorted(set(run["assets"])),
            "Expected a unique list of assets")
    model = read(ROOT / "browser-models.json")
    requested = {"/weights/" + model[key][0] for key in PLAN["models"]}
    runtime = {"/runtime/" + k for k in read(ROOT / "research/ort-web.json")}
    require(requested <= set(run["assets"]) <= requested | runtime
            and any(f.endswith(".wasm") for f in run["assets"]), "Unverified execution asset")
    fields = PLAN["columns"]
    step = 1000000 // PLAN["fps"]
    parsed, last, cuts = [], {}, Counter()
    for row in run["rows"]:
        require(type(row) is list and len(row) == len(fields), "Unexpected clock fields")
        r = dict(zip(fields, row))
        channel, segment = r["channel"], r["segment"]
        require(integer(channel,1) and channel <= 4 and integer(segment), "Invalid channel or segment")
        limit = PLAN["frames"][channel-1] * step
        frame = r["frameUS"]
        require(frame is None or (integer(frame) and frame < limit and frame % step == 0),
                "Unknown frame time")
        require(integer(r["playheadUS"]) and r["playheadUS"] <= limit, "Invalid playhead")
        require(r["kind"] in KINDS and ((r["kind"] == "other") == (channel != 4)),
                "Unexpected motion state")
        require(all(integer(r[k], -60_000_000) for k in fields[4:8]), "Invalid timestamp")
        a, b, c, d = row[4:8]
        require(0 <= d < 1000*duration_ms and a <= c <= d and a-1000 <= b <= c+1000,
                "Clock order or observation window changed")
        require(not parsed or a >= parsed[-1]["shownUS"], "Overlapping worker jobs")
        if channel in last:
            previous = last[channel]
            require(segment >= previous["segment"], "Stale segment")
            if segment == previous["segment"]:
                require(r["playheadUS"] >= previous["playheadUS"], "Playhead crossed a cut")
            else:
                cuts[channel] += 1
        last[channel] = r
        parsed.append(dict(slot=slot, **r))
    require(set(last) == {1,2,3,4}, "Missing channel")
    require(all(cuts[c] <= run["cuts"][c-1] for c in last), "Unaccounted segment transition")
    return parsed


def gap_sensitivity(rows):
    """Exploratory diagnostic. No replay of a model or fresh alert labels."""
    counts = {k: 0 for k in ("eligiblePairs", "missingFramePairs", "breakBoth",
                              "breakPlayheadOnly", "breakFrameOnly", "continuousBoth")}
    previous = None
    for row in rows:
        if row["channel"] != 4:
            continue
        before, previous = previous, row
        if before is None or (before["slot"], before["segment"]) != (row["slot"], row["segment"]):
            continue
        if row["frameUS"] is None or before["frameUS"] is None:
            counts["missingFramePairs"] += 1
            continue
        counts["eligiblePairs"] += 1
        play = row["playheadUS"] - before["playheadUS"] > 550000
        frame = row["frameUS"] - before["frameUS"] > 550000
        if play and frame:
            counts["breakBoth"] += 1
        elif play:
            counts["breakPlayheadOnly"] += 1
        elif frame:
            counts["breakFrameOnly"] += 1
        else:
            counts["continuousBoth"] += 1
    return counts


def measured_ui(study, key, measured):
    """Use a historical viewer asset only when the measurement pinned it."""
    long_run = study["revision"] == "f5524b428e872ccb7eadb8e6e91d9f6ca9bbcb99"
    if ((study["revision"] == measured and key in SHARED_UI)
            or (long_run and (key in SHARED_LAUNCHERS or key in SHARED_STYLES))):
        source = PILOT_SCRIPT.with_name(key + ".txt")
        require(source.resolve() == source and source.is_file() and
                study["sourceSHA256"][key] == SHARED_UI[key] == sha(source),
                "Changed shared viewer snapshot")
        return source
    return ROOT / key


def local_source(study, key):
    """Use the archived monitor for the published revision only."""
    if key in PILOT_INPUTS and study["revision"] == PILOT_REVISION:
        require(study["sourceSHA256"][key] == PILOT_INPUTS[key], "Wrong pilot source manifest")
        source = PILOT_SCRIPT if key == "dispatch.js" else PILOT_SCRIPT.with_name(key + ".txt")
        require(source.resolve() == source and sha(source) == PILOT_INPUTS[key],
                "Changed pilot monitor snapshot")
        return source
    return ROOT / key


def analyze(study, git_sources=False):
    require(type(study) is dict and set(study) == {"schema", "revision", "sourceSHA256", "platform",
                                                  "arch", "runs"}, "Unexpected study fields")
    require(integer(study["schema"]) and study["schema"] == 1, "Unknown schema")
    require(study["revision"] is None or re.fullmatch(r"[0-9a-f]{40}", study["revision"]),
            "Invalid revision")
    require(study["platform"] in {"darwin", "linux", "win32"} and
            study["arch"] in {"x64", "arm64", "arm", "ia32"}, "Unknown platform")
    require(set(study["sourceSHA256"]) == SOFTWARE, "Incomplete source manifest")
    if git_sources:
        require(study["revision"] is not None, "No measured Git revision")
    for k in sorted(SOFTWARE):
        if git_sources:
            raw = subprocess.check_output(["git", "cat-file", "blob", study["revision"]+":"+k], cwd=ROOT)
            digest = sha256(raw).hexdigest()
        else:
            digest = sha(local_source(study, k))
        require(digest == study["sourceSHA256"][k], "Check the measured source manifest or use --git-sources")
    for k in ("research/frame-clock-plan.json", "browser-models.json", "research/ort-web.json"):
        require(sha(ROOT/k) == study["sourceSHA256"][k], "Measured plan or asset manifest changed")
    require(type(study["runs"]) is list and len(study["runs"]) == len(PLAN["order"]),
            "Incomplete measurements")
    require(len({r["chrome"] for r in study["runs"]}) == 1, "Browser changed during collection")
    all_rows, trials = [], []
    by_channel = defaultdict(list)
    for i, run in enumerate(study["runs"], 1):
        rows = verify_trial(run, i)
        trials.append(dict(slot=i, policy=run["policy"], cuts=run["cuts"],
                           discards=run["discards"], summary=statistics(rows),
                           exploratoryPoseGap=gap_sensitivity(rows),
                           channels=[statistics([r for r in rows if r["channel"] == k])
                                     for k in range(1, 5)]))
        for r in rows:
            by_channel[r["channel"]].append(r)
        all_rows.extend(rows)
    return dict(
        schema=1, scope="public-clip-browser-clock-pilot", revision=study["revision"],
        platform=study["platform"], arch=study["arch"], chrome=study["runs"][0]["chrome"],
        durationMS=PLAN["durationMS"], observationUnit="one synchronous display update",
        thresholdUS=25000, signedDirection="frame minus playhead", provider=PLAN["config"]["provider"],
        measuredSources=len(SOFTWARE), analysisSHA256=sha(Path(__file__)),
        summary=statistics(all_rows), trials=trials, exploratoryPoseGap=gap_sensitivity(all_rows),
        channels=[dict(channel=k, clip=PLAN["clips"][k-1], **statistics(by_channel[k]))
                  for k in range(1,5)],
        cuts=sum(sum(t["cuts"]) for t in trials), discards=sum(sum(t["discards"]) for t in trials),
        stale=sum(r["stale"] for r in study["runs"]),
    )


def derive(path, git_sources=False):
    study = read(path)
    result = analyze(study, git_sources)
    result["traceSHA256"] = sha(path)
    return (json.dumps(result, indent=2, allow_nan=False) + "\n").encode()


def web_summary(result):
    """The timing page embeds only measurements used in the new section."""
    def short(summary):
        return dict(updates=summary["updates"], paired=summary["paired"],
                    outside=summary["halfFrameOrMore"],
                    offset=summary["absoluteDifferenceUS"],
                    elapsed=summary["captureToDomUS"],
                    fresh=summary["kinds"].get("new", 0))

    return dict(overall=short(result["summary"]), gap=result["exploratoryPoseGap"],
                cuts=result["cuts"], discards=result["discards"],
                trials=[dict(slot=t["slot"], policy=t["policy"], **short(t["summary"]),
                             perChannel=[dict(updates=c["updates"], offset=c["absoluteDifferenceUS"]["p50"])
                                         for c in t["channels"]])
                        for t in result["trials"]])


def verify_web(report):
    text = (ROOT/"timing.html").read_text(encoding="utf-8")
    blocks = re.findall(r'<script id="clockEvidence" type="application/json">(.*?)</script>', text, re.S)
    require(len(blocks) == 1, "Expected one clock summary")
    parsed = json.loads(blocks[0], object_pairs_hook=distinct)
    require(json.dumps(parsed, sort_keys=True) == json.dumps(web_summary(report), sort_keys=True),
            "Timing chart numbers differ from the verified report")


def main():
    cli = argparse.ArgumentParser(description=__doc__)
    cli.add_argument("--run", help="Process the named work directory instead of the published trace")
    cli.add_argument("--git-sources", action="store_true", help="Verify source hashes against Git objects")
    args = cli.parse_args()
    if args.run:
        require(re.fullmatch(r"[a-z][a-z0-9-]{0,39}", args.run), "Use a local study code")
        folder = ROOT / "work" / args.run
        report = derive(folder / "runs.json", args.git_sources)
        with (folder / "report.json").open("xb") as f:
            f.write(report)
    else:
        report = derive(TRACES, args.git_sources)
        require(report == REPORT.read_bytes(), "Saved report differs from the measurements")
        verify_web(json.loads(report))
    result = json.loads(report)
    s = result["summary"]
    print(len(result["trials"]), "runs,", s["updates"], "updates,", s["paired"], "paired frames")
    print(s["halfFrameOrMore"], "absolute differences >= 25 ms,", result["stale"], "stale segments")
    print(result["measuredSources"], "source hashes verified")


if __name__ == "__main__":
    main()
