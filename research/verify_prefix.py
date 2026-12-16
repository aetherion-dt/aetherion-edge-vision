"""Reconstruct the matched history comparisons locally from integer counts."""
import argparse
import csv
import json
import re
import sys
from itertools import product

if __package__:
    from . import prefix_trial as run
else:
    import prefix_trial as run

old = run.previous
keys, length, integer = old.keys, old.length, old.integer
check, sha, local = run.check, run.sha, run.local
SOURCE = run.ROOT / "research/prefix-runs.json"
REPORT = run.ROOT / "outputs/prefix-study.json"
PAIRS = ((1, 3), (0, 2), (2, 3), (3, 4), (0, 1))
STATS = ("start", "retained", "elsewhere", "higher", "equal", "lower", "minWithoutOne", "maxWithoutOne")
ORDER = tuple(product(run.MAIN, run.base.prior.MODELS, run.base.prior.VIEWS))


def compare(left, right):
    """Return changes in emitted starts, correct links and wrong annotated links.

    Leaving out each of the 13 intervals tests concentration. The range is not
    a confidence interval and does not assume the intervals are independent.
    """
    differences = [[b[k]-a[k] for k in (2, 5, 6)] for a, b in
                   zip(length(left, 13), length(right, 13), strict=True)]
    totals = [sum(col) for col in zip(*differences)]
    moves = [v[1] for v in differences]
    omitted = [totals[1]-n for n in moves]
    return [*totals, sum(n > 0 for n in moves), moves.count(0),
            sum(n < 0 for n in moves), min(omitted), max(omitted)]


def validate(raw):
    keys(raw, "schema versions planSHA256 sourceSHA256 fields policies conditions runs")
    check(integer(raw["schema"]) and raw["schema"] == 1 and raw["planSHA256"] == run.DIGEST
          and raw["sourceSHA256"] == run.pins(), "Unknown sources")
    version = raw["versions"]
    keys(version, "numpy supervision scipy onnxruntime trackers opencv python system arch node blas")
    check(all(version[k] == wanted for k, wanted in run.base.VERSIONS.items()) and
          all(isinstance(v, str) and re.fullmatch(r"[a-zA-Z0-9._-]{1,48}", v)
              for v in version.values()), "Unknown runtime")
    for key, values in (("fields", run.rules.FIELDS), ("conditions", run.CONDITIONS),
                        ("policies", run.rules.POLICIES)):
        check(raw[key] == list(values), "Unknown schema order")
    prior = run.reference()
    expected = {(r["camera"], r["model"], r["layout"], r["initialization"],
                 r["omit"], r["policy"]): r["windows"][1:] for r in prior["rows"]}
    checked = 0
    count = 0
    for seq, identity in zip(length(raw["runs"], 18), ORDER, strict=True):
        keys(seq, "camera model layout windows")
        check((seq["camera"], seq["model"], seq["layout"]) == identity and integer(seq["camera"]),
              "Unknown camera or layout")
        for w, tick in enumerate(length(seq["windows"], 13)):
            for j, condition in enumerate(length(tick, 5)):
                initial = []
                for dropped, trial in enumerate(length(condition, 5)):
                    for i, values in enumerate(length(trial, 6)):
                        method = run.rules.POLICIES[i]
                        reference = expected[(*identity, "direct", dropped, method)][w]
                        old.outcome(values, reference, False, i != 0)
                        if j < 2:
                            known = expected[(*identity, run.CONDITIONS[j], dropped, method)][w]
                            check(values == known, "Direct or repeated control disagrees")
                            checked += 1
                        if i == 0 and dropped == 4:
                            check(sum(values[5:8]) == 0, "Local link exceeded timeout")
                        if dropped == 0:
                            initial.append(values[2])
                        else:
                            check(values[2] == initial[i], "Earlier result depends on a later gap")
                        count += 1
    check(checked == 14040 and count == 35100, "Incomplete control coverage")
    return prior


def build(raw, digest):
    prior = validate(raw)
    spec = run.protocol()
    rows = []
    for seq in raw["runs"]:
        camera = seq["camera"]
        idx = run.MAIN.index(camera)
        for i, method in enumerate(run.rules.POLICIES):
            for omitted in range(5):
                buckets = [[w[j][omitted][i] for w in seq["windows"]] for j in range(5)]
                totals = [[sum(col) for col in zip(*bucket)] for bucket in buckets]
                check(all(row[0] == spec["sample"]["referencePairs"][idx] for row in totals),
                      "Changed reference sample")
                if seq["model"] == "scale" and seq["layout"] == "squares":
                    check(all(row[1] == spec["sample"]["primaryBothDetected"][idx] for row in totals),
                          "Changed primary detections")
                effects = [compare(buckets[a], buckets[b]) for a, b in PAIRS]
                rows.append(dict(camera=camera, model=seq["model"], layout=seq["layout"],
                                 policy=method, omit=omitted, gapMS=(omitted+1)*200,
                                 windows=buckets, totals=totals, contrasts=effects))
    check(len(rows) == 540, "Missing settings")
    return dict(schema=1, doi=prior["doi"], version=prior["version"], license=prior["license"],
                planSHA256=run.DIGEST, inputsSHA256=prior["inputsSHA256"], runsSHA256=digest,
                versions=raw["versions"], calls=prior["calls"], models=prior["models"],
                layouts=prior["layouts"], policies=raw["policies"], conditions=raw["conditions"],
                fields=raw["fields"], seconds=list(run.STARTS), pairs=[list(p) for p in PAIRS],
                statistics=list(STATS), rows=rows)


def derive(file=SOURCE):
    payload = local.raw_file(file, 2_000_000)
    return build(json.loads(payload), sha(payload))


def encoded(data):
    return (json.dumps(data, separators=(",", ":"), allow_nan=False)+"\n").encode()


def export(report, fp):
    writer = csv.writer(fp, lineterminator="\n")
    writer.writerow(["camera", "model", "layout", "tracker", "gapMS", "history", "second",
                     *report["fields"], "noStart", "missed"])
    for r in report["rows"]:
        for condition, group in zip(report["conditions"], r["windows"], strict=True):
            for tick, numbers in zip(report["seconds"], group, strict=True):
                n, paired, start = numbers[:3]
                writer.writerow([r["camera"], r["model"], r["layout"], r["policy"], r["gapMS"],
                                 condition, tick, *numbers, paired-start, n-paired])


def main():
    cli = argparse.ArgumentParser(description=__doc__)
    cli.add_argument("--run", metavar="NAME")
    cli.add_argument("--csv", action="store_true")
    args = cli.parse_args()
    if args.run:
        root = local.workspace(args.run)
        report = derive(root/"prefix-runs.json")
        local.save(root/"prefix-study.json", encoded(report))
    else:
        report = derive()
        check(REPORT.read_bytes() == encoded(report), "Published summary differs")
    if args.csv:
        export(report, sys.stdout)
        return
    print("Verified 2,700 conditions, 35,100 window rows, 14,040 controls and 2,700 contrasts")
    print("Columns", report["conditions"], "change from repeat to previous", report["statistics"])
    for r in report["rows"]:
        if r["model"] == "scale" and r["layout"] == "squares" and r["omit"] == 3:
            print(r["camera"], r["policy"], [s[5] for s in r["totals"]], r["contrasts"][0])


if __name__ == "__main__":
    try:
        main()
    except (AssertionError, ValueError, OSError, TypeError, LookupError) as error:
        sys.exit(str(error))
