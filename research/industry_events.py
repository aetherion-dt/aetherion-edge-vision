"""Replay EnAS motor-on timers against later operator motion-error markers."""
import argparse
import csv
import hashlib
import json
from collections import Counter
from datetime import datetime, timedelta
from math import ceil
from pathlib import Path
from statistics import median
from typing import NamedTuple

SPLIT = datetime(2021, 1, 1)
GAP = 60
WINDOW = 30
QUIET = 10
CHANNELS = range(6)


class Row(NamedTuple):
    time: datetime
    signals: tuple
    me: int
    he: int
    ue: int


def segments(path, audit):
    block = []
    with path.open(encoding="utf-8-sig", newline="") as stream:
        reader = csv.DictReader(stream)
        names = [name + str(i) for i in range(1, 7) for name in ("C", "LS")]
        for record in reader:
            t = datetime.fromisoformat(record["Timestamp"])
            bits = tuple(int(record[key]) for key in names + ["ME", "HE", "UE"])
            if not set(bits) <= {0, 1}:
                raise ValueError("Nonbinary state")
            if block:
                previous = block[-1].time
                seconds = (t - previous).total_seconds()
                audit["reversals"] += seconds < 0
                audit["long_gaps"] += seconds > GAP
                audit["ties"] += seconds == 0
                if seconds < 0 or seconds > GAP or (previous < SPLIT) != (t < SPLIT):
                    yield block
                    block = []
            block.append(Row(t, bits[:12], *bits[12:]))
    if block:
        yield block


def runs(block):
    """Only observed rising edges. Stop accumulating at the last known instant."""
    starts = [None] * 6
    for i in range(1, len(block)):
        for c in CHANNELS:
            before = block[i - 1].signals[2*c]
            after = block[i].signals[2*c]
            if after and not before:
                starts[c] = i
            if starts[c] is not None and (not after or i == len(block) - 1):
                start = starts[c]
                yield c, start, i, (block[i].time - block[start].time).total_seconds(), not after
                starts[c] = None


def fit(blocks):
    samples = [[] for _ in CHANNELS]
    for block in blocks:
        for c, start, end, seconds, closed in runs(block):
            if closed and seconds > 0 and not any(
                    r.me or r.he or r.ue for r in block[start:end+1]):
                samples[c].append(seconds)
    if not all(samples):
        raise ValueError("No complete calibration runs for one or more channels")
    thresholds = [sorted(values)[ceil(len(values)*0.99)-1] for values in samples]
    return thresholds, [len(values) for values in samples]


def alarms(block, thresholds):
    # No marker is consulted. This is a retrospective timer under held state.
    raw = sorted((block[start].time + timedelta(seconds=thresholds[c]), c, start, end)
                 for c, start, end, seconds, _ in runs(block) if seconds > thresholds[c])
    kept = []
    for alarm in raw:
        if not kept or (alarm[0] - kept[-1][0]).total_seconds() >= QUIET:
            kept.append(alarm)
    return kept, len(raw) - len(kept)


def pair(block, reviews):
    """Assign each ME rise the latest unused review in the preceding window."""
    unused = set(range(len(reviews)))
    matched = {}
    for i in range(1, len(block)):
        if block[i].me and not block[i-1].me:
            j = max((j for j in unused
                     if 0 <= (block[i].time - reviews[j][0]).total_seconds() <= WINDOW),
                    default=None)
            matched[i] = j
            unused.discard(j)
    return matched, sorted(unused)


def excerpt(block, kind, channel, start, end, flag=None, alarm=None):
    start = max(0, start - 1)
    if flag is not None:
        clear = next((i for i in range(flag+1, len(block)) if not block[i].me), None)
        if clear is None:
            return None
        end = max(end, clear)
    part = block[start:end+1]
    if len(part) > 120 or any(r.he or r.ue for r in part):
        return None
    if any(r.me for r in part) != (flag is not None) or part[0].me or part[-1].me:
        return None
    if sum(r.me and not prev.me for prev, r in zip(part, part[1:])) != int(flag is not None):
        return None
    origin = part[0].time
    def offset(t):
        return (t - origin).total_seconds()
    return dict(kind=kind, date=origin.isoformat(sep=" "), channel=channel+1,
                events=[[offset(r.time), *r.signals, r.me] for r in part],
                flag=offset(block[flag].time) if flag is not None else None,
                alarm=offset(alarm) if alarm is not None else None)


def evaluate(blocks, thresholds):
    stats = Counter(dict.fromkeys(("hit", "miss", "false", "suppressed", "ME_start",
                                   "HE", "UE", "false_near_other", "short_followup"), 0))
    examples = {}
    leads = []
    for block in blocks:
        stats["ME_start"] += block[0].me
        other = []
        for i, r in enumerate(block):
            for key, value in (("HE", r.he), ("UE", r.ue)):
                if value and (not i or not getattr(block[i-1], key.lower())):
                    stats[key] += 1
                    other.append(r.time)
        reviews, suppressed = alarms(block, thresholds)
        stats["suppressed"] += suppressed
        matched, unused = pair(block, reviews)
        for flag, j in matched.items():
            if j is not None:
                when, c, start, end = reviews[j]
                leads.append((block[flag].time-when).total_seconds())
                kind = "hit"
            else:
                kind, when = "miss", None
                start, end = max(0, flag-6), flag
                # Display context only; ME has no channel annotation.
                c = next((c for r in reversed(block[start:flag+1])
                          for c in CHANNELS if r.signals[2*c]), 0)
            stats[kind] += 1
            if not examples.get(kind) or kind == "miss":
                sample = excerpt(block, kind, c, start, end, flag, when)
                if not sample:
                    continue
                first = block[max(0, start-1)].time
                last = first + timedelta(seconds=sample["events"][-1][0])
                if examples.get(kind) and examples[kind]["flag"] <= sample["flag"]:
                    continue
                if not any(first <= t <= last for t, *_ in reviews if t != when):
                    examples[kind] = sample
        for j in unused:
            when, c, start, end = reviews[j]
            stats["false"] += 1
            stats["false_near_other"] += any(0 <= (t-when).total_seconds() <= WINDOW for t in other)
            stats["short_followup"] += (block[-1].time-when).total_seconds() < WINDOW
            if not examples.get("false") and (block[-1].time-when).total_seconds() >= WINDOW:
                last = next(i for i, r in enumerate(block) if r.time >= when + timedelta(seconds=WINDOW))
                last = max(last, end)
                if not any(block[start-1].time <= t <= block[last].time for t, *_ in reviews if t != when):
                    examples["false"] = excerpt(block, "false", c, start, last, alarm=when)
        if not examples.get("control"):
            for c, start, end, duration, closed in runs(block):
                if (block[end].time - block[start-1].time).total_seconds() > 12:
                    continue
                if closed and 0 < duration <= thresholds[c] and not any(
                        block[start-1].time <= t <= block[end].time for t, *_ in reviews):
                    examples["control"] = excerpt(block, "control", c, start, end)
                    if examples["control"]:
                        break
    total = stats["hit"] + stats["miss"]
    count = stats["hit"] + stats["false"]
    return [examples[k] for k in ("hit", "miss", "false", "control") if examples.get(k)], dict(
        stats, flags=total, alarms=count,
        precision=round(stats["hit"]/count, 6) if count else None,
        recall=round(stats["hit"]/total, 6) if total else None,
        median_lead_s=round(median(leads), 6) if leads else None)


def build(path):
    audit = Counter()
    blocks = list(segments(path, audit))
    train = [b for b in blocks if b[0].time < SPLIT]
    test = [b for b in blocks if b[0].time >= SPLIT]
    limits, counts = fit(train)
    cases, metrics = evaluate(test, limits)
    metrics.update(train_rows=sum(map(len, train)), test_rows=sum(map(len, test)),
                   train_segments=len(train), test_segments=len(test), audit=dict(audit),
                   thresholds_s=limits, calibration_runs=counts, gap_s=GAP,
                   match_s=WINDOW, cooldown_s=QUIET, split=SPLIT.date().isoformat())
    return dict(source=dict(title="Operational data from industrial automation demonstrator EnAS",
                            credit="Gadidjah Ögmundsdóttir et al.", url="https://zenodo.org/records/4742256",
                            license="CC BY 4.0", license_url="https://creativecommons.org/licenses/by/4.0/",
                            sha256=hashlib.sha256(path.read_bytes()).hexdigest(),
                            changes="Selected signal excerpts, relative times and derived statistics."),
                metrics=metrics, cases=cases, notes=[
        "Event snapshots in file order. Reset on clock reversal, gaps over 60 s or split. Ties retain file order. Silence is not proof of lost data.",
        "Fit per-channel nearest-rank p99 on completed positive motor-on intervals without ME, HE or UE before 2021. LS signals are context only.",
        "Replay held motor states from observed rises. One simulated timer at threshold if exceeded within a segment. Suppress all channels for 10 s after each retained alarm.",
        "Match each within-segment ME rise to the latest unused alarm 0-30 s earlier, once. ME_start counts left-censored markers excluded from recall.",
        "Precision = hit/alarms; recall = hit/flags. False includes unmatched alarms with short follow-up and HE/UE. HE and UE count episodes including segment starts. No true-negative denominator.",
        "Lead is relative to manual annotation, not fault onset. Long silent intervals, missing labels and repeated markers can distort scores. No diagnosis or stop command.",
        "Examples are selected short excerpts. Channel is display context, not fault attribution. Events: seconds, alternating C1/LS1 through C6/LS6, ME. Timers may fall between records."
    ])


if __name__ == "__main__":
    parser = argparse.ArgumentParser()
    parser.add_argument("csv", type=Path)
    parser.add_argument("output", type=Path)
    args = parser.parse_args()
    payload = json.dumps(build(args.csv), ensure_ascii=False, separators=(",", ":")) + "\n"
    if len(payload.encode()) > 150000:
        raise ValueError("Excerpt budget exceeded")
    args.output.write_text(payload, encoding="utf-8")
