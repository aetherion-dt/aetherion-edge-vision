"""Verify browser-timing-v1 and regenerate both reports using Python alone.

Run with Python 3.10+ from the unpacked data release or the source tree.
--git-sources is optional and needs a full clone with both measured commits.
"""
import argparse
import csv
import hashlib
import io
import json
from pathlib import Path
import subprocess
import sys
import zlib

if __package__:
    from . import summarize_cadence as study
else:
    import summarize_cadence as study

ROOT = Path(__file__).resolve().parents[1]
BASE = ROOT / "data/browser-timing-v1"
REPORTS = {
    "cadence": ("regression", "matrix", "soak"),
    "crossover": ("crossover",),
}
# The reports were published before the trace files. Each trial already
# contains a hash of the original gzip member, including its header.
HASHES = {
    "cadence": "c903a3fb286a22f55cde59267b489768b65ee1d2f8c1692147d51f0894fb8bf8",
    "crossover": "e0c77c02be73df0e499a90a759dfd38ca0809095226add5532e6cbf0d0807381",
    "quality-checks": "98aca5a578949296e7554bfe4c322eb9a308928f8b80a4dae77502b8484b0302",
}
RAW_KEYS = set(("task chrome hardware config thermal graphCount erased blocked pageErrors "
                "labels validProvider cuts discard unexpected hidden stopped fields rows").split())
require = study.check


def digest(data):
    return hashlib.sha256(data).hexdigest()


def read_file(path):
    require(path.is_file() and path.resolve() == path, f"Missing or linked file: {path.name}")
    return path.read_bytes()


def decode_trace(data, expected, name):
    """Check the original bytes before inflating a single gzip member."""
    require(digest(data) == expected, f"{name}: trace SHA-256 mismatch")
    require(data[:8] == bytes.fromhex("1f8b080000000000"), f"{name}: unexpected gzip header")
    decoder = zlib.decompressobj(31)
    raw = decoder.decompress(data, 32 * 1024 * 1024)
    require(decoder.eof and not decoder.unused_data, f"{name}: invalid or extra gzip data")
    obj = json.loads(raw)
    require(set(obj) == RAW_KEYS and obj["fields"] == study.FIELDS, f"{name}: wrong schema")
    return obj


def check_sources(report, name, git_sources):
    suite = REPORTS[name][0]
    sources = report["sources"]
    require(set(sources) == study.measured_sources(suite), f"{name}: unexpected source list")
    for path, sha in report["analysis"].items():
        require(digest(read_file(ROOT / path)) == sha, f"{path}: analysis changed")
    for path, sha in sources.items():
        if path in ("research/cadence-plan.json", "research/crossover-plan.json"):
            require(digest(read_file(ROOT / path)) == sha, f"{path}: plan changed")
        if git_sources:
            ref = report["revision"] + ":" + path
            data = subprocess.check_output(["git", "-C", str(ROOT), "cat-file", "blob", ref])
            require(digest(data) == sha, f"{ref}: source mismatch")


def read_manifest(directory, suite, report):
    jobs = study.designed_jobs(suite)
    expected = {"suite": suite, "revision": report["revision"], "sources": report["sources"],
                "jobs": jobs}
    require(json.loads(read_file(directory / "manifest.json")) == expected,
            f"{suite}: design, source hashes or trial order changed")
    filenames = {f"{job['trial']:02d}.json.gz" for job in jobs}
    require({p.name for p in directory.glob("*.json.gz")} == filenames,
            f"{suite}: missing or unexpected trace")
    return jobs


def rebuild(name, git_sources=False):
    original = read_file(ROOT / "outputs" / f"{name}.json")
    require(digest(original) == HASHES[name], f"{name}: report differs from published v1")
    report = json.loads(original)
    check_sources(report, name, git_sources)
    trials, index, adapters, versions = {}, [], {}, set()
    for suite in REPORTS[name]:
        directory = BASE / suite
        trials[suite] = []
        jobs = read_manifest(directory, suite, report)
        for job, saved in zip(jobs, report[suite], strict=True):
            file = directory / f"{job['trial']:02d}.json.gz"
            path = file.relative_to(BASE).as_posix()
            data = read_file(file)
            raw = decode_trace(data, saved["traceSHA256"], path)
            versions.add(raw["chrome"])
            if raw["hardware"]:
                hw = {key: raw["hardware"][key] for key in ("vendor", "architecture", "fallback")}
                adapters[json.dumps(hw, sort_keys=True)] = hw
            trial = study.summarize_run(raw, job, suite)
            del raw
            trial["traceSHA256"] = digest(data)
            require(trial == saved, f"{path}: recalculated trial differs from published report")
            trials[suite].append(trial)
            index.append([path, name + ".json", suite, job["trial"], job["provider"],
                             job["layout"], job["policy"], job["seconds"], trial["n"],
                             len(data), trial["traceSHA256"]])
    runs = [t for group in trials.values() for t in group]
    result = dict(schema=1, revision=report["revision"], sources=report["sources"],
                  previewMS=study.PREVIEW_MS, analysis=report["analysis"],
                  chrome=sorted(versions), adapters=list(adapters.values()), trials=len(runs),
                  seconds=sum(t["seconds"] for t in runs), updates=sum(t["n"] for t in runs),
                  disagreements=0, blocked=0, pageErrors=0, limits=study.PLAN["soakGate"], **trials)
    encoded = (json.dumps(result, separators=(",", ":")) + "\n").encode()
    require(encoded == original, f"{name}: recalculated report differs at byte level")
    return result, encoded, index


def csv_bytes(header, rows):
    out = io.StringIO(newline="")
    writer = csv.writer(out, lineterminator="\r\n")
    writer.writerow(header.split())
    writer.writerows(rows)
    return out.getvalue().encode()


def tables(reports, index):
    channels, minutes = [], []
    for name, suites in REPORTS.items():
        for suite in suites:
            for t in reports[name][suite]:
                for c in t["channels"]:
                    m = c.get("motion", {})
                    channels.append([
                        suite, t["trial"], t["provider"], t["policy"], t["layout"], t["seconds"],
                        c["channel"], c["clip"], c["n"], c["gapMS"]["p95"], m.get("fresh", ""),
                        m.get("visible", ""), m.get("eligible", ""), c["loops"], c["discarded"],
                        t.get("gate", {}).get("passed", ""),
                    ])
                    for row in c.get("minutes", []):
                        minutes.append([t["trial"], t["provider"], c["channel"], c["clip"],
                                        row["minute"], row["n"], row["gapP95"], row["visible"],
                                        row["eligible"], row["fresh"]])
    require((len(index), len(channels), len(minutes)) == (70, 214, 480), "Unexpected table length")
    return {
        "trace-index.csv": csv_bytes("path report suite trial provider layout policy seconds "
                                     "updates compressed_bytes sha256", index),
        "all-channels.csv": csv_bytes("suite trial provider policy layout seconds channel source "
                                      "updates p95_ms fresh visible eligible loops discarded pass",
                                      channels),
        "minute-totals.csv": csv_bytes("trial provider channel source minute updates p95_ms "
                                       "visible eligible fresh", minutes),
    }


def calculate(git_sources=False):
    reports, rebuilt, index = {}, {}, []
    for name in REPORTS:
        result, data, rows = rebuild(name, git_sources)
        reports[name] = result
        rebuilt[f"{name}.json"] = data
        index.extend(rows)
    require(sum(r["updates"] for r in reports.values()) == 385193, "Unexpected update count")
    rebuilt.update(tables(reports, index))
    return rebuilt


def verify(git_sources=False):
    rebuilt = calculate(git_sources)
    for filename, data in rebuilt.items():
        if filename.endswith(".csv"):
            require(read_file(BASE / filename) == data, f"{filename}: recalculated table differs")
    # This is an archived test run. Checking its integrity does not run the tests again.
    require(digest(read_file(BASE / "quality-checks.csv")) == HASHES["quality-checks"],
            "Historical QA record changed")
    return rebuilt


def main():
    parser = argparse.ArgumentParser(description=__doc__)
    parser.add_argument("--git-sources", action="store_true",
                        help="Also check 35 + 36 measured source files in the two Git revisions")
    parser.add_argument("--export", type=Path, metavar="NEW_FOLDER",
                        help="Write the two regenerated JSON reports and three CSVs to a new folder")
    args = parser.parse_args()
    try:
        rebuilt = verify(args.git_sources)
        if args.export:
            args.export.mkdir(parents=True, exist_ok=False)
            for filename, data in rebuilt.items():
                (args.export / filename).write_bytes(data)
    except (ValueError, OSError, zlib.error, subprocess.CalledProcessError) as err:
        print(f"Verification failed: {err}", file=sys.stderr)
        return 1
    print("Verified 70 trials and 385,193 displayed updates (62 main runs + 8 channel swaps).")
    print("Byte match: 2 JSON reports, 70 trace index rows, 214 channel rows, 480 minute rows.")
    print("Historical QA file hash verified. The 48 check groups were not rerun.")
    if args.git_sources:
        print("Verified 71 source hashes against the two measured Git revisions.")
    return 0


if __name__ == "__main__":
    sys.exit(main())
