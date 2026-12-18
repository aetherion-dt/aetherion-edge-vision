"""Recount all policies on published predictions without ONNX or video access."""
from __future__ import annotations

from argparse import ArgumentParser
from hashlib import sha256
import json
from math import ceil
from pathlib import Path
import re
from statistics import median

if __package__:
    from . import zoom_rules as q, zoom_source as z, zoom_measure as det
else:
    import zoom_rules as q
    import zoom_source as z
    import zoom_measure as det

check = z.check
ROOT = z.HERE.parent
BASE = "zoom-proposals.json"
REPORT = "zoom-results.json"
DEMO = "zoom-examples.json"
GALLERY = "2e3ed9e42b68ede576e088c6f6a896c4a336c652a2399378fc1ba532e10bf012"


def validate_method(method, motion):
    sums, chosen, slots = method
    check(len(sums) == q.N and chosen == det.choose(sums)
          and all(type(v) is int and 0 <= v <= m for v, m in zip(sums, motion)),
          "Invalid masked activity")
    check(len(slots) == q.N+1, "Expected a full pass and every tile")
    for slot, boxes in enumerate(slots):
        x, y = det.WINDOWS[slot-1] if slot else (0, 0)
        w, h = (det.SIDE, det.SIDE) if slot else (det.WIDTH, det.HEIGHT)
        previous = 1_000_000
        for item in boxes:
            l, t, r, b, confidence = item
            check(all(type(v) is int for v in item) and
                  x*1000 <= l < r <= (x+w)*1000 and y*1000 <= t < b <= (y+h)*1000 and
                  det.FLOOR <= confidence <= previous, "Bad window coordinates or scores")
            previous = confidence


def validate(value):
    check(value["plan"] == z.PLAN_HASH, "Different selection protocol")
    rows = value["rows"]
    check([row[:3] for row in rows] == [[i, c, f] for i, c, r in z.keys() if r == 0
                                        for f in z.FRAMES], "Camera or time order changed")
    for i, c, frame, ref, views in rows:
        check(ref == sorted(ref) and len(views) == 2, "Reference or render order")
        for b in ref:
            x, y, r, bot = b
            check(all(type(v) is int for v in b) and 0 <= x < r <= det.WIDTH and
                  0 <= y < bot <= det.HEIGHT, "Invalid person reference")
        for pins, values, choice, methods in views:
            check(len(pins) == 2 and all(re.fullmatch(r"[0-9a-f]{64}", v) for v in pins),
                  "Frame digest missing")
            check(choice == det.choose(values) and
                  all(type(v) is int and 0 <= v <= 63*72*72 for v in values),
                  "Invalid motion grid")
            check(len(methods) == len(det.MODELS), "Missing method")
            for entry in methods:
                validate_method(entry, values)
    counts = population(rows)
    check((counts["pairs"], counts["references"], counts["empty"]) == (1140, 7260, 98)
          and counts["bands"][:3] == [2872, 1998, 2390] and counts["maxBoxes"] == 29,
          "Unexpected cohort")


def population(rows):
    all_ref = [box for row in rows for box in row[3]]
    bands = [sum(q.masks(row[3])[i].bit_count() for row in rows) for i in range(4)]
    return dict(pairs=len(rows), references=len(all_ref), bands=bands,
                empty=sum(not row[3] for row in rows), maxBoxes=max(len(row[3]) for row in rows),
                border=sum(map(z.src.edge, all_ref)),
                onePixel=sum(min(r-x, b-y) == 1 for x, y, r, b in all_ref))


def count(value):
    validate(value)
    rows = value["rows"]
    return dict(population=population(rows),
                byScene=[population([r for r in rows if r[0] == i]) for i in range(4)],
                positions=[q.choices(rows, m) for m in range(2)],
                tables={k: [q.summary(rows, m, k) for m in range(2)] for k in q.FILTERS})


def read_run(folder):
    manifest = json.loads((folder/"run.json").read_bytes())
    runtime = manifest["runtime"]
    files = manifest["files"]
    check(runtime["plan"] == z.PLAN_HASH and
          [r[0] for r in files] == [det.shard(folder, k).name for k in z.keys()],
          "Incomplete recording")
    for filename, pin in files:
        check(z.src.digest(folder/filename) == pin, "Changed recording "+filename)
    return runtime


def recordings(folder, left, right):
    check(left.resolve() != right.resolve(), "Two different runs are required")
    runtime = read_run(left)
    check(runtime == read_run(right), "Runtime changed between runs")
    truth = z.labels(folder)
    rows, timing, colors, discrepancies = [], [[], []], [], []
    for index, camera, render in z.keys():
        if render:
            continue
        records = []
        for v in range(2):
            key = index, camera, v
            first, second = [det.read_shard(p, key, runtime) for p in (left, right)]
            check(first["color"] == second["color"], "Color metadata mismatch")
            colors.append(first["color"])
            for k, run in enumerate((first, second)):
                timing[k].extend(run["timingNS"])
            records.append(first["observations"])
            for a, b in zip(first["observations"], second["observations"], strict=True):
                check(a[:2] == b[:2], "Different images between CPU runs")
                if a != b:
                    discrepancies.append([*key, a[0], b[2:]])
        for a, b in zip(*records, strict=True):
            check(a[0] == b[0], "Unpaired time")
            rows.append([index, camera, a[0], truth[index, camera, a[0]], [a[1:], b[1:]]])
    payload = dict(schema=1, plan=z.PLAN_HASH, runtime=runtime,
                   source="NVIDIA Physical AI Smart Spaces, 2026 synthetic scenes 000–007, "
                          "CC BY 4.0. Sampled reference boxes and computed outputs. No identities.",
                   columns=["scene pair index", "camera", "frame", "visible references xyxy",
                            "two renders [BGR digests earlier and now, motion, choice, "
                            "models [residual motion, choice, slots full then 15 crops]]"],
                   units="references in px, predictions in 0.001 px with score in millionths",
                   colors=colors, rows=rows, secondRunChanges=discrepancies)
    return payload, timing


def quantiles(ns):
    check(ns and all(type(v) is int and v > 0 for v in ns), "Missing elapsed time")
    values = sorted(ns)
    return [round(median(values)/1e6, 3), round(values[ceil(len(ns)*.95)-1]/1e6, 3)]


def costs(value, timing):
    views = [view for _, _, _, _, pair in value["rows"] for view in pair]
    # Receipts are camera, render, time. The pair data above are camera, time, render.
    frames = len(z.FRAMES)
    views = [views[k+j*2+v] for k in range(0, len(views), 2*frames)
             for v in (0, 1) for j in range(frames)]
    result = []
    for times in timing:
        check(len(times) == len(views), "Missing camera timings")
        networks = []
        for i in range(2):
            rows = [r[i+1] for r in times]
            check(all(len(r) == 17 for r in rows), "Incomplete call timings")
            single = [r[0] for r in rows]
            motion, rest = [], []
            for v, r in zip(views, rows, strict=True):
                motion.append(r[0]+r[1+v[2]])
                rest.append(r[0]+r[1+v[3][i][1]])
            networks.append(dict(
                baseline=quantiles(single), center=quantiles([r[0]+r[8] for r in rows]),
                motion=quantiles(motion), residual=quantiles(rest),
                all=quantiles([sum(r[:16]) for r in rows]),
                activity=quantiles([r[0] for r in times]),
                residualSelection=quantiles([s[0]+r[-1] for s, r in zip(times, rows, strict=True)])))
        result.append(networks)
    return result


def build(left, right, folder, output):
    data, times = recordings(folder, left, right)
    raw = z.compact(data)
    result = count(data)
    info = dict(schema=1, plan=z.PLAN_HASH, modelKeys=[x["key"] for x in det.MODELS],
                dataSHA256=sha256(raw).hexdigest(), demoSHA256=GALLERY,
                scenarios=q.POLICIES, scoring=q.FILTERS, unit=q.N,
                columns=dict(
                    order="Rows follow scenarios. For each of four groups repeat the six fields, "
                          "then append the six all-size fields once. Divide the entire vector by 15.",
                    groups=q.GROUPS, fields=q.FIELDS, tail=q.TAIL,
                    changes="residualGain and residualLoss compare matches in both renders. "
                            "The last height group is a sensitivity subset of the first.",
                    omit="Without scene pair i: residual minus uniform low hits, low population, "
                         "difference in unmatched outputs (A+B). Each multiplied by 15."),
                digest=[z.src.digest(x/"run.json") for x in (left, right)],
                runs=2, changedViews=len(data["secondRunChanges"]),
                timing=costs(data, times),
                timeUnits="ms, run then model, median and p95. Sum of selected calls excluding "
                          "selection overhead (given separately), cross-window NMS, drawing and decoding.",
                **result)
    output.mkdir(parents=True, exist_ok=False)
    (output/BASE).write_bytes(raw)
    (output/REPORT).write_bytes(z.compact(info))


def replay(folder):
    data = (folder/BASE).read_bytes()
    report = json.loads((folder/REPORT).read_bytes())
    check(report["plan"] == z.PLAN_HASH and report["dataSHA256"] == sha256(data).hexdigest()
          and report["demoSHA256"] == GALLERY and report["unit"] == q.N and
          report["scenarios"] == list(q.POLICIES) and
          report["scoring"] == {k: list(v) for k, v in q.FILTERS.items()},
          "Wrong proposals or settings")
    proposals = json.loads(data)
    check(report["changedViews"] == len(proposals["secondRunChanges"]),
          "Inconsistent repeat count")
    for k, value in count(proposals).items():
        check(report[k] == value, "Different "+k)
    print(len(proposals["rows"]), "paired views,", len(q.POLICIES)*len(q.FILTERS)*2,
          "method, model and filter combinations reproduced")


if __name__ == "__main__":
    cli = ArgumentParser(description=__doc__)
    cli.add_argument("--check", type=Path, help="Folder containing the published JSON files")
    cli.add_argument("--runs", type=Path, nargs=2)
    cli.add_argument("--data", type=Path)
    cli.add_argument("--out", type=Path)
    args = cli.parse_args()
    if args.check and not any((args.runs, args.data, args.out)):
        replay(args.check)
    elif args.runs and args.data and args.out and not args.check:
        build(*args.runs, args.data.resolve(), args.out)
    else:
        cli.error("Use --check outputs or supply --runs FIRST SECOND --data FOLDER --out NEW")
