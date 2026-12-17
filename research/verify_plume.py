"""Recount every published clip setting without weights, runtime or video."""
import argparse
from collections import Counter
from hashlib import sha256
import itertools
import json
import re

if __package__:
    from . import plume_score as score
else:
    import plume_score as score

RELEASE = score.ROOT/"outputs/plume.json"
EXPECTED = "939de2764ed1d571f18c06939284257f018719cf80903363d1f8bf51f8b915dc"
check = score.check
metadata = dict(schema=1, ffmpeg="8.1.1", numpy="2.2.6", opencv="4.12.0", runtime="1.32.0")


def paths(tag=None):
    if tag is None:
        return RELEASE
    check(re.fullmatch("[a-z][a-z0-9-]{0,29}", tag), "Check the local run name")
    path = score.ROOT/"work"/"plume"/tag/"scores.json"
    check(path.resolve() == path, "No linked output paths")
    return path


def verify_input(data, plan):
    header = dict(metadata, plan=score.PIN, source={
        name: sha256((score.PLAN.parent/name).read_bytes()).hexdigest()
        for name in ("plume_collect.py", "plume_score.py")})
    check(score.encode({k: v for k, v in data.items() if k not in ("clips", "summary")}) ==
          score.encode(header), "Unexpected provenance or provider")
    wanted = [(code+sign+f"{i:02}", task, label)
              for task, code in (("flame", "F"), ("smoke", "S"))
              for sign, label, field in (("+", "pos", "positive"), ("-", "neg", "negative"))
              for i in range(1, plan["archives"][task][field]+1)]
    clips = data["clips"]
    check(type(clips) is list and len(clips) == len(wanted) == plan["clock"]["total"],
          "Wrong number of clips")
    totals = Counter()
    for row, name in zip(clips, wanted):
        ints = {"slots", "durationMS", "held", "decoded", "declared"}
        check(set(row) == ints | {"key", "task", "truth", "scores"} and
              (row["key"], row["task"], row["truth"]) == name, "Unexpected experimental unit")
        check(all(type(row[k]) is int and row[k] >= 0 for k in ints) and
              min(row["decoded"], row["declared"], row["durationMS"], row["slots"]) > 0 and
              0 <= 200*row["slots"]-row["durationMS"] <= 200 and row["slots"] <= 6000 and
              1 <= row["slots"]-row["held"] <= row["decoded"], "Incorrect time grid")
        mask = None
        scores = row["scores"]
        check(set(scores) == set(plan["tasks"][row["task"]]["methods"]), "Changed model set")
        for seq in scores.values():
            check(type(seq) is list and len(seq) == row["slots"] and
                  all(type(x) is int and -1 <= x <= 10000 for x in seq), "Unexpected trace")
            missing = tuple(i for i, v in enumerate(seq) if v < 0)
            check(len(missing) == row["held"] and 0 not in missing and mask in (None, missing)
                  and all(y-x >= 2 for x, y in zip(missing, missing[1:])), "Unsynchronised gaps")
            mask = missing
        totals.update({k: row[k] for k in ints})
        totals.update(clips=1, changed=int(row["decoded"] != row["declared"]),
                      inferences=(row["slots"]-row["held"])*len(scores))
    check(totals["decoded"] == plan["clock"]["decoded"] and
          totals["declared"] == 40184 and totals["changed"] == 5, "Frame count mismatch")
    return dict(totals)


def reference(row, rule, threshold):
    """Independent definition in terms of explicit windows, including an incomplete last window."""
    n = 1 if rule == "single" else 2
    span = 1 if n == 1 else 3
    windows = [row[i:i+span] for i in range(len(row))]
    if any(sum(x >= threshold for x in w) >= n for w in windows):
        return 1
    if any(len(w)-w.count(-1) >= n for w in windows):
        return 0
    return -1


def count(rows):
    pos, neg = Counter(rows["pos"]), Counter(rows["neg"])
    p, n = sum(pos.values()), sum(neg.values())
    return {"P": p, "N": n, "TP": pos[1], "FP": neg[1], "TN": neg[0], "FN": pos[0]+pos[-1],
            "heldP": pos[-1], "heldN": neg[-1]}


def crossings(first, second):
    swap = {(1, 0): "loss", (0, 1): "gain", (1, 1): "both", (0, 0): "neither"}
    result = {}
    for label in ("pos", "neg"):
        pairs = list(zip(first[label], second[label], strict=True))
        hist = Counter(swap.get(k, "held") for k in pairs)
        result[label] = {k: hist[k] for k in (*swap.values(), "held")}
    check(result == score.paired(first, second), "Paired re-count failed")
    return result


def recount(data, spec):
    """Independently enumerate every threshold, rule, phase and ordered method pair."""
    results, public, comparisons = [], {}, 0
    for task in ("flame", "smoke"):
        part = spec["tasks"][task]
        members = [r for r in data["clips"] if r["task"] == task]
        primary = {}
        for cut, step in itertools.product((1000, 2500, 5000), (1, 5)):
            for offset in range(step):
                states = {}
                for rule, model in itertools.product(("single", "confirm"), part["methods"]):
                    table = {kind: [reference(r["scores"][model][offset::step], rule, cut)
                                    for r in members if r["truth"] == kind]
                             for kind in ("pos", "neg")}
                    metrics = count(table)
                    check(table == score.run(members, model, cut, step, offset, rule) and
                          score.counts(table) == metrics, "Check a clip decision or denominator")
                    key = (rule, model)
                    states[key] = table
                    if (cut, step, offset) == (2500, 1, 0):
                        primary[key] = table
                    results.append(dict(task=task, model=model, rule=rule, threshold=cut,
                                        hz=5//step, phase=offset, **metrics))
                for a, b in itertools.product(states.values(), repeat=2):
                    crossings(a, b)
                    comparisons += 1
                for model in part["methods"]:
                    for group in crossings(states["single", model], states["confirm", model]).values():
                        check(group["gain"] == 0, "Corroboration cannot create new hits")
        a, b = part["primaryPair"]
        c, d = part["sizeControl"]
        public[task] = dict(
            results={model: {rule: count(primary[rule, model]) for rule in ("single", "confirm")}
                     for model in part["methods"]},
            primaryPair=crossings(primary["confirm", a], primary["confirm", b]),
            sizeControl=crossings(primary["confirm", c], primary["confirm", d]),
            persistence={k: crossings(primary["single", k], primary["confirm", k])
                         for k in part["methods"]})
    check(len(results) == 360 and comparisons == 3600 and
          score.encode(public) == score.encode(data["summary"]) ==
          score.encode(score.summary(spec, data["clips"])), "Primary table mismatch")
    return results, comparisons


def verify(raw):
    data = json.loads(raw)
    check(score.encode(data) == raw, "Noncanonical or repeated fields")
    plan = score.plan()
    stats = verify_input(data, plan)
    results, paired = recount(data, plan)
    return dict(**stats, cases=len(results), comparisons=paired, sha256=sha256(raw).hexdigest()), results


def main():
    cli = argparse.ArgumentParser(description=__doc__)
    cli.add_argument("--run", help="Use work/plume/RUN/scores.json")
    cli.add_argument("--other", help="Require a byte-identical second local run")
    cli.add_argument("--table", action="store_true", help="Print all 360 rows as JSON")
    args = cli.parse_args()
    raw = paths(args.run).read_bytes()
    if args.other:
        check(args.run and args.run != args.other and not paths(args.run).samefile(paths(args.other))
              and raw == paths(args.other).read_bytes(), "Use two distinct, identical local runs")
    counts, results = verify(raw)
    if not args.run:
        check(counts["sha256"] == EXPECTED, "Check the public trace digest")
    print(json.dumps(results if args.table else counts, sort_keys=True))


if __name__ == "__main__":
    main()
