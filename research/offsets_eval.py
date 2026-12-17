"""Compare the registered timing hypotheses without opening video or tracking people."""
import argparse
from collections import Counter, defaultdict
from itertools import groupby
import json

if __package__:
    from . import offsets_inputs as source
else:
    import offsets_inputs as source


check = source.check
KEYS = ("written", "elapsed", "filename")
RESULT = source.ROOT/"outputs"/"offsets.json"


def greedy(left, right, tolerance):
    """Earliest compatible pair. Inputs are sorted within one class."""
    i = j = n = 0
    while i < len(left) and j < len(right):
        if left[i] < right[j]-tolerance:
            i += 1
        elif right[j] < left[i]-tolerance:
            j += 1
        else:
            i += 1
            j += 1
            n += 1
    return n


def optimal(left, right, tolerance):
    """Prefix DP over ordered time. Crossing edges can be uncrossed on a line."""
    prev = [0]*(len(right)+1)
    for t in left:
        row = [0]
        for j, u in enumerate(right):
            n = max(prev[j+1], row[j])
            if abs(t-u) <= tolerance:
                n = max(n, 1+prev[j])
            row.append(n)
        prev = row
    return prev[-1]


def group_starts(frame_list, bounds, shift=0):
    low, high = bounds
    result = defaultdict(list)
    for label, n in frame_list:
        if low <= n < high:
            result[label].append((n+shift) % 9000)
    return {k: sorted(v) for k, v in result.items()}


def match(pair, docs, spec, tol, shift, solver):
    exposure = spec["exposure"]
    a = group_starts(docs[pair.a]["starts"], exposure["a"])
    b = group_starts(docs[pair.b]["starts"], exposure["b"], shift)
    offsets = {k: spec["rules"][k]*pair.offset for k in KEYS}
    check(offsets["filename"] == source.filename_offset(pair.a, pair.b), "Filename direction")
    scores = {k: 0 for k in KEYS}
    for label in a.keys() & b.keys():
        for k, delta in offsets.items():
            mapped = [t+delta for t in a[label]]
            scores[k] += solver(mapped, b[label], tol)
    if not pair.offset:
        check(len(set(scores.values())) == 1, "Equal clocks must give equal counts")
    left = sum(map(len, a.values()))
    right = sum(map(len, b.values()))
    check(all(0 <= n <= min(left, right) for n in scores.values()), "Impossible match count")
    return {**scores, "a": left, "b": right, "pairs": 1,
            "empty": int(not max(scores.values())), "noInput": int(not left or not right)}


def total(rows):
    q = Counter()
    for _, value in rows:
        q.update(value)
    return dict(q)


def split(rows, fn):
    return {k: total(g) for k, g in groupby(sorted(rows, key=fn), key=fn)}


def delta(c):
    return c["filename"]-c["written"]


def wins(groups):
    return dict(wins=sum(delta(c) > 0 for c in groups), ties=sum(delta(c) == 0 for c in groups),
                losses=sum(delta(c) < 0 for c in groups))


def summarize(rows):
    t = total(rows)
    return dict(total=t, decisions=wins([v for _, v in rows]))


def main_detail(rows):
    result = summarize(rows)
    days = split(rows, lambda r: r[0].slot[:10])
    cameras = split(rows, lambda r: r[0].cameras)
    slots = split(rows, lambda r: r[0].slot)
    changes = sorted(delta(result["total"])-delta(t) for t in days.values())
    return {**result, "days": days, "cameras": cameras, "slots": len(slots),
            "slotDecisions": wins(slots.values()), "dayDecisions": wins(days.values()),
            "leaveDayOut": [changes[0], changes[-1]]}


def policies(spec):
    for t in spec["checks"]["tolerances"]:
        for shift in spec["checks"]["shifts"]:
            yield t, shift


def cohort(spec, group, docs, solver):
    check(len(group) > 0, "Empty cohort")
    m = {}
    for tolerance, shift in policies(spec):
        rows = [(p, match(p, docs, spec, tolerance, shift, solver)) for p in group]
        if tolerance == spec["primary"]["tolerance"] and shift == 0:
            detail = main_detail(rows)
        m[f"{tolerance}/{shift}"] = summarize(rows)
    return {"primary": detail, "conditions": m, "files": len(source.ids(group))}


def build(spec, meta, pairs, docs, solver):
    inventory, counts, geometry = source.inventory(spec, meta)
    check(sorted(pairs) == inventory and sorted(docs) == source.ids(pairs), "Incorrect input set")
    classes = {k: cohort(spec, [p for p in pairs if p.group == k], docs, solver)
               for k in ("comparison", "zero", "discovery")}
    return dict(schema=1, plan=source.PIN, inputs=source.digest(source.encode(docs)),
                code=code(), table=dict(counts), byCamera=geometry, results=classes,
                reduced=dict(actions=sum(len(doc["starts"]) for doc in docs.values()),
                             bytes=sum(doc["bytes"] for doc in docs.values()),
                             empty=sum(not doc["starts"] for doc in docs.values()),
                             duplicates=sum(doc["duplicates"] for doc in docs.values())))


def code():
    return {name: source.digest((source.ROOT/"research"/name).read_bytes())
            for name in ["offsets_inputs.py", "offsets_eval.py"]}


def run(spec):
    meta = source.metadata(spec)
    pairs, _, _ = source.inventory(spec, meta)
    docs = source.records(spec, meta, pairs)
    a = build(spec, meta, pairs, docs, greedy)
    b = build(spec, meta, pairs[::-1], docs, optimal)
    check(source.encode(a) == source.encode(b), "Solvers or pair ordering disagree")
    return a


def nat(x):
    return type(x) is int and x >= 0


def check_total(r, expected, equal):
    check(set(r) == {*KEYS, "a", "b", "pairs", "empty", "noInput"}
          and all(nat(v) for v in r.values()), "Invalid count")
    check(r["pairs"] == expected > 0 and r["noInput"] <= r["empty"] <= expected
          and max(r[k] for k in KEYS) <= min(r["a"], r["b"]), "Inconsistent count")
    check((r["empty"] == expected) == (max(r[k] for k in KEYS) == 0), "Inconsistent empty count")
    if equal:
        check(len({r[k] for k in KEYS}) == 1, "Zero offset changed matches")


def check_wins(w, n, equal=False):
    check(set(w) == {"wins", "ties", "losses"} and all(nat(x) for x in w.values())
          and sum(w.values()) == n, "Decisions do not sum")
    check(not equal or w["ties"] == n, "Zero control should always tie")


def verify(doc, spec):
    import re
    counts = spec["known"]["counts"]
    check(set(doc) == {"schema", "plan", "inputs", "code", "table", "byCamera", "results", "reduced"}
          and doc["schema"] == 1 and doc["plan"] == source.PIN and doc["code"] == code()
          and re.fullmatch(r"[a-f0-9]{64}", doc["inputs"]), "Missing source reference")
    check(doc["table"] == counts and all(nat(n) for n in doc["table"].values()), "Table changed")
    red = doc["reduced"]
    check(set(red) == {"actions", "bytes", "empty", "duplicates"} and all(nat(n) for n in red.values())
          and red["empty"] <= counts["pairedInputs"] and red["bytes"] > 0, "Bad input counts")
    summed = Counter()
    for k, line in doc["byCamera"].items():
        check(re.fullmatch(r"G\d{3}-G\d{3}", k) and set(line) <= {"zero", "opposite", "missingTarget"}
              and all(nat(x) for x in line.values()), "Camera table")
        summed.update(line)
    check(summed == dict(zero=counts["namedZero"], opposite=counts["namedNonzero"],
                         missingTarget=counts["orphan"]), "Clock totals differ")
    check(set(doc["results"]) == {"comparison", "discovery", "zero"}, "Missing cohort")
    for name, block in doc["results"].items():
        n = counts[name]
        equal = name == "zero"
        check(set(block) == {"conditions", "files", "primary"} and nat(block["files"])
              and 0 < block["files"] <= n*2, "Invalid number of files")
        check(set(block["conditions"]) == {f"{t}/{s}" for t, s in policies(spec)}, "Missing conditions")
        detail = block["primary"]
        check(set(detail) == {"total", "decisions", "days", "cameras", "slots", "slotDecisions",
                              "dayDecisions", "leaveDayOut"}, "Missing primary breakdown")
        main = detail["total"]
        check_total(main, n, equal)
        for key, row in block["conditions"].items():
            check(set(row) == {"total", "decisions"}, "Condition layout")
            r = row["total"]
            check_total(r, n, equal)
            check_wins(row["decisions"], n, equal)
            check(all(r[k] == main[k] for k in ("a", "b", "noInput")), "Different eligibility")
        check(block["conditions"]["30/0"] == {k: detail[k] for k in ("total", "decisions")},
              "Incorrect primary comparison")
        for s in spec["checks"]["shifts"]:
            items = [block["conditions"][f"{t}/{s}"]["total"] for t in spec["checks"]["tolerances"]]
            for a, b in zip(items, items[1:]):
                check(all(a[k] <= b[k] for k in KEYS) and a["empty"] >= b["empty"],
                      "Nonmonotonic sensitivity check")
        for key in ("days", "cameras"):
            for group, value in detail[key].items():
                if key == "days":
                    check(re.fullmatch(r"2018-03-\d\d", group), "Bad date")
                else:
                    check(group in doc["byCamera"] and (group == "G340-G424") == (name == "discovery"),
                          "Wrong camera group")
                check_total(value, value["pairs"], equal)
            check(total(detail[key].items()) == main, "Groups do not sum")
        days = detail["days"]
        check(nat(detail["slots"]) and len(days) <= detail["slots"] <= n, "Wrong slot count")
        if name == "comparison":
            check(detail["slots"] == counts["primarySlots"], "Unexpected primary slots")
        check_wins(detail["slotDecisions"], detail["slots"], equal)
        check_wins(detail["dayDecisions"], len(days), equal)
        check(wins(days.values()) == detail["dayDecisions"], "Invalid date totals")
        values = [delta(main)-delta(r) for r in days.values()]
        check(detail["leaveDayOut"] == [min(values), max(values)], "Influence range differs")
    check(sum(x["files"] for x in doc["results"].values()) == counts["pairedInputs"],
          "File counts do not add up")


def main():
    parser = argparse.ArgumentParser(description=__doc__)
    actions = parser.add_mutually_exclusive_group()
    actions.add_argument("--write", action="store_true", help="Create a new aggregate from local records")
    actions.add_argument("--recount", action="store_true", help="Recompute and compare with the release")
    args = parser.parse_args()
    spec = source.plan()
    if args.write:
        fresh = run(spec)
        verify(fresh, spec)
        with RESULT.open("xb") as f:
            f.write(source.encode(fresh))
    data = RESULT.read_bytes()
    doc = json.loads(data, object_pairs_hook=source.unique)
    check(data == source.encode(doc), "Noncanonical result")
    verify(doc, spec)
    if args.recount:
        check(data == source.encode(run(spec)), "Counts differ from the public release")
    print("Verified 155 clip pairs under 3 clocks, 3 tolerances and 4 time shifts", source.digest(data))


if __name__ == "__main__":
    main()
