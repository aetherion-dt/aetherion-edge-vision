"""Rebuild tracker comparisons from anonymous counts with the standard library."""
import argparse
from itertools import product
import json
import re
import sys

if __package__:
    from . import association_trial as run
else:
    import association_trial as run

ROOT, rules, prior, local = run.ROOT, run.rules, run.prior, run.local
sha, check = run.sha, run.check
keys, length, integer = run.saved.keys, run.saved.length, run.saved.safe_integer
SOURCE = ROOT / "research/association-runs.json"
REPORT = ROOT / "outputs/tracker-comparison.json"


def outcome(values, previous, local_control, external):
    check(all(integer(x) and 0 <= x <= previous[0] for x in length(values, 9)),
          "Invalid count")
    n, found, a, b, active, same, changed, unsure, ended = values
    check(values[:2] == previous[:2], "Changed reference or detection pair")
    check(found <= n and max(a, b) <= found and same <= active <= min(a, b) and
          active >= a+b-found, "Endpoint availability is inconsistent")
    check(same+changed+unsure+ended == a, "Incomplete start outcomes")
    if local_control:
        check([n, found, same, changed, unsure+ended, 0] == previous,
              "The direct local rule must reproduce the continuity study")
    if not external:
        check(a == b == active == found, "Eligible local endpoints require numbers")


def validate(raw):
    keys(raw, "schema versions planSHA256 sourceSHA256 fields policies starts runs")
    check(integer(raw["schema"]) and raw["schema"] == 1 and
          raw["planSHA256"] == run.DIGEST and raw["sourceSHA256"] == run.pins(),
          "Unknown method or inputs")
    deps = raw["versions"]
    keys(deps, "numpy supervision scipy onnxruntime trackers opencv python system arch node blas")
    check(all(deps[k] == v for k, v in run.VERSIONS.items()) and
          all(isinstance(v, str) and re.fullmatch(r"[a-zA-Z0-9._-]{1,48}", v)
              for v in deps.values()), "Unexpected version description")
    for key, entries in (("fields", rules.FIELDS), ("policies", rules.POLICIES),
                         ("starts", rules.STARTS)):
        check(raw[key] == list(entries), "Unexpected columns")
    previous = run.prerequisites()
    match = {(r["camera"], r["model"], r["layout"], r["omit"]): r["windows"]
             for r in previous["rows"] if r["policy"] == "recovery"}
    order = product(prior.CAMERAS, prior.MODELS, prior.VIEWS)
    for seq, identity in zip(length(raw["runs"], 18), order, strict=True):
        keys(seq, "camera model layout windows")
        check((seq["camera"], seq["model"], seq["layout"]) == identity and integer(seq["camera"]),
              "Unrecognized detector or crop")
        for j, window in enumerate(length(seq["windows"], 14)):
            for s, start in enumerate(length(window, 2)):
                starts = []
                for omit, trial in enumerate(length(start, 5)):
                    base = match[(*identity, omit)][j]
                    for k, record in enumerate(length(trial, len(rules.POLICIES))):
                        outcome(record, base, s == 0 and k == 0, k != 0)
                        if omit == 0:
                            starts.append(record[2])
                        else:
                            check(record[2] == starts[k], "First update depends on later omission")
    return previous


def build(raw, digest):
    previous = validate(raw)
    rows = []
    for seq in raw["runs"]:
        for j, mode in enumerate(rules.STARTS):
            for drop in range(5):
                for index, code in enumerate(rules.POLICIES):
                    values = [window[j][drop][index] for window in seq["windows"]]
                    totals = [sum(row) for row in zip(*values)]
                    rows.append(dict(camera=seq["camera"], model=seq["model"], layout=seq["layout"],
                        initialization=mode, policy=code, omit=drop, gapMS=(drop+1)*200,
                        windows=values, **dict(zip(rules.FIELDS, totals, strict=True))))
    check(len(rows) == 1080, "Incomplete comparisons")
    return dict(schema=1, doi=previous["doi"], version=previous["version"], license="CC BY 4.0",
                planSHA256=run.DIGEST, runsSHA256=digest, inputsSHA256=previous["inputsSHA256"],
                versions=raw["versions"], fields=rules.FIELDS, models=previous["models"],
                layouts=prior.VIEWS, starts=rules.STARTS, policies=rules.POLICIES,
                calls=previous["calls"], rows=rows)


def derive(file=SOURCE):
    payload = local.raw_file(file, 2_000_000)
    return build(json.loads(payload), sha(payload))


def encoded(data):
    return (json.dumps(data, separators=(",", ":"), allow_nan=False)+"\n").encode()


def main():
    p = argparse.ArgumentParser(description=__doc__)
    p.add_argument("--run", metavar="NAME")
    name = p.parse_args().run
    if name:
        root = local.workspace(name)
        report = derive(root/"association-runs.json")
        local.save(root/"association.json", encoded(report))
    else:
        report = derive()
        check(REPORT.read_bytes() == encoded(report), "Public report changed")
    print("Checked 1,080 settings, 15,120 windows, all 1,260 direct local controls.")
    for r in report["rows"]:
        if r["model"] == "scale" and r["layout"] == "squares" and r["omit"] == 3:
            print(r["camera"], r["initialization"], r["policy"], [r[key] for key in rules.FIELDS])


if __name__ == "__main__":
    try:
        main()
    except (AssertionError, KeyError, ValueError, OSError, IndexError, TypeError) as e:
        sys.exit(str(e))
