"""Reconcile independent passes, aggregate tables and public display data.

Default mode uses only Python's standard library and committed files.
--collect A B NEW_DIR requires two separately recomputed local passes and
writes the two reports under work/NEW_DIR without touching published files.
"""
from argparse import ArgumentParser
import json
from pathlib import Path
import re

if __package__:
    from . import elapsed_trial as trial, verify_bands as prior
else:
    import elapsed_trial as trial, verify_bands as prior

check = trial.check
ROOT = trial.data.ROOT
TRACE = ROOT / "research/elapsed-runs.json"
VIEW = ROOT / "outputs/elapsed.json"
ORDER = [(c, m) for c in (17, 24) for m in ("scale", "vehicle")]
METHODS = trial.RULES


def read(path):
    check(path.is_file() and path.resolve() == path, "Expected a regular file")
    raw = path.read_bytes()
    body = json.loads(raw, object_pairs_hook=prior.unique)
    check(raw == trial.encoded(body), "Noncanonical aggregate bytes")
    return body


def table(rows, total, same_start=False, diagonal=False):
    """Calculate margins and paired contrasts independently of the experiment."""
    check(type(rows) is list and len(rows) == 6, "Six transition rows required")
    first = [sum(prior.counts(row, 6)) for row in rows]
    last = [sum(col) for col in zip(*rows)]
    check(sum(first) == total and first[0] == last[0] == rows[0][0],
          "Wrong number of pairs or unpaired missing endpoints")
    if same_start:
        check(first[1] == last[1] == rows[1][1], "Admission sets differ")
    if diagonal:
        check(sum(rows[i][i] for i in range(6)) == total, "Uniform control changed")
    both = rows[5][5]
    gained, lost = last[5] - both, first[5] - both
    check(0 <= gained + lost + both <= total - first[0], "Impossible paired changes")
    common = sum(sum(row[2:]) for row in rows[2:])
    ready_a = sum(rows[5][2:])
    ready_b = sum(row[5] for row in rows[2:])
    check(0 <= both <= min(ready_a, ready_b) and max(ready_a, ready_b) <= common,
          "Common-start counts conflict")
    result = dict(both=both, gained=gained, lost=lost, shared=common,
                  beforeShared=ready_a, afterShared=ready_b)
    return first, last, result


def omission(blocks, primary, total):
    check(type(blocks) is dict and 2 <= len(blocks) <= 12, "Unexpected number of blocks")
    all_outcomes = [total] + [primary[k] for k in ("both", "gained", "lost")]
    changes = []
    for key, row in blocks.items():
        n, both, gain, loss = prior.counts(row, 4)
        check(key in {str(i) for i in range(12)} and n > 0 and both + gain + loss <= n,
              "Check occupied blocks")
        changes.append(primary["gained"] - primary["lost"] - gain + loss)
    check([sum(col) for col in zip(*blocks.values())] == all_outcomes, "Block margins changed")
    return [min(changes), max(changes)]


def validate(totals, plan, old):
    prior.keys(totals, ["comparisons", "phase", "blocks", "windows"])
    geom = plan["selection"]
    camera = str(old["camera"])
    total = geom["pairs"][camera]
    check(totals["windows"] == geom["windows"][camera] == old["counts"]["windows"],
          "Unexpected number of windows")
    cases = list(trial.scenarios(plan))
    prior.keys(totals["comparisons"], [key for key, _, _ in cases])
    prior.keys(totals["phase"], [k + suffix for k in trial.SHIFTED for suffix in ("", "Mask")])
    ready, paired = {}, total - old["counts"]["groups"]["all"]["clear3"]["byte"][0]
    results = {}
    for case, ticks, masked in cases:
        regular = case.removesuffix("Mask") in trial.REGULAR
        contrasts = totals["comparisons"][case]
        prior.keys(contrasts, METHODS)
        target = None
        values, changes = {}, {}
        for method in METHODS:
            a, b, delta = table(contrasts[method], total,
                                same_start=method in ("mean", "timed"),
                                diagonal=method == "timed" or (method == "mean" and regular))
            if target is None:
                target = b
            check(b == target and b[0] == total - paired, "Nonidentical endpoint set")
            group = (tuple(k for k in ticks if k <= 0), method)
            check(ready.setdefault(group, a[1]) == a[1], "Admission changed with future data")
            values[method] = a
            if method != "timed":
                changes[method] = delta
        results[case] = dict(counts=values, againstTimed=changes)

    for case, tables in totals["phase"].items():
        prior.keys(tables, METHODS)
        key = "evenMask" if case.endswith("Mask") else "even"
        phase = {}
        for method in METHODS:
            a, b, change = table(tables[method], total, same_start=True)
            check(a == results[key]["counts"][method] and b == results[case]["counts"][method],
                  "Uniform-vs-irregular accounting changed")
            phase[method] = [change["gained"], change["lost"]]
        results[case]["fromEven"] = phase

    trial.validate_old(totals, old)
    primary = results[trial.PRIMARY]["againstTimed"]["mean"]
    limit = omission(totals["blocks"], primary, total)
    return dict(windows=totals["windows"], pairs=total, paired=paired,
                drop30=limit, cases=results)


def derive(records):
    plan = trial.protocol()
    check(type(records) is list and len(records) == len(ORDER), "Four independent runs required")
    views, starts, software = {}, set(), set()
    observations = 0
    for r, (camera, model) in zip(records, ORDER):
        prior.keys(r, ("schema", "plan", "source", "camera", "model", "weights", "boxesSHA256",
                       "imagesSHA256", "platform", "machine", "python", "totals"))
        check(r["schema"] == 1 and r["plan"] == trial.PIN and r["source"] == trial.program(),
              "Verify clock protocol and code")
        check((r["camera"], r["model"]) == (camera, model), "Results out of order")
        check(r["platform"] == "Darwin" and r["machine"] == "arm64" and
              re.fullmatch(r"3\.12\.\d+", r["python"]), "Check the reference platform")
        software.add((r["platform"], r["machine"], r["python"]))
        old = trial.reference(camera, model)
        check(all(r[k] == old[k] for k in ("weights", "imagesSHA256", "boxesSHA256")),
              "The binding data came from a different detector pass")
        starts.add(old["illustrativeStart"])
        view = validate(r["totals"], plan, old)
        views.setdefault(str(camera), {})[model] = view
        observations += (view["windows"] * len(view["cases"]))
    check(len(starts) == 1 and len(software) == 1, "Inconsistent source or software")
    for row in views.values():
        check(row["scale"]["pairs"] == row["vehicle"]["pairs"], "Different populations")
    return dict(schema=1, plan=trial.PIN, raw=trial.data.sha(trial.encoded(records)),
                source="known-session", start=starts.pop(), schedules=plan["schedules"],
                outcome=plan["outcomes"], methods=plan["methods"], primary=trial.PRIMARY,
                sequences=observations, cameras=views)


def collect(left, right, name):
    check(left != right and not (ROOT / "work" / name).exists(), "Use fresh pass and output names")
    records = []
    for camera, model in ORDER:
        files = [trial.data.local.workspace(f"{tag}-{camera}-{model}") / "counts.json"
                 for tag in (left, right)]
        check(not files[0].samefile(files[1]), "The passes reuse a file")
        a, b = map(read, files)
        check(trial.encoded(a) == trial.encoded(b), "Independent passes differ")
        records.append(a)
    view = derive(records)
    dest = trial.data.local.workspace(name, create=True)
    for p, result in [(TRACE, records), (VIEW, view)]:
        trial.data.local.save(dest / p.name, trial.encoded(result))
        print(p.name, trial.data.sha(trial.encoded(result)))


def verify():
    records = read(TRACE)
    result = derive(records)
    check(trial.encoded(result) == trial.encoded(read(VIEW)), "Display data drifted")
    print(result["sequences"], "sequences per pass, transition tables and four prior methods verified")
    return result


if __name__ == "__main__":
    cli = ArgumentParser(description=__doc__)
    cli.add_argument("--collect", nargs=3, metavar=("A", "B", "NEW_DIR"))
    opts = cli.parse_args()
    if opts.collect:
        collect(*opts.collect)
    else:
        verify()
