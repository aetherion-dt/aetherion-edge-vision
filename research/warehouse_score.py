"""Score paired synthetic references, including directional changes and unmatched predictions.

Rescore the published records without ONNX, the source videos or third-party modules.
"""
from __future__ import annotations

from argparse import ArgumentParser
from hashlib import sha256
import json
from pathlib import Path
import re

if __package__:
    from . import warehouse_source as src, warehouse_measure as measure
else:
    import warehouse_source as src
    import warehouse_measure as measure

check = src.check
KEYS = ("both", "baseOnly", "transferOnly", "neither", "basePredictions", "transferPredictions")
CONFIGS = {
    "native": {}, "iou30": {"iou": 30}, "iou70": {"iou": 70},
    **{f"score{n}": {"score": n*10000} for n in (15, 25, 35, 51, 65)},
    "gray": {"setting": 1}, "swap": {"setting": 2},
    "exclusive": {"exclusive": True},
}


def validate_views(views):
    check(isinstance(views, list) and len(views) == 2, "Expected a view pair")
    for v in views:
        check(len(v) == 12, "Incomplete model grid")
        for detections in v:
            last = 1_000_000
            for row in detections:
                x, y, r, b, score = row
                check(all(type(k) is int for k in row) and 0 <= x < r <= 1_920_000
                      and 0 <= y < b <= 1_080_000 and 150000 <= score <= last,
                      "Unsorted or invalid detection")
                last = score


def validate(data):
    check(data["plan"] == src.PLAN_HASH, "Different protocol")
    expected = [(c, f) for c in src.CAMERAS for f in src.FRAMES]
    check([tuple(r[:2]) for r in data["rows"]] == expected, "Different sample order")
    counts = [0, 0, 0]
    empty, boundary, one, many = 0, 0, 0, 0
    for _, _, boxes, hashes, views in data["rows"]:
        check(len(hashes) == 2 and all(re.fullmatch("[0-9a-f]{64}", h) for h in hashes),
              "Image hash missing")
        check(boxes == sorted(boxes), "Unsorted references")
        for box in boxes:
            x, y, r, b = box
            check(all(type(k) is int for k in box) and 0 <= x < r <= src.WIDTH
                  and 0 <= y < b <= src.HEIGHT, "Unexpected reference box")
            counts[src.band(box)] += 1
            boundary += src.edge(box)
            one += (min(r-x, b-y) == 1)
        empty += not boxes
        many = max(many, len(boxes))
        validate_views(views)
    check((counts, empty, boundary, one, many) == ([2757, 2519, 2478], 47, 345, 193, 32),
          "Unexpected reference population")


def assign(targets, candidates, iou=50):
    """Greedy, one-to-one. Exact integer comparisons, stable reference order on ties."""
    available = {i: ([v*1000 for v in box], measure.area(box)*1000000)
                 for i, box in enumerate(targets)}
    hits = {}
    for j, candidate in enumerate(candidates):
        size = measure.area(candidate)
        best, num, den = None, 0, 1
        for i, (box, area) in available.items():
            overlap = measure.intersection(box, candidate)
            if overlap == 0:
                continue
            union = size + area - overlap
            if overlap*100 >= iou*union and overlap*den > num*union:
                best, num, den = i, overlap, union
        if best is not None:
            hits[best] = j
            del available[best]
            if not available:
                break
    return hits


def score_one(rows, model, *, iou=50, score=None, setting=0, exclusive=False):
    threshold = score if score is not None else round(measure.MODELS[model]["score"]*1e6)
    by_camera = {camera: [0]*6 for camera in src.CAMERAS}
    bands = [[0]*4 for _ in range(3)]
    inside, empty = [0]*4, [0]*2
    subsets = {c: [[0]*4 for _ in range(4)] for c in src.CAMERAS}
    # Exploratory, added after noticing C16 frame 225. Both positive match
    # totals and total predictions must tie. Compare sets of reference indices.
    equal = {camera: [0, 0] for camera in src.CAMERAS}
    for camera, _, boxes, _, views in rows:
        targets = boxes if not exclusive else [[x, y, r-1, b-1] for x, y, r, b in boxes
                                               if x+1 < r and y+1 < b]
        selected = [[d for d in view[setting*4+model] if d[4] >= threshold] for view in views]
        a, b = [assign(targets, det, iou) for det in selected]
        if len(selected[0]) == len(selected[1]) and len(a) == len(b) and a:
            equal[camera][0] += 1
            equal[camera][1] += a.keys() != b.keys()
        totals = by_camera[camera]
        for i, box in enumerate(targets):
            state = (i not in a)*2 + (i not in b)
            totals[state] += 1
            bands[src.band(box)][state] += 1
            subsets[camera][src.band(box)][state] += 1
            x, y, r, bottom = box
            if x and y and r < src.WIDTH-exclusive and bottom < src.HEIGHT-exclusive:
                inside[state] += 1
                subsets[camera][3][state] += 1
        for v in (0, 1):
            totals[4+v] += len(selected[v])
            if not targets:
                empty[v] += len(selected[v])
    full = list(map(sum, zip(*by_camera.values())))
    n = sum(full[:4])
    check(n > 0 and full[0]+full[1] <= full[4] and full[0]+full[2] <= full[5],
          "Non-conserving match counts")
    leave_out = []
    for c in by_camera.values():
        count = n - sum(c[:4])
        if count:
            leave_out.append(100 * ((full[2]-c[2]) - (full[1]-c[1]))/count)
    return dict(all=full, bands=bands, cameras=list(by_camera.values()), interior=inside,
                subsets=list(subsets.values()), emptyPredictions=empty,
                equal=dict(positive=sum(e[0] for e in equal.values()),
                           changed=sum(e[1] for e in equal.values()), byCamera=list(equal.values())),
                omitCameraPP=[round(op(leave_out), 4) for op in (min, max)])


def score(data):
    validate(data)
    rows = data["rows"]
    out = {}
    for name, options in CONFIGS.items():
        out[name] = [score_one(rows, m, **options) for m in range(4)]
    return out


def recordings(root, a, b):
    src.verify(root)
    refs = src.references(root)
    check(a != b and not a.samefile(b), "Use two distinct run directories")
    meta = [json.loads((folder / "complete.json").read_bytes()) for folder in (a, b)]
    check(meta[0] == meta[1] and meta[0]["plan"] == src.PLAN_HASH and
          meta[0]["calls"] == 23040, "Incomplete or incompatible repeats")
    rows, timing = [], [[], []]
    for camera in src.CAMERAS:
        views = []
        for v in (0, 1):
            stem = f"{camera:02d}-{v}"
            first, second = [(folder / (stem + ".json")).read_bytes() for folder in (a, b)]
            check(first == second, f"Pixel or proposal drift at {stem}")
            item = json.loads(first)
            check([r[0] for r in item] == list(src.FRAMES), "Time mismatch")
            views.append(item)
            for times, folder in zip(timing, (a, b)):
                ns = json.loads((folder / (stem + ".ns")).read_bytes())
                check(len(ns) == 60 and all(len(r) == 12 and all(type(t) is int and t > 0 for t in r)
                                            for r in ns), "Invalid run timing")
                times.extend(ns)
        for frame, left, right in zip(src.FRAMES, *views, strict=True):
            rows.append([camera, frame, refs[camera, frame],
                         [left[1], right[1]], [left[2], right[2]]])
    return dict(plan=src.PLAN_HASH, runtime=meta[0], source="NVIDIA Physical AI Smart Spaces · "
                "MTMC_Tracking_2026 · CC BY 4.0 · sampled and converted synthetic person boxes",
                columns=["camera", "frame", "visible references xyxy half open",
                         "BGR SHA-256 per render",
                         "render × pass-major model × prediction × [xyxy in millipixels, score ppm]"],
                rows=rows), timing


def speeds(times):
    from statistics import median
    out = []
    for stream in times:
        check(len(stream) == 1920, "Incomplete timing")
        samples = []
        for t in zip(*stream, strict=True):
            # Nearest rank p95 in milliseconds, fixed n per repeat.
            samples.append([round(median(t)/1e6, 3), round(sorted(t)[1823]/1e6, 3)])
        out.append(samples)
    return out


def build(data, timing, media):
    raw = src.compact(data)
    summary = score(data)
    gallery = json.loads((media / "media.json").read_bytes())
    check(gallery["plan"] == src.PLAN_HASH and gallery["synthetic"] is True and
          [item["camera"] for item in gallery["views"]] == [0, 3, 16], "Media mismatch")
    examples = []
    for view in gallery["views"]:
        c = view["camera"]
        check(view["film"] == f"c{c:02d}.mp4" and
              src.digest(media / view["film"]) == view["sha256"] and
              src.digest(media / f"c{c:02d}.jpg") == view["poster"] and
              [item["frame"] for item in view["anchors"]] == [75, 225],
              "Movie mismatch")
        for anchor in view["anchors"]:
            f = anchor["frame"]
            row = next(r for r in data["rows"] if r[:2] == [c, f])
            check(len(anchor["views"]) == 2, "Missing still")
            for v, im in enumerate(anchor["views"]):
                check(im["file"] == f"c{c:02d}-{f}-{v}.webp" and
                      src.digest(media / im["file"]) == im["sha256"] and
                      row[3][v] == im["bgr"], "Study images and displayed stills differ")
            examples.append(row)
    report = dict(schema=1, plan=src.PLAN_HASH, recordsSha256=sha256(raw).hexdigest(),
                  source=src.SOURCE["repository"] + "/tree/" + src.SOURCE["revision"]
                  + "/" + src.SOURCE["prefix"], models=list(measure.MODELS),
                  cameras=list(src.CAMERAS), passes=list(measure.PASSES),
                  statistics=list(KEYS), filters=CONFIGS, cohort=src.PLAN["cohort"],
                  subsets="Within each camera, three visible height bands and frame interior. "
                  "Crossed slices are descriptive. Under exclusive endpoints, edge contact is "
                  "still evaluated against the source integer limits.",
                  exploratory="After seeing the C16 example at 7.50 s, count views with equal total "
                  "predictions AND equal positive match counts, then count changed reference sets.",
                  runtime=data["runtime"], repeats=2, identical=True,
                  milliseconds="p50 and nearest-rank p95 by run, pass-major model order",
                  timing=speeds(timing), summary=summary, media=gallery, examples=examples)
    return raw, src.compact(report)


def replay(folder):
    raw = (folder / "warehouse-records.json").read_bytes()
    report = json.loads((folder / "warehouse-study.json").read_bytes())
    check(sha256(raw).hexdigest() == report["recordsSha256"], "Record digest mismatch")
    data = json.loads(raw)
    check(report["plan"] == data["plan"] == src.PLAN_HASH and
          report["models"] == list(measure.MODELS) and
          report["filters"] == CONFIGS and report["statistics"] == list(KEYS),
          "Protocol metadata mismatch")
    check(score(data) == report["summary"], "Recomputed counts differ")
    examples = [r for r in data["rows"] if r[0] in (0, 3, 16) and r[1] in (75, 225)]
    check(examples == report["examples"], "Changed example selection")
    print(len(data["rows"]), "pairs,", len(CONFIGS)*4, "comparisons reproduced")


if __name__ == "__main__":
    cli = ArgumentParser(description=__doc__)
    cli.add_argument("--check", type=Path, help="Rescore a directory of published JSON files")
    cli.add_argument("--source", type=Path)
    cli.add_argument("--runs", nargs=2, type=Path)
    cli.add_argument("--media", type=Path)
    cli.add_argument("--out", type=Path)
    args = cli.parse_args()
    if args.check:
        replay(args.check)
    elif all((args.source, args.runs, args.media, args.out)):
        payload = recordings(args.source.resolve(), *[p.resolve() for p in args.runs])
        files = build(*payload, args.media.resolve())
        args.out.mkdir(exist_ok=False, parents=True)
        for name, buf in zip(("records", "study"), files):
            (args.out / f"warehouse-{name}.json").write_bytes(buf)
            print(name, len(buf), sha256(buf).hexdigest())
        replay(args.out)
    else:
        cli.error("Use --check or specify source, both runs, media and out")
