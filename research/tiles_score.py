"""Only per-camera counts survive these calculations. No association keys are exported."""
from collections import Counter

if __package__:
    from . import bands_methods as links, tiles_detector as detect, tiles_inputs as data
else:
    import bands_methods as links, tiles_detector as detect, tiles_inputs as data

check = data.check
OUTCOMES = links.data.OUTCOMES
HEIGHTS = ("small", "mid", "high")
PARTS = (*HEIGHTS, "key", "inside", "edge", *["b"+str(i) for i in range(10)])
STRATA = ("all", "multi", "overlap", "short")
BASE = {"tiles": "whole", "nms": "whole", "F2": "nms", "F3": "nms"}


def assign(refs, boxes, minimum):
    """Greedy matching in candidate order. For sensitivity also allow reuse."""
    available = set(range(len(refs)))
    matched, any_hit = {}, set()
    for j, row in enumerate(boxes):
        scores = [(detect.iou(r.box, row[1:]), -i) for i, r in enumerate(refs)]
        any_hit.update(-inv for quality, inv in scores if quality >= minimum)
        best = max(((v, neg) for v, neg in scores if -neg in available), default=(-1, 0))
        if best[0] >= minimum:
            idx = -best[1]
            matched[idx] = j
            available.remove(idx)
    return matched, any_hit


def groups(refs, dims, second):
    _, first, _, _, last = detect.views(*dims)
    out = {"b"+str(second//30): set(range(len(refs)))}
    for i, r in enumerate(refs):
        x, y, a, b = r.box
        crossing = x < first[2] < a or x < last[0] < a or y < first[3] < b or y < last[1] < b
        names = ["small" if b-y < 64 else "mid" if b-y < 128 else "high",
                 "edge" if crossing else "inside"]
        if r.keyframe:
            names.append("key")
        for name in names:
            out.setdefault(name, set()).add(i)
    return out


def compare(refs, outputs, minimum, cap, parts):
    cut = {method: outputs[method][:cap] for method in data.MERGES}
    bound = {k: assign(refs, v, minimum) for k, v in cut.items()}
    pairs = {k: set(v[0]) for k, v in bound.items()}

    def stats(indices):
        result = {"ref": len(indices)}
        for k, picked in pairs.items():
            result[k] = len(picked & indices)
            result[k+"Any"] = len(bound[k][1] & indices)
            if k in BASE:
                baseline = pairs[BASE[k]]
                result[k+"Gain"] = len((picked-baseline) & indices)
                result[k+"Loss"] = len((baseline-picked) & indices)
        return result

    total = stats(set(range(len(refs))))
    total.update({k+"Out": len(v) for k, v in cut.items()})
    return total, {k: stats(ids) for k, ids in parts.items()}


def coverage(refs, memory, dims):
    settings = data.plan()["coverage"]
    stats = {}
    fields = {k: Counter() for k in PARTS}
    for cap in settings["caps"]:
        for minimum in settings["ious"]:
            cell = Counter()
            for s, annotations in enumerate(refs):
                parts = groups(annotations, dims, s) if (cap, minimum) == (12, .5) else {}
                totals, rows = compare(annotations, memory[s*30], minimum, cap, parts)
                cell.update(totals)
                for k, values in rows.items():
                    fields[k].update(values)
            stats[f"{cap}/{round(minimum*100)}"] = dict(cell)
    template = {k: 0 for k in stats["12/50"] if not k.endswith("Out")}
    return dict(cells=stats, groups={k: {**template, **r} for k, r in fields.items()})


def linked_refs(first, last):
    def by_key(frame):
        return {r.local: i for i, r in enumerate(frame) if r.local is not None}

    def crowded(frame, index):
        a = frame[index].box
        return any(i != index and detect.iou(a, r.box) > 0 for i, r in enumerate(frame))

    left, right = by_key(first), by_key(last)
    for key, i in left.items():
        if key not in right:
            continue
        j = right[key]
        a, b = first[i].box, last[j].box
        flags = (True, min(len(first), len(last)) >= 2, crowded(first, i) or crowded(last, j),
                 max(a[3]-a[1], b[3]-b[1]) < 128)
        yield i, j, [n for n, ok in zip(STRATA, flags) if ok]


def timeline(frames, s, condition):
    check(condition in ("full", "sparse", "clock", "gap"), "Unknown sampling condition")
    result = []
    for tick in range(-6, 7, 6 if condition == "sparse" else 2):
        empty = ((condition == "clock" and tick % 6 != 0) or
                 (condition == "gap" and 0 < tick < 6))
        result.append((tick, [] if empty else frames[30*s+5*tick], None))
    return result


def association(refs, memory, run):
    design = data.plan()["motion"]
    counts = {}
    pairs = {s: list(linked_refs(refs[s], refs[s+1])) for s in range(1, 299)}
    for pool in ("whole", "nms"):
        frames = {t: [r for r in row[pool] if r[0] >= .15] for t, row in memory.items()}
        hits = [assign(r, [b for b in frames[i*30] if b[0] >= .35], .5)[0]
                for i, r in enumerate(refs)]
        for condition in design["conditions"]:
            for method in design["methods"]:
                sample = {k: [0]*len(OUTCOMES) for k in STRATA}
                for s, members in pairs.items():
                    if not members:
                        continue
                    seq = timeline(frames, s, condition)
                    before = data.encode(seq)
                    result = run(method, seq)
                    check(data.encode(seq) == before, "Tracker changed detection inputs")
                    links.validate(result, frames[s*30], frames[(s+1)*30])
                    known = set(hits[s+1].values())
                    for i, j, strata in members:
                        outcome = links.classify(hits[s].get(i), hits[s+1].get(j), result, known)
                        for key in strata:
                            sample[key][outcome] += 1
                counts[f"{pool}/{condition}/{method}"] = sample
    return dict(windows=sum(bool(v) for v in pairs.values()),
                pairs=sum(map(len, pairs.values())), outcomes=list(OUTCOMES), counts=counts)
