"""Clip-level presence metrics for FIRESENSE. No AI packages or video required."""
from bisect import bisect_right
from fractions import Fraction
from hashlib import sha256
import json
from pathlib import Path

ROOT = Path(__file__).resolve().parents[1]
PLAN = ROOT / "research" / "plume-plan.json"
PIN = "e4522a17c78b5d607be3bafb98abf69a81a6b4428ba096cbfef5a6665690c730"
ARCHIVE_ORDER = ("flame", "smoke")
BANDS = ("pos", "neg")
DIVISOR = 10000
LABELS = {"flame": "F", "smoke": "S"}


def check(valid, message):
    if not valid:
        raise ValueError(message)


def encode(data):
    return (json.dumps(data, sort_keys=True, separators=(",", ":"),
                       ensure_ascii=False, allow_nan=False)+"\n").encode()


def plan():
    raw = PLAN.read_bytes()
    check(sha256(raw).hexdigest() == PIN, "Changed FIRESENSE study")
    data = json.loads(raw)
    check(data["rules"]["divisor"] == DIVISOR, "Score scale changed")
    for name, expected in data["conversion"].items():
        check(sha256((PLAN.parent/name).read_bytes()).hexdigest() == expected,
              "Check the local conversion code")
    return data


def clock(pts, unit, last_duration):
    """Relative to first actual frame. Exact times, no synthetic first packet.

    Return frame indices per scheduled 200 ms. Reusing one frame never
    supplies a second piece of evidence, including on a thinned clock.
    """
    check(pts and all(type(p) is int for p in pts) and type(last_duration) is int
          and last_duration > 0 and isinstance(unit, Fraction) and unit > 0, "Missing timestamps")
    gaps = [b-a for a, b in zip(pts, pts[1:])]
    check(all(0 < x*unit <= Fraction(1, 4) for x in gaps+[last_duration]),
          "Non-increasing times or long gap")
    # Scale the scheduled and observed times to one integer clock.
    grid = [(p-pts[0])*unit.numerator*5 for p in pts]
    end = grid[-1]+last_duration*unit.numerator*5
    check(0 < end <= 1200*5*unit.denominator, "Unexpected clip duration")
    indices, last = [], None
    for now in range(0, end, unit.denominator):
        pos = bisect_right(grid, now)-1
        check(pos >= 0, "Future frame")
        indices.append(pos if pos != last else -1)
        last = pos
    return indices


def support(row, method, threshold):
    """Three states. +1 for a signal, 0 for none, -1 if the clock cannot decide."""
    check(method in ("single", "confirm") and type(threshold) is int
          and 0 < threshold <= DIVISOR, "Unexpected rule")
    seen = hit = None
    possible = False
    first = None
    for j, p in enumerate(row):
        check(type(p) is int and -1 <= p <= DIVISOR, "Invalid trace value")
        if p < 0:
            continue
        possible |= method == "single" or (seen is not None and j-seen <= 2)
        seen = j
        if p >= threshold:
            if first is None and (method == "single" or (hit is not None and j-hit <= 2)):
                first = j
            hit = j
    if not possible:
        return -1
    return int(first is not None)


def counts(outcomes):
    p, n = outcomes["pos"], outcomes["neg"]
    check(p and n and all(type(s) is int and s in (-1, 0, 1) for s in p+n),
          "Missing clip decisions")
    return dict(P=len(p), N=len(n), TP=p.count(1), FN=len(p)-p.count(1), TN=n.count(0),
                FP=n.count(1), heldP=p.count(-1), heldN=n.count(-1))


def paired(a, b):
    """Direction is from a to b. A hold is not evidence of absence."""
    check(set(a) == set(b) == set(BANDS), "Mismatched labels")
    rows = {}
    for label in BANDS:
        check(len(a[label]) == len(b[label]), "Unpaired clips")
        bins = dict(gain=0, loss=0, both=0, neither=0, held=0)
        for x, y in zip(a[label], b[label]):
            check(x in (-1, 0, 1) and y in (-1, 0, 1), "Unexpected state")
            key = ("held" if -1 in (x, y) else "both" if x == y == 1 else
                   "neither" if x == y else "gain" if y == 1 else "loss")
            bins[key] += 1
        rows[label] = bins
    return rows


def run(segments, key, threshold, stride, phase, rule):
    check(stride in (1, 5) and 0 <= phase < stride, "Invalid sampling phase")
    outcomes = {label: [] for label in BANDS}
    for clip in segments:
        row = clip["scores"][key]
        outcomes[clip["truth"]].append(support(row[phase::stride], rule, threshold))
    return outcomes


def primary(config, task, clips):
    thresholds = config["rules"]["primaryThreshold"]
    group = config["tasks"][task]
    a, b = group["primaryPair"]
    c, d = group["sizeControl"]
    result = {(name, method): run(clips, name, thresholds, 1, 0, method)
              for name in group["methods"] for method in config["rules"]["methods"]}
    return dict(
        results={name: {m: counts(result[name, m]) for m in config["rules"]["methods"]}
                 for name in group["methods"]},
        primaryPair=paired(result[a, "confirm"], result[b, "confirm"]),
        sizeControl=paired(result[c, "confirm"], result[d, "confirm"]),
        persistence={name: paired(result[name, "single"], result[name, "confirm"])
                     for name in group["methods"]})


def summary(config, clips):
    return {task: primary(config, task, [r for r in clips if r["task"] == task])
            for task in ARCHIVE_ORDER}
