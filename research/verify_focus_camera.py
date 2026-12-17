"""Audit the synthetic camera exercise. No camera access or live inference.

Default: reproduce the published summary from the six complete traces.
Optional: --git also compares the inputs with the measured revision.
--collect PREFIX reads work/PREFIX-{mode}-{1,2}/result.json and creates
a new work/PREFIX-report folder only after all six traces have passed.
"""
import argparse
import hashlib
import json
from pathlib import Path
import re
import statistics
import subprocess

ROOT = Path(__file__).resolve().parents[1]
REVISION = "70db019d7c5cb07c6c2ebe4aca862307670a2cd9"
PLAN_PATH = "research/focus-camera-plan.json"
RUNNER = "research/measure-focus-camera.cjs"
PLAN_SHA = "a0f0e47b097581231362407604fe46556fd7a6cb7da88c975c6c1b32c35ebb55"
RUNNER_SHA = "f523ab1ad65e52a261596803650e0420371e8d2ab4ede608454019a6968b6574"
INPUT_SHA = "7c44770ad5dcca12ec85b67c8f180ce2b9886adf820644b1e550658c75c0ef9e"
TRACES = ROOT / "research/focus-camera-runs.json"
REPORT = ROOT / "outputs/focus-camera.json"


def require(condition, error):
    if not condition:
        raise ValueError(error)


def digest(raw):
    return hashlib.sha256(raw).hexdigest()


def encode(data):
    return (json.dumps(data, ensure_ascii=False, allow_nan=False, indent=2) + "\n").encode()


def unique(pairs):
    require(len(pairs) == len(dict(pairs)), "Duplicate JSON field")
    return dict(pairs)


def read(path):
    require(path.resolve() == path and path.is_file() and path.stat().st_size <= 128 * 1024,
            "Missing, redirected or oversize trace")
    return json.loads(path.read_bytes(), object_pairs_hook=unique)


def number(n, minimum=0):
    require(type(n) is int and minimum <= n <= 2**53 - 1, "Expected a nonnegative count or time")
    return n


def keys(data, fields):
    require(type(data) is dict and set(data) == set(fields.split()), "Unexpected fields")


def check_sources(inputs, use_git=False, current=False):
    """The measured app may change. The historical manifest must not."""
    require(type(inputs) is dict and
            digest(json.dumps(inputs, sort_keys=True, separators=(",", ":")).encode()) == INPUT_SHA,
            "Wrong application, model manifest or input image")
    fixed = {PLAN_PATH: PLAN_SHA, RUNNER: RUNNER_SHA}
    for name, expected in {**fixed, **inputs}.items():
        if current or name in fixed:
            source = ROOT / name
            require(source.resolve() == source and digest(source.read_bytes()) == expected,
                    "Changed local input " + name)
        if use_git:
            raw = subprocess.check_output(["git", "cat-file", "blob", REVISION + ":" + name], cwd=ROOT)
            require(digest(raw) == expected, "Measured Git input mismatch " + name)
    return read(ROOT / PLAN_PATH)


def validate(row, plan, mode):
    keys(row, "schema short plan runner inputs mode arch platform browser requests blocked errors "
              "trials pass startMS summary")
    require(number(row["schema"]) == 1 and row["short"] is False and row["pass"] is True,
            "Only complete, full-length passing traces belong in this summary")
    require(row["mode"] == mode and row["plan"] == PLAN_SHA and row["runner"] == RUNNER_SHA,
            "Unexpected run order, test plan or runner")
    require(row["arch"] in ("arm64", "x64", "arm", "ia32") and
            row["platform"] in ("darwin", "linux", "win32") and
            type(row["browser"]) is str and re.fullmatch(r"[0-9]{1,6}(?:\.[0-9]{1,6}){1,3}", row["browser"]),
            "Unexpected environment")
    number(row["requests"], 1)
    number(row["startMS"], 1)
    s = row["summary"]
    keys(s, "elapsedMS updates maxGapMS stale unexpected wrongSource engine")
    for counter in (row["blocked"], row["errors"], s["stale"], s["unexpected"], s["wrongSource"]):
        require(number(counter) == 0, "Unexpected event, stale display, error or network request")
    duration = number(s["elapsedMS"], plan["durationMS"])
    require(number(s["maxGapMS"]) <= duration, "Impossible update gap")
    engine = s["engine"]
    keys(engine, "gpu cpu")
    n = number(s["updates"], 1)
    require(number(engine["cpu"]) + number(engine["gpu"]) == n, "Inconsistent update counts")
    # Keep mode labels unambiguous if a browser falls back to another backend.
    require(engine["gpu" if mode.endswith("-gpu") else "cpu"] == n,
            "Mixed or unexpected inference backend")
    trials = row["trials"]
    offsets = plan["trialOffsetsMS"]
    require(type(trials) is list and len(trials) == len(offsets), "Incomplete sequence")
    prior, end = 0, 0
    for trial, kind, offset in zip(trials, plan["interruptions"], offsets, strict=True):
        keys(trial, "kind atMS priorUpdates clearMS recoverMS")
        require(trial["kind"] == kind, "Wrong interruption type or order")
        at = number(trial["atMS"])
        require(max(offset, end) <= at < duration, "Wrong event time")
        require(prior < number(trial["priorUpdates"]) < n, "No fresh result between interruptions")
        prior = trial["priorUpdates"]
        clear = number(trial["clearMS"])
        recover = number(trial["recoverMS"], 1)
        require(clear <= plan["clearByMS"][kind] and recover <= plan["recoverByMS"],
                "Missed clearing or recovery deadline")
        # clearMS and recoverMS are rounded up, elapsed time to nearest ms.
        end = at + clear + plan["observeAfterMS"] + recover - 3
        require(end <= duration, "Recovery extends past the recording")


def stats(values):
    return {"min": min(values), "median": statistics.median(values), "max": max(values)}


def analyze(runs, use_git=False, current=False):
    require(type(runs) is list and runs and type(runs[0]) is dict, "Missing traces")
    inputs = runs[0].get("inputs")
    plan = check_sources(inputs, use_git, current)
    modes = plan["engines"] * plan["repeats"]
    require(len(runs) == len(modes), "Wrong run count")
    require(len({digest(encode(r)) for r in runs}) == len(runs), "Repeated trace")
    versions = {}
    events = []
    for mode, row in zip(modes, runs, strict=True):
        validate(row, plan, mode)
        require(row["inputs"] == inputs, "Inputs differ across runs")
        require(all(row[k] == runs[0][k] for k in ("platform", "arch")), "Mixed hosts")
        family = mode.split("-")[0]
        require(versions.setdefault(family, row["browser"]) == row["browser"],
                "Browser version changed")
        events.extend(row["trials"])
    table = []
    for kind in dict.fromkeys(plan["interruptions"]):
        select = [e for e in events if e["kind"] == kind]
        table.append(dict(kind=kind, count=len(select), clearLimitMS=plan["clearByMS"][kind],
                          clearMS=stats([e["clearMS"] for e in select]),
                          recoverMS=stats([e["recoverMS"] for e in select])))
    return dict(schema=1, scope="simulated video input, real browser inference, one host",
                measuredRevision=REVISION, planSHA256=PLAN_SHA, runnerSHA256=RUNNER_SHA,
                inputsSHA256=INPUT_SHA, tracesSHA256=digest(encode(runs)),
                platform=runs[0]["platform"], arch=runs[0]["arch"], browsers=versions,
                modes=plan["engines"], repeats=plan["repeats"], runs=len(runs),
                runDurationMS=plan["durationMS"], interrupted=len(events),
                reconnected=len(events), stale=sum(r["summary"]["stale"] for r in runs),
                unexpected=sum(r["summary"]["unexpected"] for r in runs),
                wrongSource=sum(r["summary"]["wrongSource"] for r in runs),
                blocked=sum(r["blocked"] for r in runs), errors=sum(r["errors"] for r in runs),
                observeAfterMS=plan["observeAfterMS"], recoverLimitMS=plan["recoverByMS"],
                recoverMS=stats([r["recoverMS"] for r in events]), interruptions=table)


def collect(prefix, root=ROOT):
    require(bool(re.fullmatch("[a-z][a-z0-9_-]{1,29}", prefix)), "Use a new short run name")
    work = root / "work"
    require(work.resolve() == work and work.is_dir(), "Check the local work directory")
    plan = read(ROOT / PLAN_PATH)
    rows = []
    for repeat in range(1, plan["repeats"] + 1):
        for mode in plan["engines"]:
            entry = work / f"{prefix}-{mode}-{repeat}" / "result.json"
            rows.append(read(entry))
    report = analyze(rows, current=True)
    dest = work / (prefix + "-report")
    dest.mkdir(mode=0o700)
    (dest / TRACES.name).write_bytes(encode(rows))
    (dest / REPORT.name).write_bytes(encode(report))
    return report


def verify(use_git=False, current=False):
    rows = read(TRACES)
    report = analyze(rows, use_git, current)
    require(encode(rows) == TRACES.read_bytes(), "Changed trace encoding")
    require(encode(report) == REPORT.read_bytes(), "Camera report does not match the traces")
    return report


if __name__ == "__main__":
    cli = argparse.ArgumentParser(description=__doc__)
    modes = cli.add_mutually_exclusive_group()
    modes.add_argument("--collect", metavar="PREFIX")
    modes.add_argument("--git", action="store_true")
    modes.add_argument("--current", action="store_true")
    args = cli.parse_args()
    study = collect(args.collect) if args.collect else verify(args.git, args.current)
    print(study["runs"], "runs,", study["interrupted"], "interruptions,",
          study["stale"], "observations with stale results after clearing")
