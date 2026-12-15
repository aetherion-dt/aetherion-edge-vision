"""Deterministic geometry and per-frame counts for the overhead parking pilot."""
import math
from statistics import median

if __package__:
    from .aerial_inputs import PLAN, check
else:
    from aerial_inputs import PLAN, check

CUTS = PLAN["thresholds"]
CATEGORIES = PLAN["targets"]
VIEWS = [r["id"] for r in PLAN["layouts"]]
MODELS = [m["id"] for m in PLAN["models"]]
FIELDS = ["tp", "fp", "fn", "centerTP", "gained", "lost"]


def crops(view):
    """Pixel bounds, followed by the horizontal band that owns each prediction."""
    if view == "full":
        return [(0, 0, 1920, 1080, 0, 1920)]
    if view == "halves":
        return [(0, 0, 960, 1080, 0, 960), (960, 0, 1920, 1080, 960, 1920)]
    if view == "squares":
        return [(0, 0, 1080, 1080, 0, 960), (840, 0, 1920, 1080, 960, 1920)]
    if view == "grid":
        return [(x, y, x+640, y+360, x, x+640)
                for y in (0, 360, 720) for x in (0, 640, 1280)]
    raise ValueError("Unknown crop layout")


def restore(crop, coords):
    """Map a normalized prediction to pixels, clipping at the local crop."""
    l, t, r, b, start, end = crop
    check(len(coords) == 4 and all(math.isfinite(x) for x in coords), "Invalid prediction")
    x1, y1, x2, y2 = [a + min(1., max(0., n))*w for n, a, w in
                       zip(coords, [l, t, l, t], [r-l, b-t, r-l, b-t])]
    if x1 < x2 and y1 < y2 and start <= (x1+x2)/2 < end:
        return x1, y1, x2, y2
    return None


def iou(a, b):
    width = max(0., min(a[2], b[2]) - max(a[0], b[0]))
    height = max(0., min(a[3], b[3]) - max(a[1], b[1]))
    common = width*height
    return common / ((a[2]-a[0])*(a[3]-a[1]) + (b[2]-b[0])*(b[3]-b[1]) - common)


def assign(refs, candidates):
    """Higher confidence wins. Break ties in crop/output order, then XML order."""
    unmatched = dict(enumerate(refs))
    matched = []
    for score, pred in sorted(candidates, key=lambda row: -row[0]):
        check(math.isfinite(score) and 0 <= score <= 1, "Invalid confidence")
        if score < min(CUTS):
            break
        ov, idx = max(((iou(pred, rect), index) for index, rect in unmatched.items()),
                      key=lambda x: x[0], default=(0, None))
        if ov >= PLAN["matchIoU"]:
            del unmatched[idx]
        else:
            idx = None
        matched.append((score, idx))
    # A lower cutoff never changes matches that were made at a higher cutoff.
    return [({i for score, i in matched if score >= cut and i is not None},
             sum(1 for score, i in matched if score >= cut and i is None)) for cut in CUTS]


def count(refs, predictions):
    """Only set counts leave this function. A reference index lives for one still."""
    check(set(predictions) == set(VIEWS), "Incomplete layout comparison")
    result = {view: [] for view in VIEWS}
    for k, boxes in enumerate(refs):
        center = {i for i, (l, _, r, _) in enumerate(boxes) if l < 960 < r}
        by_view = {view: assign(boxes, predictions[view][k]) for view in VIEWS}
        for view, thresholds in by_view.items():
            rows = []
            for (hits, fp), (base, _) in zip(thresholds, by_view["full"]):
                rows.append([len(hits), fp, len(boxes)-len(hits), len(center & hits),
                             len(hits-base), len(base-hits)])
            result[view].append(rows)
    return result


def ratio(n, d):
    return None if not d else round(n/d, 8)


def pool(frames, baselines, reference, center):
    """Use the sum of counts as the denominator, never mean per-photo recall."""
    check(len(frames) == len(baselines), "Unpaired image counts")
    totals = [sum(column) for column in zip(*frames)]
    tp, fp, fn, seam, gained, lost = totals
    check(tp+fn == reference and seam <= center, "Pooled counts disagree with labels")
    delta = [row[0]-base[0] for row, base in zip(frames, baselines)]
    check(sum(delta) == gained-lost, "Unbalanced matched-box differences")
    return dict(zip(FIELDS, totals), reference=reference, centerReference=center,
                recall=ratio(tp, reference), precision=ratio(tp, tp+fp),
                centerRecall=ratio(seam, center), deltaFP=fp-sum(row[1] for row in baselines),
                frameChanges=delta, frameTP=[row[0] for row in frames],
                frameFP=[row[1] for row in frames], frameReference=[row[0]+row[2] for row in frames],
                frameFPChanges=[a[1]-b[1] for a, b in zip(frames, baselines)],
                winTieLoss=[sum(x > 0 for x in delta),
                                               sum(x == 0 for x in delta),
                                               sum(x < 0 for x in delta)])


def aggregate(raw, manifest):
    """Produce the web table from verified count rows and measured durations."""
    rows = []
    for mi, model in enumerate(MODELS):
        samples = raw["runs"][mi]["samples"]
        for vi, view in enumerate(VIEWS):
            entries = [sample["results"][vi] for sample in samples]
            durations = [median(e["durationUS"]) for e in entries]
            for ki, kind in enumerate(CATEGORIES):
                total = sum(frame["boxes"][ki] for frame in manifest["frames"])
                center = sum(frame["acrossCenter"][ki] for frame in manifest["frames"])
                for ci, cut in enumerate(CUTS):
                    nums = [e["counts"][ki][ci] for e in entries]
                    full = [s["results"][0]["counts"][ki][ci] for s in samples]
                    rows.append(dict(model=model, view=view, category=kind, threshold=cut,
                                     calls=len(crops(view)), medianUS=median(durations),
                                     **pool(nums, full, total, center)))
    return rows
