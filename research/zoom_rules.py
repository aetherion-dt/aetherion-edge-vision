"""Counterfactual one-crop policies. No detector or third-party modules required."""
from __future__ import annotations

if __package__:
    from . import warehouse_measure as geom, warehouse_score as scores, zoom_measure as det
else:
    import warehouse_measure as geom
    import warehouse_score as scores
    import zoom_measure as det

POLICIES = ("baseline", "center", "uniform", "motion", "residual", "swapped", "hindsight", "all")
FILTERS = {"native": (50, None), "iou30": (30, None), "iou70": (70, None),
           "score35": (50, 350000), "score50": (50, 500000)}
N = len(det.WINDOWS)
FULL, ALL = -1, N


def touches(box, tile):
    x, y = det.WINDOWS[tile]
    r, b = x + det.SIDE, y + det.SIDE
    return ((x > 0 and box[0] <= 1000*(x+2)) or
            (y > 0 and box[1] <= 1000*(y+2)) or
            (r < det.WIDTH and box[2] >= 1000*(r-2)) or
            (b < det.HEIGHT and box[3] >= 1000*(b-2)))


def duplicate(a, b):
    overlap = geom.intersection(a, b)
    return 3*overlap > geom.area(a)+geom.area(b)


def merge(slots, choice, threshold):
    """Return (box, slot, original index). Full proposals always have priority."""
    retained = [(box, 0, k) for k, box in enumerate(slots[0]) if box[4] >= threshold]
    if choice == FULL:
        return retained
    pool = []
    for tile in (range(N) if choice == ALL else [choice]):
        for k, box in enumerate(slots[tile+1]):
            if box[4] >= threshold and not touches(box, tile):
                pool.append((box, tile+1, k))
    pool.sort(key=lambda row: -row[0][4])
    for item in pool:
        if not any(duplicate(p[0], item[0]) for p in retained):
            retained.append(item)
    return retained


def masks(boxes):
    """Bit i denotes reference i only within this one pair."""
    out = [0]*4
    for j, box in enumerate(boxes):
        band = det.z.src.band(box)
        out[band] |= 1 << j
        if (band == 0 and box[3]-box[1] >= 12 and box[2]-box[0] >= 3 and
                not det.z.src.edge(box)):
            out[3] |= 1 << j
    return out


def hits(ref, slots, cut, iou):
    """Precompute a matched-reference bitset and prediction count per choice."""
    result = {}
    for pick in range(FULL, ALL+1):
        kept = merge(slots, pick, cut)
        matched = scores.assign(ref, [item[0] for item in kept], iou)
        result[pick] = sum(1 << k for k in matched), len(kept)
    return result


def upper_key(pick, a, b, bands):
    (left, n), (right, m) = a[pick], b[pick]
    both = left & right
    extra = n + m - left.bit_count() - right.bit_count()
    return (-(both & bands[0]).bit_count(), -(both & bands[1]).bit_count(),
            -both.bit_count(), extra, pick)


def strategies(options, method, a, b, bands):
    raw = tuple(v[2] for v in options)
    active = tuple(v[3][method][1] for v in options)
    best = min(range(N), key=lambda j: upper_key(j, a, b, bands))
    return ((FULL, FULL), (7, 7), None, raw, active, active[::-1], (best, best), (ALL, ALL))


FIELDS = ("both", "Aonly", "Bonly", "neither", "residualGain", "residualLoss")
GROUPS = ("1–47", "48–95", "96+", "1–47 interior, h>=12 w>=3")
TAIL = ("predA", "predB", "extraA", "extraB", "onEmptyA", "onEmptyB")
LENGTH = len(FIELDS)*len(GROUPS) + len(TAIL)


def outcome(bands, selected, a, b):
    """Returns an unweighted integer vector. The fourth group overlaps the first."""
    left, n = a
    right, m = b
    both = left & right
    states = (both, left & ~right, right & ~left, ~(left | right),
              selected & ~both, both & ~selected)
    result = [(mask & s).bit_count() for mask in bands for s in states]
    empty = not any(bands)
    return result + [n, m, n-left.bit_count(), m-right.bit_count(), n*empty, m*empty]


def single(row, method, config="native"):
    """All policies on one pair. All counts are multiplied by N, including uniform."""
    iou, threshold = FILTERS[config]
    cut = threshold or det.CUTS[method]
    _, _, _, ref, inputs = row
    bands = masks(ref)
    a, b = [hits(ref, v[3][method][2], cut, iou) for v in inputs]
    for candidate in (a, b):
        det.check(all((candidate[FULL][0] & ~hit) == 0 for hit, _ in candidate.values()),
                  "A full-image match disappeared")
    choices = strategies(inputs, method, a, b, bands)
    x, y = choices[POLICIES.index("residual")]
    selected = a[x][0] & b[y][0]
    result = []
    for pair in choices:
        if pair is None:
            # Common uniformly distributed position for both renders.
            result.append(list(map(sum, zip(*(outcome(bands, selected, a[j], b[j])
                                              for j in range(N))))))
        else:
            p, q = pair
            result.append([v*N for v in outcome(bands, selected, a[p], b[q])])
    return result


def empty():
    return [[0]*LENGTH for _ in POLICIES]


def add(results, counts):
    for dest, src in zip(results, counts, strict=True):
        for j, value in enumerate(src):
            dest[j] += value


def rate_diff(totals):
    """Paired hit change per 100 low boxes, unmatched change per 100 images handled separately."""
    u = totals[POLICIES.index("uniform")]
    q = totals[POLICIES.index("residual")]
    det.check(u[4]-u[5] == q[0]-u[0], "Unbalanced changes")
    hits = q[0]-u[0]
    extra = q[-4]+q[-3]-u[-4]-u[-3]
    return [hits, sum(q[:4]), extra]


def summary(rows, method, config="native"):
    scenes = [empty() for _ in det.z.SETS]
    for row in rows:
        add(scenes[row[0]], single(row, method, config))
    overall = empty()
    for counts in scenes:
        add(overall, counts)
    omit = []
    for i in range(len(scenes)):
        remaining = empty()
        for j, counts in enumerate(scenes):
            if i != j:
                add(remaining, counts)
        omit.append(rate_diff(remaining))
    return dict(overall=overall, scenes=scenes, omit=omit)


def choices(rows, method):
    raw, residual, deviates = [0]*N, [0]*N, 0
    same, tied, zero = [0, 0], [0, 0], [0, 0]
    for *_, views in rows:
        a, b = views
        same[0] += int(a[2] == b[2])
        same[1] += int(a[3][method][1] == b[3][method][1])
        for _, sums, pick, methods in views:
            scores_left, q, _ = methods[method]
            raw[pick] += 1
            residual[q] += 1
            deviates += int(pick != q)
            for j, values in enumerate((sums, scores_left)):
                tied[j] += int(values.count(max(values)) > 1)
                zero[j] += int(max(values) == 0)
    return dict(motion=raw, residual=residual, changed=deviates,
                samePositionAB=same, tiedMax=tied, noActivity=zero)
