"""Validate local evidence twice and report grouped counts only. No frame-level exports."""
import argparse
from collections import Counter
from hashlib import sha256
import itertools
import json
import re

if __package__:
    from . import ceiling_run as run
else:
    import ceiling_run as run

source, rules, core = run.source, run.rules, run.core
check, encode = source.check, source.encode
ARMS = tuple(itertools.product(run.old.METHODS, core.VIEWS, rules.RULES))
CLASSES = source.CLASSES
GATES = ("ambiguous", "outside", "owner", "accepted")
STAGES = ("loose", "raw", "accepted", "ranked", "chosen", "hit")
PAIRS = {
    "orientation": (("focus", "band"), ("focus", "axis")),
    "crop": (("full", "band"), ("focus", "band")),
    "direction": (("focus", "upright"), ("focus", "axis")),
    "permissive": (("focus", "band"), ("focus", "box")),
    "whole": (("full", "band"), ("full", "axis")),
}
BLOCKS = 6
DEST = source.ROOT/"outputs/ceiling.json"


def nonnegative(n):
    return type(n) is int and 0 <= n <= 10**7


def vector(items, count):
    return type(items) is list and len(items) == count and all(map(nonnegative, items))


def keys(obj, required):
    return type(obj) is dict and set(obj) == set(required)


def part(row, model, view, rule):
    return row["methods"][model][view]["rules"][rule]


def verify_frame(q, variant):
    check(keys(q, ("variant", "labels", "slots", "overflow", "poses", "reasons", "centers",
                   "methods")) and q["variant"] == variant and vector(q["labels"], 2)
          and 1 <= sum(q["labels"]) <= 2, "Check frame type or label totals")
    n = q["slots"]
    check(nonnegative(n) and n <= 4 and nonnegative(q["overflow"]) and nonnegative(q["poses"])
          and (not q["overflow"] or n == 4) and vector(q["reasons"], 4)
          and sum(q["reasons"]) == n and n-q["reasons"][0] <= q["poses"], "Pose counts disagree")
    check(keys(q["centers"], rules.RULES) and keys(q["methods"], run.old.METHODS),
          "Unexpected alignment or method")
    for rule, by_class in q["centers"].items():
        check(len(by_class) == 2, "Missing center diagnostics")
        for i, v in enumerate(by_class):
            check(vector(v, q["labels"][i]) and
                  all(x <= min(n, 2) and x <= y for x, y in zip(v, q["centers"]["box"][i], strict=True)),
                  "Impossible acceptance")
    for model, matrix in q["methods"].items():
        check(keys(matrix, core.VIEWS), "Wrong view")
        for v, result in matrix.items():
            check(keys(result, ("candidates", "calls", "batches", "rules")) and
                  all(nonnegative(result[f]) for f in ("candidates", "calls", "batches")) and
                  result["calls"] == {"full": 1, "squares": 2}.get(v, n)
                  and result["batches"] == ((result["candidates"]+7)//8 if model == "rf" else 0)
                  and (result["calls"] > 0 or result["candidates"] == 0) and
                  keys(result["rules"], rules.RULES), "Check shared model calls")
            fixed = result["rules"]["band"]
            for arm in result["rules"].values():
                check(keys(arm, ("gates", "states", "evidence")) and keys(arm["gates"], GATES)
                      and all(map(nonnegative, arm["gates"].values()))
                      and sum(arm["gates"].values()) == result["candidates"]
                      and vector(arm["states"], 4) and sum(arm["states"]) == n
                      and n-arm["states"][3]+arm["states"][2] <= arm["gates"]["accepted"]
                      and len(arm["evidence"]) == 2, "Unbalanced slot assignment")
                for k, e in enumerate(arm["evidence"]):
                    check(keys(e, (*STAGES, "extra")) and nonnegative(e["extra"]) and
                          all(e[t] == fixed["evidence"][k][t] for t in ("loose", "raw")), "Equipment candidates changed")
                    universe = set(range(q["labels"][k]))
                    for stage in STAGES:
                        values = e[stage]
                        check(type(values) is list and all(map(nonnegative, values))
                              and values == sorted(set(values)) and set(values) <= universe,
                              "Broken match path")
                        universe = set(values)
                    check(e["extra"]+len(e["hit"]) == arm["states"][k], "Lost signal")
            if not q["reasons"][-1]:
                check(all(result["rules"][p] == fixed for p in ("upright", "axis")),
                      "Unsupported pose must fall back")


def collect(tag):
    check(tag in ("first", "second"), "Use a named run")
    base = source.local(source.WORK/tag)
    data = source.local(base/"local.jsonl")
    meta = source.local(base/"meta.json")
    check(0 < data.stat().st_size < 12*2**20 and 0 < meta.stat().st_size < 8192, "Bad trace size")
    info = json.loads(meta.read_bytes(), object_pairs_hook=source.unique)
    check(keys(info, ("schema", "plan", "source", "trace", "outcomes",
                      "python", "ort", "cv", "pillow", "numpy")) and
          info["schema"] == 1 and info["plan"] == source.PIN and info["source"] == run.code()
          and re.fullmatch(r"[a-f0-9]{64}", info["trace"])
          and all(re.fullmatch(r"\d+\.\d+\.\d+", info[k]) for k in ("cv", "numpy", "pillow", "ort", "python"))
          and source.digest(data) == info["outcomes"], "Verify the frozen code, runtime and trace")
    rows = [json.loads(line, object_pairs_hook=source.unique) for line in data.read_bytes().splitlines()]
    check(len(rows) == 216 and data.read_bytes() == b"".join(encode(row) for row in rows), "Incomplete run")
    for i, row in enumerate(rows):
        verify_frame(row, rules.VARIANTS[i % 3])
        check(rows[(i//3)*3]["labels"] == row["labels"], "Reference counts changed")
    return info, rows


def total(rows, field, order):
    return {name: sum(row[field][i] for row in rows) for i, name in enumerate(order)}


def contrast(rows, key, model):
    """Reference hits, not slot counts. Do not pair unmatched boxes across methods."""
    stats = {}
    for k, name in enumerate(CLASSES):
        bins = Counter()
        for row in rows:
            arms = [part(row, model, v, rule) for v, rule in PAIRS[key]]
            a, b = (v["evidence"][k] for v in arms)
            shared = rules.compare(arms, row["labels"])[k]
            bins.update(dict(zip(("both", "gain", "loss", "neither"), shared, strict=True)))
            bins.update(extraA=a["extra"], extraB=b["extra"])
        stats[name] = dict(bins)
    for i, name in enumerate(("withheldA", "withheldB")):
        view, rule = PAIRS[key][i]
        stats[name] = sum(sum(part(v, model, view, rule)["states"][2:]) for v in rows)
    return stats


def one_arm(rows, model, view, rule):
    table = [part(row, model, view, rule) for row in rows]
    group = [row["methods"][model][view] for row in rows]
    summary = {name: sum(z[name] for z in group) for name in ("calls", "batches", "candidates")}
    summary["states"] = total(table, "states", core.STATES)
    summary["gates"] = {name: sum(row["gates"][name] for row in table) for name in GATES}
    for k, name in enumerate(CLASSES):
        refs = sum(row["labels"][k] for row in rows)
        results = [v["evidence"][k] for v in table]
        counts = {s: sum(len(q[s]) for q in results) for s in STAGES}
        counts.update(extra=sum(q["extra"] for q in results), missed=refs-counts["hit"])
        summary[name] = counts
    return summary


def report(rows):
    check(len(rows) == 72, "Use the entire warehouse test split")
    head = dict(frames=len(rows), labels=total(rows, "labels", CLASSES),
                alignment=total(rows, "reasons", rules.REASONS))
    for key in ("slots", "poses", "overflow"):
        head[key] = sum(r[key] for r in rows)
    head["empty"] = sum(r["slots"] == 0 for r in rows)
    head["geometry"] = {}
    for rule in rules.RULES:
        head["geometry"][rule] = {}
        for k, name in enumerate(CLASSES):
            counts = Counter(n for r in rows for n in r["centers"][rule][k])
            head["geometry"][rule][name] = dict(zero=counts[0], one=counts[1], many=counts[2])
    head["arms"] = {
        model: {v: {rule: one_arm(rows, model, v, rule) for rule in rules.RULES}
                for v in core.VIEWS} for model in run.old.METHODS}
    head["paired"] = {m: {k: contrast(rows, k, m) for k in PAIRS} for m in run.old.METHODS}
    head["blocks"] = [
        dict(labels=total(rows[i:i+12], "labels", CLASSES),
             **{m: {k: contrast(rows[i:i+12], k, m) for k in PAIRS} for m in run.old.METHODS})
        for i in range(0, len(rows), 12)]
    return head


def check_summary(group):
    check(keys(group, ("frames", "labels", "alignment", "slots", "poses", "overflow", "empty",
                       "geometry", "arms", "paired", "blocks")) and group["frames"] == 72
          and group["labels"] == {"helmet": 66, "noHelmet": 59}, "Unexpected frame totals")
    n = group["slots"]
    check(keys(group["alignment"], rules.REASONS) and sum(group["alignment"].values()) == n
          and 0 <= group["empty"] <= 72 and 72-group["empty"] <= n <= (72-group["empty"])*4
          and group["poses"] >= n-group["alignment"]["unmatched"], "Bad pose or slot totals")
    for rule in rules.RULES:
        for k in CLASSES:
            loc = group["geometry"][rule][k]
            check(keys(loc, ("zero", "one", "many")) and sum(loc.values()) == group["labels"][k],
                  "Unbalanced centers")
    for m, view, rule in ARMS:
        this = group["arms"][m][view][rule]
        base = group["arms"][m][view]["band"]
        check(keys(this, ("states", "gates", "calls", "batches", "candidates", *CLASSES)) and
              keys(this["states"], core.STATES) and keys(this["gates"], GATES) and
              sum(this["states"].values()) == n and sum(this["gates"].values()) == this["candidates"]
              and this["calls"] == {"full": 72, "squares": 144}.get(view, n)
              and all(base[k] == this[k] for k in ("candidates", "calls", "batches")), "Bad arm totals")
        for k in CLASSES:
            e = this[k]
            values = [group["labels"][k], *(e[t] for t in STAGES)]
            check(keys(e, (*STAGES, "extra", "missed")) and values == sorted(values, reverse=True)
                  and e["hit"]+e["missed"] == group["labels"][k]
                  and e["hit"]+e["extra"] == this["states"][k]
                  and (e["raw"], e["loose"]) == (base[k]["raw"], base[k]["loose"]),
                  "Non-nested reference counts")
    blocks = group["blocks"]
    check(len(blocks) == BLOCKS and
          all(12 <= sum(v["labels"].values()) <= 24 for v in blocks), "Bad block count")
    for model in run.old.METHODS:
        for key, pair in PAIRS.items():
            q = group["paired"][model][key]
            a, b = [group["arms"][model][v][r] for v, r in pair]
            for k in CLASSES:
                cross = q[k]
                check(keys(cross, ("both", "gain", "loss", "neither", "extraA", "extraB"))
                      and all(cross[c] == sum(block[model][key][k][c] for block in blocks)
                              for c in cross) and
                      all(sum(z[model][key][k][t] for t in ("both", "gain", "loss", "neither"))
                          == z["labels"][k] for z in blocks), "Unbalanced 12-frame blocks")
                check(a[k]["hit"] == cross["both"]+cross["loss"] and
                      b[k]["hit"] == cross["both"]+cross["gain"] and
                      (a[k]["extra"], b[k]["extra"]) == (cross["extraA"], cross["extraB"]),
                      "Disagreement counts differ from pooled results")
            for letter, arm in zip("AB", (a, b), strict=True):
                label = "withheld"+letter
                check(q[label] == sum(arm["states"][s] for s in ("conflict", "absent"))
                      == sum(block[model][key][label] for block in blocks), "Unbalanced withholds")
    def walk(obj):
        if isinstance(obj, dict):
            return all(walk(v) for v in obj.values())
        if isinstance(obj, list):
            return all(walk(v) for v in obj)
        return nonnegative(obj)
    check(walk(group), "Invalid public counts")


def verify(doc):
    spec = source.plan()
    check(keys(doc, ("schema", "plan", "code", "origin", "version", "runs", "runtime", "results"))
          and doc["schema"] == 1 and doc["runs"] == 2 and doc["plan"] == source.PIN
          and doc["origin"] == spec["source"]["doi"] and doc["version"] == spec["source"]["version"]
          and doc["code"] == {**run.code(), "ceiling_report.py": source.digest(source.PLAN.with_name(
              "ceiling_report.py"))} and keys(doc["results"], rules.VARIANTS)
          and keys(doc["runtime"], ("cv", "numpy", "ort", "pillow", "python"))
          and all(re.fullmatch(r"\d+\.\d+\.\d+", v) for v in doc["runtime"].values()),
          "Provenance changed")
    for group in doc["results"].values():
        check_summary(group)


def build():
    first, frames = collect("first")
    second, repeat = collect("second")
    for p in ("meta.json", "local.jsonl"):
        a, b = [source.local(source.WORK/name/p) for name in ("first", "second")]
        check(not a.samefile(b) and a.read_bytes() == b.read_bytes(), "Need two distinct, matching runs")
    check(encode(first) == encode(second) and encode(frames) == encode(repeat), "Runs differ")
    cfg = source.plan()
    data = {key: report(frames[i::3]) for i, key in enumerate(rules.VARIANTS)}
    doc = dict(schema=1, plan=source.PIN, origin=cfg["source"]["doi"], version=cfg["source"]["version"],
               code={**run.code(), "ceiling_report.py": source.digest(source.PLAN.with_name("ceiling_report.py"))},
               runs=2, runtime={k: first[k] for k in ("cv", "numpy", "ort", "pillow", "python")}, results=data)
    verify(doc)
    return doc


def main():
    parser = argparse.ArgumentParser(description=__doc__)
    mode = parser.add_mutually_exclusive_group()
    mode.add_argument("--recount", action="store_true", help="Compare two private runs with the release")
    mode.add_argument("--write", action="store_true", help="Create the first aggregate without overwriting")
    args = parser.parse_args()
    if args.write:
        raw = encode(build())
        with DEST.open("xb") as out:
            out.write(raw)
    else:
        raw = DEST.read_bytes()
        if args.recount:
            check(encode(build()) == raw, "Counts differ from the release")
    doc = json.loads(raw, object_pairs_hook=source.unique)
    verify(doc)
    check(raw == encode(doc), "Noncanonical result")
    print("Three versions of the same 72 test frames, 48 conditions each", sha256(raw).hexdigest())


if __name__ == "__main__":
    main()
