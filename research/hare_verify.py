"""Prove byte agreement of two aggregate runs, or validate the committed evidence."""
from __future__ import annotations

import argparse
import json
from pathlib import Path
import re

if __package__:
    from . import hare_sample as h
    from . import hare_report as report
else:
    import hare_sample as h
    import hare_report as report

OUTPUT = h.ROOT / "outputs"
FROZEN = "f85bf6bf8e7579071ff2afc9f9a30f36cbad9f10"


def audit(raw):
    data = json.loads(raw)
    h.require(set(data) == set("schema planSHA256 software cohort sourceFormats sourceFrames ticks "
                               "forwards runSHA256 sources panels leaveOneOut".split()), "unexpected keys")
    h.require(data["schema"] == 1 and re.fullmatch(r"[0-9a-f]{64}", data["runSHA256"]), "digest")
    h.require(set(data["sources"]) ==
              {"hare_sample.py", "hare_measure.py", "hare_rules.cjs", "hare_report.py"}, "sources")
    for file, expected in data["sources"].items():
        h.require(h.digest((h.HERE / file).read_bytes()) == expected, "pipeline source changed")
    h.require(set(data["cohort"]) == set(h.SESSIONS), "session keys")
    for side in h.SESSIONS:
        actual = data["cohort"][side]
        pins = h.DESIGN[side]
        h.require(all(actual[k] == pins[k] for k in
                      ("test", "knownDisjoint", "eligible", "complete", "n", "sha256")), "selection")
        h.require(actual["test"] == actual["knownDisjoint"] + actual["unnamed"] + actual["overlapping"],
                  "excluded counts")
    h.require(data["software"]["threads"] == 1 and data["software"]["device"] == "CPU", "provider")
    h.require(data["forwards"] == 4 * data["ticks"] and data["sourceFrames"] >= data["ticks"] > 87
              and sum(data["sourceFormats"].values()) == 87, "frame totals")
    report.check(data)
    for p in data["panels"]:
        ticks = p["groups"]["all"]["inputs"]["ticks"]
        h.require(ticks == data["ticks"] if p["step"] == 1 else
                  data["ticks"] <= 2*ticks <= data["ticks"]+87, "timeline")
    h.require(not re.search(rb'"(?:group|participant|subject|path|pose|video|samples|points|file|camera|name)"\s*:',
                            raw, re.I), "unexpected individual fields")
    return dict(aggregateSHA256=h.digest(raw), streamSHA256=data["runSHA256"],
                bytes=len(raw), forwards=data["forwards"])


def proof(first, second):
    a, b = audit(first), audit(second)
    h.require(first == second and a == b, "repetition differs, investigate both runs")
    return dict(schema=1, planCommit=FROZEN, equal=True, cpuRuns=[a, b])


def compare(path_a, path_b):
    h.require(not path_a.samefile(path_b), "use independent run files")
    return proof(path_a.read_bytes(), path_b.read_bytes())


def check():
    content = (OUTPUT / "hare-results.json").read_bytes()
    receipt = json.loads((OUTPUT / "hare-repeats.json").read_bytes())
    # The public copy can check byte and pipeline digests, not prove that a run occurred.
    h.require(receipt == proof(content, content), "inconsistent public record")
    return receipt


if __name__ == "__main__":
    parser = argparse.ArgumentParser(description=__doc__)
    parser.add_argument("--runs", type=Path, nargs=2, metavar=("FIRST", "SECOND"))
    parser.add_argument("--out", type=Path, help="Write a fresh receipt for two local runs")
    args = parser.parse_args()
    if args.out and not args.runs:
        parser.error("--out requires two --runs")
    record = compare(*args.runs) if args.runs else check()
    if args.out:
        with args.out.open("x", encoding="utf-8") as f:
            f.write(json.dumps(record, indent=2) + "\n")
    print("Matched independently supplied files" if args.runs else "Published checksums agree",
          record["cpuRuns"][0]["aggregateSHA256"])
