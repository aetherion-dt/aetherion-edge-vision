"""Geometry, assignment and label matching for the person crop pilot.

All coordinates are continuous xyxy in the decoded source. Boxes use a
half-open interval. None always means abstention; a miss is not bare-head
evidence. No frame IDs survive a call.
"""
from math import ceil, floor, isfinite

if __package__:
    from .aerial_metrics import iou
    from .site_trial import partition
else:
    from aerial_metrics import iou
    from site_trial import partition

VIEWS = ("full", "squares", "wide", "focus")
CUT = .35
LIMIT = 4
CLASSES = ("helmet", "noHelmet")
STATES = (*CLASSES, "conflict", "absent")


def positive(rect):
    return (len(rect) == 4 and all(isfinite(v) for v in rect)
            and rect[0] < rect[2] and rect[1] < rect[3])


def retain(detections):
    ranked = sorted((row for row in detections if CUT <= row[0] <= 1 and positive(row[1])),
                    key=lambda row: -row[0])
    return ranked[:LIMIT], len(ranked[LIMIT:])


def window(rect, width, height, wide=False):
    """Shift a square into the image instead of adding edge pixels."""
    if not positive(rect) or min(width, height) < 1:
        raise ValueError("Invalid frame or person box")
    l, t, r, b = rect
    side = min(width, height, max(96, ceil((b-t)*1.25), ceil((r-l)*1.5)))
    if wide:
        side = min(width, height, 2*side)
    x = min(width-side, max(0, floor((l+r-side)/2+.5)))
    y = min(height-side, max(0, floor(t+.34*(b-t)-side/2+.5)))
    return (x, y, x+side, y+side, x, x+side)


def tiles(slots, width, height, view):
    if view in VIEWS[:2]:
        return [(None, region) for region in partition(view, width, height)]
    if view not in VIEWS:
        raise ValueError("Invalid crop mode")
    return [(i, window(box, width, height, view == "wide"))
            for i, (_, box) in enumerate(slots)]


def locate(slots, box):
    """Do not reuse a head in a crowd or silently resolve ambiguous centers."""
    x, y = (box[0]+box[2])/2, (box[1]+box[3])/2
    return [i for i, (_, (l, t, r, b)) in enumerate(slots)
            if l <= x < r and t <= y < t+.4*(b-t)]


def associate(slots, observations):
    """Each record is (optional owner, class 0 or 1, score, box).

    RF-DETR scores describe head localization. Its helmet classification
    is a separate binary decision, not a YOLO class confidence.
    """
    evidence = [[None, None] for _ in slots]
    ambiguous = outside = 0
    for owner, cls, score, box in observations:
        if cls not in (0, 1) or not 0 <= score <= 1 or not positive(box):
            raise ValueError("Invalid equipment signal")
        matches = locate(slots, box)
        if len(matches) > 1:
            ambiguous += 1
            continue
        if not matches or (owner is not None and matches[0] != owner):
            outside += 1
            continue
        row = evidence[matches[0]]
        if row[cls] is None or score > row[cls][0]:
            row[cls] = (score, box)
    return evidence, ambiguous, outside


def state(row):
    helmet, bare = row
    if helmet and bare:
        return 2
    if helmet:
        return 0
    return 1 if bare else 3


def match(refs, boxes):
    """Greedy one-to-one assignment. Scores break prediction order ties
    stably, and reference order breaks equal IoUs. Return slot to label."""
    unused = set(range(len(refs)))
    found = {}
    for i, (_, rect) in sorted(enumerate(boxes), key=lambda row: -row[1][0]):
        best = max(((iou(rect, refs[j]), -j) for j in unused), default=(0, None))
        if best[0] >= .50:
            j = -best[1]
            unused.remove(j)
            found[i] = j
    return found


def labels(cls, rows, truth):
    """Do not count conflicts as predictions for either class."""
    boxes = [r[cls] for r in rows if state(r) == cls]
    hits = set(match(truth, boxes).values())
    return dict(targets=len(truth), matched=len(hits), extra=len(boxes)-len(hits),
                missed=len(truth)-len(hits)), hits


def compare_slots(slots, rows, refs):
    """Measure evidence on matched people. There is no helmet truth here."""
    matches = match([b for _, b in refs], slots)
    result = {}
    for name in ("all", "small"):
        wanted = {i for i, (small, _) in enumerate(refs) if name == "all" or small}
        counts = [0, 0, 0, 0]
        for i, j in matches.items():
            if j in wanted:
                counts[state(rows[i])] += 1
        result[name] = dict(targets=len(wanted), matched=sum(counts),
                            **dict(zip(STATES, counts, strict=True)))
    return result

