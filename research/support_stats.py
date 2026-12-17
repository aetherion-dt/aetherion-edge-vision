"""Score diagnostics on fixed clusters. Validation uses the CPU ranking and
a second implementation of the three alternative denominators in Python.
"""
from collections import Counter
import math

if __package__:
    from . import tiles_score as metric
else:
    import tiles_score as metric

check = metric.check
METHODS = ("F3", "aligned", "floor", "omit")
CAPS = (4, 12, 24)
CUTS = (30, 50, 70)
LEVELS = ("F2", "F3")
EPS = .000001


def scores(item):
    a, c, u, p = (item[k] for k in ("numerator", "cover", "support", "probability"))
    check(0 < a <= u*p+1e-12 and 0 < p <= 1 and 0 < u <= 5 and 0 <= c <= 1+1e-12,
          "Inconsistent cluster support")
    base = a/(c+EPS)
    aligned, floor = (a/(max(low, c, u)+EPS) for low in (0, 1))
    check(0 < floor <= aligned <= min(p+1e-12, base) and base == item["row"][0], "Score bound")
    return dict(F3=base, aligned=aligned, floor=floor, omit=base if c else None)


def validate(refs, cpu, proof):
    for k, rows in cpu.items():
        js = proof["initial"][k]
        check(len(rows) == len(js) <= 24, "Different number of CPU and JS outputs")
        for a, b in zip(rows, js):
            check(abs(a[0]-b[0]) <= 1e-9 and max(abs(x-y) for x, y in zip(a[1:], b[1:])) <= 1e-6,
                  "Ranks or coordinates disagree")
        for cap in CAPS:
            for cut in CUTS:
                check(metric.assign(refs, rows[:cap], cut/100) == metric.assign(refs, js[:cap], cut/100),
                      "Matched references disagree")
    for mode, trace in proof["trace"].items():
        check(mode in LEVELS and len(trace) <= 500 and
              proof["initial"][mode] == [r["row"] for r in trace[:24]], "Unexpected peak order")
        for t in trace:
            check(0 < t["numerator"] <= t["support"]*t["probability"]+1e-12 and
                  t["row"][0] == t["numerator"]/(t["cover"]+EPS) and
                  0 < t["probability"] <= 1 and all(map(math.isfinite, t["row"])),
                  "Score numerator, denominator or member support drift")
    trace = proof["trace"]["F3"]
    choices = [scores(r) for r in trace]
    for method in METHODS:
        order = sorted((n for n, m in enumerate(choices) if m[method] is not None),
                       key=lambda i: (-choices[i][method], i))[:24]
        expect = [[choices[n][method], *trace[n]["row"][1:]] for n in order]
        check(order == proof["variants"]["orders"][method] and
              expect == proof["variants"]["ranks"][method], "Alternative rescoring changed a box")


def tallies(sequence):
    above = sum(t["row"][0] > 1 for t in sequence)
    zero = sum(t["cover"] == 0 for t in sequence)
    both = sum(t["cover"] == 0 and t["row"][0] > 1 for t in sequence)
    larger = sum(t["row"][0] > t["probability"]+1e-12 for t in sequence)
    return dict(boxes=len(sequence), above=above, zero=zero, both=both, beyond=larger,
                aboveFrames=int(above > 0), zeroFrames=int(zero > 0), frames=1)


def switch(orders, cap):
    prior = orders["F3"][:cap]
    counts = dict(frames=1)
    for k, ids in orders.items():
        new = ids[:cap]
        counts[k+"Out"] = len(new)
        if k != "F3":
            counts[k+"Lead"] = int(prior[:1] != new[:1])
            counts[k+"Set"] = int(set(prior) != set(new))
            counts[k+"Order"] = int(prior != new)
            counts[k+"Added"] = len(set(new)-set(prior))
            counts[k+"Removed"] = len(set(prior)-set(new))
    return counts


def matches(refs, ranked, cap, cut, detailed=False):
    picks = {key: set(metric.assign(refs, rows[:cap], cut/100)[0]) for key, rows in ranked.items()}

    def count(g):
        r = dict(ref=len(g))
        for key, found in picks.items():
            r[key] = len(found & g)
            if key != "F3":
                r[key+"Gain"] = len((found-picks["F3"]) & g)
                r[key+"Loss"] = len((picks["F3"]-found) & g)
        return r

    all_refs = set(range(len(refs)))
    result = count(all_refs)
    if not detailed:
        return result
    small = {i for i, r in enumerate(refs) if r.box[3]-r.box[1] < 64}
    return result, count(small), count(all_refs-small)


class Tally:
    def __init__(self):
        self.counters = {}
        self.maximum = {k: 0 for k in (*LEVELS, *METHODS[1:])}
        self.seconds = 0

    def add(self, key, values):
        self.counters.setdefault(key, Counter()).update(values)

    def update(self, refs, proof):
        block = str(self.seconds//30)
        self.seconds += 1
        for method in LEVELS:
            peaks = proof["trace"][method]
            self.add(method+"/all", tallies(peaks))
            if peaks:
                self.maximum[method] = max(peaks[0]["row"][0], self.maximum[method])
            for n in CAPS:
                count = tallies(peaks[:n])
                self.add(method+"/"+str(n), count)
                if n == 12:
                    self.add("b"+block+"/"+method, count)
        variants = proof["variants"]
        for key, ranks in variants["ranks"].items():
            if ranks:
                self.maximum[key] = max(ranks[0][0], self.maximum[key])
        for n in CAPS:
            order = switch(variants["orders"], n)
            self.add("order/"+str(n), order)
            if n == 12:
                self.add("b"+block+"/order", order)
            for cut in CUTS:
                main = (n == 12 and cut == 50)
                result = matches(refs, variants["ranks"], n, cut, main)
                if main:
                    result, small, rest = result
                    self.add("small", small)
                    self.add("rest", rest)
                    self.add("b"+block+"/labels", result)
                self.add(f"{n}/{cut}", result)

    def record(self):
        return dict(seconds=self.seconds, peak=self.maximum, counts={k: dict(v) for k, v in self.counters.items()})
