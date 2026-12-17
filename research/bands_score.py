"""Aggregate the paired link outcomes, never emitting person- or frame-level records."""
from hashlib import sha256
import json
from math import isfinite

if __package__:
    from . import bands_inputs as data, bands_methods as methods
else:
    import bands_inputs as data, bands_methods as methods

check = data.check
SWAPS = (("clear6", "mask6"), ("clear3", "mask3"), ("clear2", "mask2"),
         ("clear6", "clear3"), ("clear6", "clear2"), ("clear6", "clear1"),
         ("mask6", "mask3"), ("mask6", "mask2"), ("clear3", "clock3"),
         ("mask3", "clockMask3"))


def digest(values):
    return sha256(json.dumps(values, separators=(",", ":"), allow_nan=False).encode()).hexdigest()


def validate_rows(rows):
    for p, x, y, r, d in rows:
        check(all(isfinite(v) for v in (p, x, y, r, d)) and .15 <= p <= 1 and
              0 <= x < r <= 1920 and 0 <= y < d <= 1080, "Invalid detection geometry")
    check(len({tuple(v[1:]) for v in rows}) == len(rows), "Nonunique input geometry")
    return rows


def empty():
    def counts():
        return {c: {m: [0]*6 for m in data.METHODS} for c in data.RULES}
    return dict(groups={s: counts() for s in data.STRATA},
                paired={f"{a}-{b}": {m: [0]*2 for m in data.METHODS} for a, b in SWAPS},
                primary=[[0]*6 for _ in range(6)], blocks={}, windows=0)


def add(series, t, flags, outcomes):
    for setting in data.RULES:
        for method in data.METHODS:
            value = outcomes[(setting, method)]
            for k, on in zip(data.STRATA, flags):
                if on:
                    series["groups"][k][setting][method][value] += 1
    for a, b in SWAPS:
        for m in data.METHODS:
            v = int(outcomes[b, m] == 5) - int(outcomes[a, m] == 5)
            if v:
                series["paired"][f"{a}-{b}"][m][int(v < 0)] += 1
    i, j = (outcomes["mask3", m] for m in ("oc", "arc"))
    series["primary"][i][j] += 1
    block = series["blocks"].setdefault(str(t//30), [0, 0, 0, 0])
    block[0] += 1
    block[1] += int(i == 5)
    block[2] += int(j == 5)
    block[3] += int(i != 5 and j == 5)


def evaluate(memory, windows, run, js):
    series = empty()
    for start, (rows, boxes) in windows.items():
        first, last = (data.bind(b, memory[(tick*6, False)])
                       for b, tick in zip(boxes, (start, start+1)))
        known = set(last.values())
        methods_out = {(c, m): links for c, m, links in methods.compare(memory, start, js, run)}
        check(len(methods_out) == len(data.RULES)*len(data.METHODS), "Missing method")
        for left, right, flags in rows:
            outcomes = {key: methods.classify(first.get(left), last.get(right), answer, known)
                        for key, answer in methods_out.items()}
            check(all((v == 0) == (left not in first or right not in last)
                      for v in outcomes.values()), "Denominator drift")
            for method in data.METHODS:
                for k in ("6", "3", "2"):
                    a, b = outcomes["clear"+k, method], outcomes["mask"+k, method]
                    check((a == 1) == (b == 1), "Future mask changed a prior state")
            for c in ("clear3", "mask3"):
                ctrl = "clock3" if c == "clear3" else "clockMask3"
                check(outcomes[c, "local"] == outcomes[ctrl, "local"], "Wrong elapsed time")
            add(series, start, flags, outcomes)
        series["windows"] += 1
        if series["windows"] % 50 == 0:
            print("Scored windows", series["windows"], "of", len(windows), flush=True)
    return series
