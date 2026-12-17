"""Deterministic loss schedules and exact overlap limits on a nominal time grid.

Only this module and the report checker are needed for the combinatorial
controls. No detector, pose arrays or wall-clock performance enter the bound.
"""
from hashlib import sha256
import json
from pathlib import Path

ROOT = Path(__file__).resolve().parents[1]
PIN = "98c958e80d66b73eedac48cb1ed4b3f2275fcdfdfa76c1933789871d19c07a20"
FILE = ROOT / "research/loss-plan.json"
STEP, MERGE, BLOCK = 200, 300, 8
METHODS = ("instant", "trend")
LABELS = ("fall", "sit", "kneel", "pickup", "other")
RUNS = (0, 1, 2, 4)
LIMITS = (3, 1, 5)
MASKS = {"clear": 0, "lower": .35}
GATES = ("clock", "delivery", "pose", "decision", "response", "matched")


def check(ok, message):
    if not ok:
        raise ValueError(message)


def digest(path):
    return sha256(path.read_bytes()).hexdigest()


def plan():
    check(digest(FILE) == PIN, "Review changed loss protocol")
    p = json.loads(FILE.read_bytes())
    for k, v in p["files"].items():
        check(digest(ROOT/k) == v, "Pinned input changed: "+k)
    check(p["block"] == p["phases"] == BLOCK and p["stepMS"] == STEP and p["mergeMS"] == MERGE
          and p["rules"] == list(METHODS) and p["drop"] == list(RUNS)
          and p["gates"] == list(GATES) and p["lower"] == list(MASKS.values())
          and p["thresholds"] == [q/10 for q in LIMITS], "Schedule or counting rule changed")
    return p


def period(run):
    check(type(run) is int and run in RUNS, "Unsupported loss schedule")
    return max(1, run*2)


def schedule(n, run, phase):
    check(type(n) is int and n >= 2 and type(phase) is int and 0 <= phase < BLOCK,
          "Invalid sequence length or phase")
    cycle = period(run)
    width = (n-2)//BLOCK * BLOCK
    start = (n-width)//2
    kept = [not run or not start <= i < start+width or (i-start-phase) % cycle < run
            for i in range(n)]
    check(kept[0] and kept[-1] and sum(kept) == n - (width//2 if run else 0),
          "Unbalanced observations")
    return kept


def balance(n):
    bank = {}
    for k in RUNS:
        patterns = [schedule(n, k, j) for j in range(BLOCK)]
        check(all(a == patterns[j % period(k)] for j, a in enumerate(patterns)),
              "Unexpected offset alias")
        bank[k] = [sum(c) for c in zip(*patterns, strict=True)]
    check(bank[1] == bank[2] == bank[4] and set(bank[4]) <= {4, 8},
          "Unbalanced coverage across phases")


def components(ticks, end):
    """Any legal merged interval has its endpoints in just one component."""
    check(type(end) is int and end > 0, "Invalid recording length")
    parts = []
    prev = -1
    for t in ticks:
        check(type(t) is int and prev < t < end and t % STEP == 0,
              "Duplicate, out-of-order or off-grid time")
        if not parts or t-prev > STEP+MERGE:
            parts.append([])
        parts[-1].append(t)
        prev = t
    return parts


def best_possible(ticks, ref, end):
    """Exact maximum tIoU numerator and denominator, including partial ends.

    Within a component, choosing every available tick between any given
    endpoints yields one interval. Conversely, a larger gap cannot be crossed.
    This exhausts the legal intervals even though the actual classifier has
    no access to the annotation. A zero intersection is represented by 0/1.
    """
    a, b = ref
    check(type(a) is type(b) is int and 0 <= a < b <= end, "Invalid reference")
    best_i, best_u = 0, 1
    for part in components(ticks, end):
        for j, l in enumerate(part):
            if l >= b:
                break
            for r in part[j:]:
                stop = min(end, r+STEP)
                intersection = min(stop, b)-max(l, a)
                if intersection <= 0:
                    continue
                union = b-a + stop-l - intersection
                if intersection*best_u > best_i*union:
                    best_i, best_u = intersection, union
    return best_i, best_u


def supports(ref, end, delivered, usable, decided):
    layers = [list(range(0, end, STEP)), delivered, usable, decided]
    out = []
    for i, row in enumerate(layers):
        if i:
            check(set(row) <= set(layers[i-1]), "Removed tick returned")
        out.append(best_possible(row, ref, end))
    for (a, b), (c, d) in zip(out, out[1:]):
        check(a*d >= b*c, "An extra constraint improved the optimum")
    return out


def failure(bounds, threshold, hit):
    check(threshold in LIMITS and len(bounds) == 4, "Unknown threshold or bound")
    for k, (num, den) in enumerate(bounds):
        if num*10 < threshold*den:
            check(not hit, "Reported a match past the theoretical limit")
            return GATES[k]
    return "matched" if hit else "response"


def encode(value):
    return (json.dumps(value, allow_nan=False, separators=(",", ":"))+"\n").encode()


def save(path, value):
    if not path.is_absolute():
        path = Path.cwd()/path
    check(path.resolve() == path and (ROOT/"work") in path.parents and path.suffix == ".json",
          "Use a new local JSON under work/")
    with path.open("xb") as f:
        f.write(encode(value))
