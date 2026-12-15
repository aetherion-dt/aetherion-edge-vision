"""Count predicted intervals, event matches, signed delays and abstentions.

All times are integer milliseconds on the nominal sampling grid. One fall
reference at most per recording. No aggregation ever joins separate clips.
"""
from collections import Counter
import math

if __package__:
    from .alert_labels import PLAN, REQUIRE
else:
    from alert_labels import PLAN, REQUIRE


REASONS = ("missing", "warmup", "margin")
STATES = ("fall", "daily", *REASONS)


def merge(ticks, labels, step, end):
    spans = []
    for t, status in zip(ticks, labels, strict=True):
        if status == "fall":
            stop = min(t+step, end)
            if spans and t-spans[-1][1] <= PLAN["mergeMS"]:
                spans[-1] = (spans[-1][0], stop)
            else:
                spans.append((t, stop))
    return spans


def best_match(ref, spans, threshold):
    """Maximize intersection over union using exact integer comparisons."""
    if ref is None:
        return None
    start, stop = ref
    winner, best_i, best_u = None, 0, 1
    for a, b in spans:
        intersection = max(0, min(stop, b) - max(start, a))
        union = b - a + stop - start - intersection
        if (10*intersection >= round(threshold*10)*union and
                intersection*best_u > best_i*union):
            winner, best_i, best_u = a, intersection, union
    return winner


def one(ref, end, ticks, labels, step, threshold):
    REQUIRE(end > 0 and step in (200, 400) and threshold in PLAN["thresholds"] and
            ticks and ticks[0] in range(0, step, 200) and
            ticks == list(range(ticks[0], end, step)) and len(labels) == len(ticks) and
            set(labels).issubset(STATES), "Irregular event grid")
    REQUIRE(ref is None or 0 <= ref[0] < ref[1] <= end, "Invalid reference")
    spans = merge(ticks, labels, step, end)
    hit = best_match(ref, spans, threshold)
    counts = Counter(labels)
    counts.update(clips=1, sampled=len(ticks), predictions=len(spans),
                  tp=int(hit is not None), fp=len(spans)-int(hit is not None),
                  fn=int(ref is not None and hit is None))
    if ref is None:
        counts.update(negatives=1, dailyAlarms=len(spans), dailyWithAlarm=int(bool(spans)))
    else:
        inside = [l for t, l in zip(ticks, labels, strict=True) if ref[0] <= t < ref[1]]
        counts.update(events=1, noDecision=int(all(l in REASONS for l in inside)),
                      unsampled=int(not inside), noAlarm=int(not spans),
                      lowOverlap=int(bool(spans) and hit is None))
    return counts, None if hit is None else hit - ref[0]


def rate(n, d):
    return None if not d else round(n/d, 6)


def percentile(values, q):
    if not values:
        return None
    x = sorted(values)
    r = q*(len(x)-1)
    value = x[math.floor(r)] + (r % 1)*(x[math.ceil(r)]-x[math.floor(r)])
    return round(value, 3)


def aggregate(rows):
    total, delays = Counter(), []
    for counts, delay in rows:
        total.update(counts)
        if delay is not None:
            delays.append(delay)
    tp, fp, fn = (total[k] for k in ("tp", "fp", "fn"))
    REQUIRE(total["clips"] == total["events"] + total["negatives"] and
            total["sampled"] == sum(total[k] for k in STATES) and
            total["events"] == tp + fn and tp == len(delays) and
            total["predictions"] == tp + fp and fn == total["noAlarm"] + total["lowOverlap"]
            and total["dailyAlarms"] <= fp, "Event accounting does not balance")
    keys = ("clips", "events", "negatives", "tp", "fp", "fn", "predictions", "noAlarm",
            "lowOverlap", "dailyAlarms", "dailyWithAlarm", "sampled", "noDecision", "unsampled")
    out = {k: total[k] for k in keys}
    held = sum(total[k] for k in REASONS)
    out.update(precision=rate(tp, tp+fp), recall=rate(tp, tp+fn),
               held=held, holds={k: total[k] for k in REASONS},
               holdRate=rate(held, total["sampled"]),
               noDecisionRate=rate(total["noDecision"], total["events"]))
    nonnegative = [t for t in delays if t >= 0]
    out["delayMS"] = dict(early=tp-len(nonnegative), median=percentile(delays, .5),
                          p25=percentile(delays, .25), p75=percentile(delays, .75),
                          p90=percentile(delays, .9), nonnegativeMedian=percentile(nonnegative, .5))
    return out
