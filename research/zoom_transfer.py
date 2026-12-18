"""Compute camera-only transfer summaries without publishing tracks or full clips.

One row represents one second. Public per-second counts contain no person IDs
or box coordinates. For each overlap threshold we retain the full frame alone,
each of 15 possible single crops and all 15 crops taken together.
"""
from __future__ import annotations

from argparse import ArgumentParser
from hashlib import sha256
import json
from pathlib import Path
import re

if __package__:
    from . import zoom_transfer_measure as inp, zoom_selector as fit
else:
    import zoom_transfer_measure as inp
    import zoom_selector as fit

check, digest, compact, rules = inp.check, inp.digest, inp.compact, fit.rules
ROOT, ORDER, WINDOWS = inp.ROOT, inp.CAMERAS, fit.WINDOWS
OUT = ROOT/"outputs"
DATA, REPORT = "zoom-transfer-seconds.json", "zoom-transfer.json"
CUTS = (50, 30, 70)
CHOICES = ("center", "motion", "residual", *fit.VIEWS)
POLICIES = ("baseline", "center", "uniform", *CHOICES[1:], "hindsight", "all")
BANDS = ("1–47", "48–95", "96+", "1–47 on keyframes")
MEASURES = (*BANDS, "gainResidual", "lossResidual", "gainPosition", "lossPosition", "unmatched")
N = len(WINDOWS)
SLOTS = tuple(range(-1, N+1))
ANCHORS = (("G340", 10), ("G424", 113), ("G423", 207))
LABEL = ("MEVA KF1 1.0 · Kitware Inc. / IARPA · CC BY 4.0. Three previously reviewed physical "
         "cameras recording staged activity. Sampled counts only. Credits and edits in media/SOURCES.md.")


def stamp(value):
    return sha256(compact(value)).hexdigest()


def fixed():
    doc = inp.plan()
    check(doc["fit"]["choices"] == list(POLICIES), "Plan order")
    for key, pin in doc["inputs"]["pins"].items():
        check(digest(ROOT/key) == pin, "Unexpected input " + key)
    return doc


def reference_rows(camera, expected):
    """Discard the annotation key immediately. Never export tracks or trajectories."""
    rows = []
    for cells in inp.clips.references(camera)[1:]:
        refs = [list(x.box) for x in cells]
        bands = rules.masks(refs)[:3]
        keys = sum(1 << j for j, cell in enumerate(cells) if cell.keyframe)
        rows.append((refs, [*bands, keys & bands[0]], keys.bit_count()))
    counts = dict(images=len(rows), references=sum(len(r[0]) for r in rows),
                  bands=[sum(m[j].bit_count() for _, m, _ in rows) for j in range(3)],
                  unlabeled=sum(not r[0] for r in rows), keyframes=sum(r[2] for r in rows))
    check(all(expected[k] == v for k, v in counts.items()), "Unexpected source count")
    return rows


def fit_source():
    """Fresh all-pair fit. No real examples or annotations enter these equations."""
    _, rows, _ = fit.files(OUT, None)
    reference = json.loads((OUT/fit.WEIGHTS).read_bytes())
    result = []
    for m in (0, 1):
        parts = [fit.equations([r for r in rows if r[0] == i], m) for i in fit.SCENES]
        weights = {name: fit.fit(parts, list(fit.SCENES), name) for name in fit.VIEWS}
        check(weights["full"] == reference["w"][m], "Different synthetic refit")
        result.append(weights)
    return result


def read_run(folder):
    doc = json.loads((folder/"run.json").read_bytes())
    runtime = doc["runtime"]
    check(runtime["transferPlan"] == inp.PIN and runtime["source"] == digest(Path(inp.__file__))
          and runtime["av"] == "19.1.0" and runtime["cpu"]["backend"] == "CPUExecutionProvider"
          and doc["calls"] == 28704, "Wrong runtime or incomplete record")
    results, receipts = [], []
    for camera in ORDER:
        rows = []
        for b in range(len(inp.BLOCKS)):
            v = inp.get(folder, camera, b, runtime)
            rows.extend(v["rows"])
            receipts.append([camera, b, v["content"]])
        check([r[0] for r in rows] == list(inp.SECONDS), "Missing times")
        for sec, hashes, raw, picked, methods in rows:
            check(len(hashes) == 2 and all(re.fullmatch(r"[a-f0-9]{64}", x) for x in hashes)
                  and picked == inp.det.choose(raw) and len(raw) == N and len(methods) == 2
                  and all(type(v) is int and 0 <= v <= 63*72**2 for v in raw),
                  "Unexpected input")
            for entry in methods:
                fit.parent.validate_method(entry, raw)
        results.append(rows)
    check(doc["segments"] == receipts, "Missing or changed recording")
    return results, runtime


def decide(view, m, w):
    picked, scores = fit.decision(view, m, w)
    return [N//2, view[2], view[3][m][1], *[picked[k] for k in fit.VIEWS]], scores


def differences(current, base, mask):
    return [(current & mask & ~base).bit_count(), (base & mask & ~current).bit_count()]


def case(ref, bands, slots, m, iou, choices):
    hits = rules.hits(ref, slots, inp.det.CUTS[m], iou)
    outside = hits[choices[CHOICES.index("residual")]][0]
    position = hits[choices[CHOICES.index("position")]][0]
    records = []
    for j in SLOTS:
        val, total = hits[j]
        check(hits[-1][0] & ~val == 0, "Original match lost")
        records.append([*((mask & val).bit_count() for mask in bands),
                        *differences(val, outside, bands[0]), *differences(val, position, bands[0]),
                        total-val.bit_count()])
    return records


def evaluate(views, labels, weights):
    """Use only the current render and earlier motion summaries to choose a region."""
    series = []
    signed = sha256()
    for camera, (observations, truth) in enumerate(zip(views, labels, strict=True)):
        for row, (ref, bands, _) in zip(observations, truth, strict=True):
            sec, view = row[0], row[1:]
            models = []
            for m, w in enumerate(weights):
                choices, scores = decide(view, m, w)
                signed.update(compact([camera, sec, m, choices, scores]))
                slots = view[3][m][2]
                records = [case(ref, bands, slots, m, cut, choices) for cut in CUTS]
                models.append([choices, *records])
            series.append([camera, sec, [x.bit_count() for x in bands], *models])
    return series, signed.hexdigest()


def pick(options):
    """One common rank for the label-aware comparison within an image."""
    def key(j):
        a = options[j+1]
        return -a[0], -a[1], -sum(a[:3]), a[8], j
    return min(WINDOWS, key=key)


def validate_seconds(rows):
    order = [[c, s] for c in range(3) for s in inp.SECONDS]
    check([r[:2] for r in rows] == order, "Incomplete frame grid")
    tables = inp.plan()["inputs"]["cameras"]
    for c, key in enumerate(ORDER):
        expected = tables[key]
        bins = [a[2] for a in rows if a[0] == c]
        check(sum(not any(b) for b in bins) == expected["unlabeled"] and
              [sum(b[j] for b in bins) for j in range(3)] == expected["bands"], "Reference count drift")
    for c, sec, refs, a, b in rows:
        check(len(refs) == 4 and refs[3] <= refs[0] and all(type(v) is int and v >= 0 for v in refs),
              "Invalid reference count")
        for choices, *settings in (a, b):
            check(len(choices) == len(CHOICES) and choices[0] == N//2 and
                  len(settings) == len(CUTS) and all(type(v) is int and v in WINDOWS for v in choices),
                  "Invalid choice")
            for options in settings:
                check(len(options) == len(SLOTS), "Incomplete region sweep")
                counts = []
                for j, rec in zip(SLOTS, options):
                    check(len(rec) == len(MEASURES) and all(type(v) is int and v >= 0 for v in rec)
                          and all(options[0][k] <= rec[k] <= refs[k] for k in range(4))
                          and rec[3] <= rec[0], "Invalid per-image counts")
                    counts.append(sum(rec[:3])+rec[-1])
                    for r, k in ((2, 4), (3, 6)):
                        base = options[choices[r]+1][0]
                        check(rec[k]-rec[k+1] == rec[0]-base and
                              rec[k] <= min(rec[0], refs[0]-base) and
                              rec[k+1] <= min(base, refs[0]-rec[0]) and
                              (j != choices[r] or rec[k]+rec[k+1] == 0),
                              "Transfer changes do not balance")
                check(all(v >= counts[0] for v in counts), "Full-frame prediction lost")
                if options is not settings[0]:
                    check(counts == [sum(rec[:3])+rec[-1] for rec in settings[0]],
                          "Candidate count changed with overlap threshold")
    return rows


def empty():
    return dict(images=0, unlabeled=0, refs=[0]*len(BANDS), adjacent=0, agreement=0,
                moves={name: 0 for name in CHOICES},
                picks={name: [0]*N for name in CHOICES},
                values={name: [0]*(len(MEASURES)+1) for name in POLICIES})


def summary(rows, m, index):
    """Report units of 1/15 so uniform averages have exact integer totals."""
    out, last, old = empty(), None, None
    for c, sec, refs, *models in rows:
        choices, *cuts = models[m]
        opts = cuts[index]
        out["images"] += 1
        out["unlabeled"] += int(not any(refs))
        for k, v in enumerate(refs):
            out["refs"][k] += v
        adjacent = last == (c, sec-1)
        out["adjacent"] += int(adjacent)
        out["agreement"] += int(choices[2] == choices[-1])
        coords = dict(zip(CHOICES, choices, strict=True))
        for name, position in coords.items():
            out["picks"][name][position] += 1
            out["moves"][name] += int(adjacent and position != old[name])
        old, last = coords, (c, sec)
        routes = dict(coords, baseline=-1, hindsight=pick(opts), all=N)
        for name in POLICIES:
            fields = out["values"][name]
            selected = WINDOWS if name == "uniform" else [routes[name]]
            multiplier = N//len(selected)
            for j in selected:
                counts = opts[j+1]
                for k, v in enumerate(counts):
                    fields[k] += multiplier*v
                if not any(refs):
                    fields[-1] += multiplier*counts[-1]
    return out


def report(rows):
    validate_seconds(rows)
    return [[dict(overall=summary(rows, m, i),
                  cameras=[summary([r for r in rows if r[0] == k], m, i) for k in range(3)],
                  omitted=[summary([r for r in rows if r[0] != k], m, i) for k in range(3)],
                  blocks=[[summary([r for r in rows if r[0] == k and r[1]//60 == t], m, i)
                           for t in range(5)] for k in range(3)])
             for i in range(len(CUTS))] for m in (0, 1)]


def changes(a, b):
    """Retain second-pass anonymous rows only when an evaluated count or choice changes."""
    return [v for u, v in zip(a, b, strict=True) if u != v]


def compare_runs(x, y):
    result = []
    for c, (first, second) in enumerate(zip(x, y, strict=True)):
        for a, b in zip(first, second, strict=True):
            check(a[0] == b[0], "Clock mismatch")
            if a != b:
                result.append([c, a[0], int(a[1] != b[1]), int(a[2:] != b[2:])])
    return result


def assemble(first, second, folder):
    cfg = fixed()
    check(not first.samefile(second), "Use two independent output directories")
    w = fit_source()
    labels = [reference_rows(c, cfg["inputs"]["cameras"][c]) for c in ORDER]
    x, runtime = read_run(first)
    y, runtime2 = read_run(second)
    check(runtime == runtime2, "Environments differ")
    a, signature = evaluate(x, labels, w)
    b, second_signature = evaluate(y, labels, w)
    stats, repeat = report(a), report(b)
    altered = changes(a, b)
    raw = dict(schema=1, plan=inp.PIN, source=LABEL,
               layout=["camera index", "second", "reference counts", "YOLO26s", "RF-DETR Seg Nano"],
               model=["seven choices (0–14)", "IoU 0.50", "IoU 0.30", "IoU 0.70"],
               order="Each overlap has 17 records. Full frame, 15 single crops, then all crops.",
               fields=MEASURES, choices=CHOICES, seconds=a, secondPassChanges=altered)
    data = compact(raw)
    info = dict(schema=1, source=LABEL, plan=inp.PIN, secondsSHA256=sha256(data).hexdigest(),
                detectors=[m["name"] for m in inp.det.MODELS], minimumScores=inp.det.CUTS,
                scoreUnits=1000000, cameras=ORDER, iouPercent=CUTS, methods=POLICIES,
                regions=CHOICES, refs=BANDS, fields=[*MEASURES, "unmatchedOnUnlabeled"],
                valueUnits=15, statement="Only the values arrays use 15 units per observation. "
                "Frames without labels may contain people. Multiple cameras may observe the same scene.",
                runtime=runtime, runs=2, callsEach=28704, refit=w, measurement=[stamp(x), stamp(y)],
                selections=[signature, second_signature], tableHashes=[stamp(stats), stamp(repeat)],
                differences=compare_runs(x, y),
                differenceFields=["camera", "second", "inputHashesChanged", "detectorRecordChanged"],
                tables=stats)
    folder.mkdir(parents=True, exist_ok=False)
    (folder/DATA).write_bytes(data)
    (folder/REPORT).write_bytes(compact(info))
    print(len(a), "sampled frames,", len(info["differences"]), "measurement changes,",
          len(altered), "changes to decisions or counts")


def check_public(folder):
    fixed()
    data = json.loads((folder/DATA).read_bytes())
    doc = json.loads((folder/REPORT).read_bytes())
    check(data["plan"] == doc["plan"] == inp.PIN and doc["runs"] == 2 and doc["callsEach"] == 28704
          and doc["secondsSHA256"] == digest(folder/DATA) and doc["methods"] == list(POLICIES)
          and doc["valueUnits"] == N and doc["regions"] == data["choices"] == list(CHOICES)
          and doc["fields"] == [*MEASURES, "unmatchedOnUnlabeled"]
          and data["fields"] == list(MEASURES) and doc["iouPercent"] == list(CUTS),
          "Wrong transfer files")
    first = data["seconds"]
    altered = {(r[0], r[1]): r for r in data["secondPassChanges"]}
    second = [altered.get((p[0], p[1]), p) for p in first]
    check(changes(first, second) == data["secondPassChanges"], "Bad second-pass index")
    diffs = doc["differences"]
    check(altered.keys() <= {(c, sec) for c, sec, _, _ in diffs}
          and (doc["measurement"][0] != doc["measurement"][1]) == bool(diffs)
          and (diffs or doc["selections"][0] == doc["selections"][1]), "Missing repeat differences")
    expected = report(first)
    check(doc["tables"] == expected and doc["tableHashes"] == [stamp(expected), stamp(report(second))],
          "Computed summaries differ from publication")
    weights = json.loads((OUT/fit.WEIGHTS).read_bytes())
    check([w["full"] for w in doc["refit"]] == weights["w"], "Unexpected fit")
    print("Verified both summaries from the public frame counts")


def main():
    cli = ArgumentParser(description=__doc__)
    cli.add_argument("--check", type=Path)
    cli.add_argument("--runs", type=Path, nargs=2)
    cli.add_argument("--out", type=Path)
    args = cli.parse_args()
    if args.check and not args.runs and not args.out:
        check_public(args.check)
    elif not args.check and args.runs and args.out:
        assemble(*args.runs, args.out)
        check_public(args.out)
    else:
        cli.error("Use --check outputs or --runs FIRST SECOND --out NEW")


if __name__ == "__main__":
    main()
