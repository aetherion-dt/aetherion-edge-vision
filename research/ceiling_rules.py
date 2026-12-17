"""Same detections, four within-frame assignment rules. No identity matching over time."""
from math import hypot, isfinite

if __package__:
    from . import focus_core as crop
    from .ceiling_input import check
else:
    import focus_core as crop
    from ceiling_input import check

RULES = ("band", "box", "upright", "axis")
VARIANTS = ("native", "half", "roll")
REASONS = ("unmatched", "unclear", "short", "usable")


def transform(box, view):
    x, y, r, b = box
    if view == "half":
        return x/2, y/2, r/2, b/2
    if view == "roll":
        return 640-b, x, 640-y, r
    check(view == "native", "Unexpected test condition")
    return box


def midpoint(a, b):
    return (a[0]+b[0])/2, (a[1]+b[1])/2


def anchor(slot, joints, side):
    """Use 2-D torso information only. A returned circle restricts a slot, never creates one."""
    if joints is None:
        return "unmatched", None
    check(len(joints) == 4 and all(len(p) == 3 and all(isfinite(x) for x in p)
                                 and 0 <= p[2] <= 1 for p in joints), "Invalid torso observation")
    if any(p < .5 or not (0 <= x < side and 0 <= y < side) for x, y, p in joints):
        return "unclear", None
    a, b, c, d = joints
    sx, sy = midpoint(a, b)
    hx, hy = midpoint(c, d)
    length = hypot(sx-hx, sy-hy)
    if length < max(8., .10*(slot[3]-slot[1])):
        return "short", None
    radius = max(8., .80*hypot(a[0]-b[0], a[1]-b[1]), .50*length)
    return "usable", {"axis": (sx+.35*(sx-hx), sy+.35*(sy-hy), radius),
                      "upright": (sx, sy-.35*length, radius)}


def regions(slots, poses, side):
    """Tie order is detector order for equal scores and earlier poses for equal overlap."""
    assigned = crop.match([v[1] for v in poses], slots)
    areas = []
    for index, (_, rect) in enumerate(slots):
        joints = None if index not in assigned else poses[assigned[index]][2]
        areas.append(anchor(rect, joints, side))
    return areas


def locate(slots, areas, rule, rect):
    check(rule in RULES and len(areas) == len(slots), "Unexpected assignment request")
    x, y = (rect[0]+rect[2])/2, (rect[1]+rect[3])/2
    indices = []
    for i, (_, (l, t, r, b)) in enumerate(slots):
        if not (l <= x < r and t <= y < b):
            continue
        area = areas[i][1]
        if rule == "box":
            ok = True
        elif rule == "band" or area is None:
            ok = y < t+.4*(b-t)
        else:
            cx, cy, radius = area[rule]
            ok = (x-cx)**2+(y-cy)**2 <= radius**2
        if ok:
            indices.append(i)
    return indices


def assign(slots, areas, rule, observations):
    table = [[None, None] for _ in slots]
    reasons = dict(ambiguous=0, outside=0, owner=0, accepted=0)
    for owner, category, confidence, rect in observations:
        check(category in (0, 1) and 0 <= confidence <= 1 and crop.positive(rect)
              and (owner is None or 0 <= owner < len(slots)), "Invalid evidence")
        fits = locate(slots, areas, rule, rect)
        if len(fits) > 1:
            reasons["ambiguous"] += 1
        elif not fits:
            reasons["outside"] += 1
        elif owner is not None and owner != fits[0]:
            reasons["owner"] += 1
        else:
            reasons["accepted"] += 1
            slot = table[fits[0]]
            if not slot[category] or confidence > slot[category][0]:
                slot[category] = (confidence, rect)
    check(sum(reasons.values()) == len(observations), "Lost evidence")
    if rule == "band":
        baseline, amb, outside = crop.associate(slots, observations)
        check(table == baseline and reasons["ambiguous"] == amb and
              reasons["owner"]+reasons["outside"] == outside, "Baseline differs")
    return table, reasons


def matching(rows, labels):
    """Each unambiguous prediction and each label may match at most once."""
    outcome = []
    for k, refs in enumerate(labels):
        counts, hits = crop.labels(k, rows, refs)
        check(len(hits) == counts["matched"], "Match accounting failed")
        outcome.append(dict(hit=sorted(hits), extra=counts["extra"]))
    return outcome


def diagnostics(slots, areas, truth):
    """Use labels *only after inference*. Is the label center accepted by a region?"""
    output = {}
    for rule in RULES:
        output[rule] = [[min(2, len(locate(slots, areas, rule, box))) for box in group]
                        for group in truth]
    return output


def count_states(rows):
    counts = [0]*4
    for row in rows:
        counts[crop.state(row)] += 1
    return counts


def compare(arms, labels):
    """Pair the same reference index across two conditions, separately by class."""
    check(len(arms) == 2 and len(labels) == 2, "Expected one pair with two classes")
    paired = []
    for k, total in enumerate(labels):
        a, b = (set(v["evidence"][k]["hit"]) for v in arms)
        check(a | b <= set(range(total)), "Wrong label index")
        paired.append([len(a & b), len(b-a), len(a-b), total-len(a | b)])
    return paired
