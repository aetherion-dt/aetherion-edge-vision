"""Repeat the nine-still comparison on the six flagged-review survivors.

Use the same per-image assignments. No pixels or new inference are needed.
--csv prints every paired comparison. Its rows share observations.
"""
import argparse
import csv
from itertools import combinations
import json
import sys

if __package__:
    from . import verify_site_trial as trial
else:
    import verify_site_trial as trial

PLAN = trial.ROOT / "research/site-sensitivity-plan.json"
DIGEST = "5d408765b91f122520bc486383ae53edb29a5470690cfbfa6737f9d2c67a2a32"
check = trial.check
CHOICES = tuple(combinations(range(9), 6))
STATES = ("helmetOnly", "noHelmetOnly", "both", "neither")
HEAD = ["model", "cut", "subset", "baseline", "layout", "references",
        "matchedBase", "matchedView", "minChange", "maxChange", "up", "same", "down"]
HEAD += [state + side for side in ("Base", "View") for state in STATES]


def counts(scenes, name):
    return {k: sum(r[k] for r in scenes if r["scene"] in name) for k in ("small", "references")}


def checked_indices(data):
    raw = PLAN.read_bytes()
    check(trial.sha(raw) == DIGEST, "Sensitivity plan changed")
    plan = json.loads(raw)
    for key in ("planSHA256", "selectionSHA256", "inputsSHA256"):
        check(data[key] == plan[key], "Different source inputs")
    names = [r["scene"] for r in data["scenes"]]
    keep = set(plan["keep"])
    skip = {r["scene"] for r in plan["flagged"]}
    check(len(names) == len(set(names)) == 9 and set(names) == keep | skip and
          not keep & skip and len(skip) == 3, "Invalid review groups")
    for study, group in (("primary", set(names)), ("sensitivity", keep)):
        sizes = counts(data["scenes"], group)
        check(dict(scenes=len(group), small=sizes["small"], all=sizes["references"]) ==
              plan["totals"][study], "Reference totals differ")
    return tuple(i for i, name in enumerate(names) if name in keep)


def spread(before, after):
    check(len(before) == len(after) == 9 and all(type(x) is int and x >= 0
          for row in (before, after) for x in row), "Expected nine counts per layout")
    deltas = [b - a for a, b in zip(before, after)]
    values = [sum(deltas[i] for i in group) for group in CHOICES]
    check(len(values) == 84, "Expected 84 six-scene subsets")
    return dict(minChange=min(values), maxChange=max(values),
                up=sum(v > 0 for v in values), same=values.count(0),
                down=sum(v < 0 for v in values))


def comparisons(data):
    indices = checked_indices(data)
    check(tuple(data["signals"]) == STATES and data["person"][0] == "matched",
          "Unexpected count fields")
    cases = {(r["model"], r["cut"], r["subset"], r["layout"]): r["perScene"]
             for r in data["rows"]}
    check(len(cases) == len(data["rows"]) == 160, "Unexpected number of measurements")
    rows = []
    for (model, cut, subset, layout), present in cases.items():
        count = sum(data["scenes"][i]["small" if subset == "small" else "references"]
                    for i in indices)
        for baseline in ("full", "halves"):
            previous = cases[model, cut, subset, baseline]
            row = dict(model=model, cut=cut, subset=subset, baseline=baseline,
                       layout=layout, references=count)
            if model in ("ppe", "newppe"):
                for side, arr in (("Base", previous), ("View", present)):
                    cells = {name + side: sum(arr[i][k] for i in indices)
                             for k, name in enumerate(STATES)}
                    check(sum(cells.values()) == count, "Equipment totals differ")
                    row.update(cells)
            else:
                a, b = [r[0] for r in previous], [r[0] for r in present]
                row.update(matchedBase=sum(a[i] for i in indices),
                           matchedView=sum(b[i] for i in indices), **spread(a, b))
                delta = row["matchedView"] - row["matchedBase"]
                check(row["minChange"] <= delta <= row["maxChange"], "Outside subset range")
            rows.append(row)
    return rows


def main():
    cli = argparse.ArgumentParser(description=__doc__)
    cli.add_argument("--csv", action="store_true", help="Print 320 comparisons")
    args = cli.parse_args()
    data = trial.derive()
    check(trial.encoded(data) == trial.REPORT.read_bytes(), "Published study changed")
    rows = comparisons(data)
    if args.csv:
        writer = csv.DictWriter(sys.stdout, HEAD, lineterminator="\n")
        writer.writeheader()
        writer.writerows(rows)
        return
    print("Nine images retained in primary analysis. Six images in sensitivity check.")
    print("84 subsets per person comparison. Overlapping subsets are dependent.")
    for row in rows:
        if (row["cut"], row["subset"], row["baseline"], row["layout"]) == (
                .35, "small", "full", "squares"):
            print(json.dumps(row))


if __name__ == "__main__":
    try:
        main()
    except (KeyError, IndexError, OSError, TypeError, ValueError) as exc:
        sys.exit(str(exc))
