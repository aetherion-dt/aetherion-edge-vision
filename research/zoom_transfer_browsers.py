"""Check the two browser paths on the three teaching stills without a detector.

For each still, the sweep runs full frame and 15 regions. The learned route
then runs a fresh full pass and exactly one crop, independently of the sweep.
Require both browser paths to be internally consistent even when floating
point differences change a candidate. Never substitute the CPU prediction.
"""
from __future__ import annotations

from argparse import ArgumentParser
from base64 import b64decode
from collections import Counter
import json
from pathlib import Path
import re

if __package__:
    from . import zoom_transfer as z, zoom_transfer_examples as examples
else:
    import zoom_transfer as z
    import zoom_transfer_examples as examples

det, rules, fit, check = z.inp.det, z.rules, z.fit, z.check
OUT, FILE = z.OUT, "zoom-transfer-browsers.json"
CONFIGS = (("Chrome", False), ("Chrome", True), ("WebKit", False))


def totals(encoded, boxes, cut):
    """Rebuild all 15 sums with byte arrays, with no NumPy or video dependency."""
    activity = bytearray(b64decode(encoded, validate=True))
    check(len(activity) == 320*180 and max(activity) <= 63, "Bad activity map")

    def at(v, end):
        return max(0, min(end, (v + 2999) // 6000))

    for x, y, r, b, score in boxes:
        if score < cut:
            continue
        a, c = at(x-6000, 320), at(r+6000, 320)
        for j in range(at(y-6000, 180), at(b+6000, 180)):
            activity[320*j+a:320*j+c] = bytes(c-a)

    def value(x, y):
        offset = x//6+4
        return sum(sum(activity[j*320+offset:j*320+offset+72]) for j in range(y//6+4, y//6+76))

    return [value(x, y) for x, y in det.WINDOWS]


def recompute(photo, m, slots, residual, w):
    motion, ref, limit = photo["motion"], photo["references"], det.CUTS[m]
    fit.parent.validate_method([residual, det.choose(residual), slots], motion)
    check(residual == totals(photo["activity"], slots[0], limit), "Bad masked motion")
    features = fit.features(motion, residual, slots[0], limit)
    scores = fit.scores(features, w)
    choices = dict(scores=scores, choice=det.choose(scores))
    results = {}
    for j, (hits, count) in rules.hits(ref, slots, limit, 50).items():
        ids = [k for k in range(len(ref)) if hits & (1 << k)]
        results[j] = [ids, count-len(ids)]
    return choices, results


def audit(photo, m, w, row, prefer_gpu):
    check(set(row) == {"m", "camera", "all", "selected"} and type(row["m"]) is int
          and row["m"] == m and row["camera"] == photo["camera"], "Wrong camera or model")
    a, b = row["all"], row["selected"]
    check(set(a) == {"backend", "slots", "residual", "counts"} and
          set(b) == {"backend", "full", "crop", "residual", "ranking", "counts"},
          "Unexpected output fields")
    for source in (a, b):
        check(source["backend"] == "WASM" or (prefer_gpu and source["backend"] == "WebGPU + WASM"),
              "Unexpected runtime path")
    index = b["ranking"]["choice"]
    check(type(index) is int and index in z.WINDOWS and
          all(type(k) is int for k in b["ranking"]["scores"]), "Invalid choice")
    pairs = [b["full"]] + [[] for _ in z.WINDOWS]
    pairs[index+1] = b["crop"]
    selected, partial = recompute(photo, m, pairs, b["residual"], w)
    check(selected == b["ranking"], "Browser returned an inconsistent choice")
    check(partial[index] == b["counts"], "Browser returned inconsistent matches")
    _, sweep = recompute(photo, m, a["slots"], a["residual"], w)
    check(a["counts"] == [sweep[j] for j in z.SLOTS], "Sweep differs from recomputation")
    cpu = photo["methods"][m]
    prior, expected = recompute(photo, m, cpu["slots"], cpu["residual"], w)
    chosen = prior["choice"]
    diff = Counter()
    diff["sweepCandidateLists"] = sum(a["slots"][j] != cpu["slots"][j] for j in range(16))
    diff["sweepCandidateCounts"] = sum(len(a["slots"][j]) != len(cpu["slots"][j]) for j in range(16))
    diff["sweepLabelSets"] = sum(sweep[j][0] != expected[j][0] for j in z.SLOTS)
    diff["sweepUnmatched"] = sum(sweep[j][1] != expected[j][1] for j in z.SLOTS)
    diff["learnedScores"] = int(selected["scores"] != prior["scores"])
    diff["learnedChoice"] = int(index != chosen)
    diff["learnedLabelSets"] = int(partial[index][0] != expected[chosen][0])
    diff["learnedUnmatched"] = int(partial[index][1] != expected[chosen][1])
    diff["routeVsSameBrowserSweep"] = int(partial[index] != sweep[index])
    return diff


def collect(records, out=OUT):
    z.fixed()
    gh, wh = z.digest(out/examples.SAMPLES), z.digest(out/fit.WEIGHTS)
    gallery = json.loads((out/examples.SAMPLES).read_bytes())
    photos = gallery["examples"]
    weights = json.loads((out/fit.WEIGHTS).read_bytes())
    check("layoutTest" not in gallery and gallery["plan"] == z.inp.PIN and
          gallery["seconds"] == z.digest(out/z.DATA) and
          gallery["reference"] == z.digest(out/"tiles-frames.json") and
          [(x["camera"], x["second"]) for x in photos] == list(z.ANCHORS),
          "Different teaching set or protocol")
    for photo in photos:
        check(photo["motion"] == totals(photo["activity"], [], 0), "Wrong motion grid")
        check(photo["sha256"] == z.digest(z.ROOT/photo["file"]), "Different source pixels")
    summary = []
    for record, (browser, gpu) in zip(records, CONFIGS, strict=True):
        check(set(record) == {"browser", "gpu", "version", "gallery", "weights", "trials"} and
              record["browser"] == browser and record["gpu"] is gpu and
              re.fullmatch(r"\d+(?:\.\d+){1,3}", record["version"]) and
              record["gallery"] == gh and record["weights"] == wh and len(record["trials"]) == 6,
              "Expected Chrome, Chrome GPU requested, then WebKit on the same gallery")
        for m in (0, 1):
            paths, changes = Counter(), Counter()
            for k, photo in enumerate(photos):
                row = record["trials"][3*m+k]
                changes.update(audit(photo, m, weights["w"][m], row, gpu))
                paths[row["all"]["backend"]] += 16
                paths[row["selected"]["backend"]] += 2
            summary.append(dict(browser=browser, version=record["version"], requestedGPU=gpu,
                                detector=weights["detectors"][m], paths=dict(paths), images=len(photos),
                                sweepViews=48, sweepMatchSets=51, learnedViews=6, changes=dict(changes)))
    return dict(schema=1, plan=z.inp.PIN, gallery=gh, weights=wh, source=z.LABEL,
                scope="Three existing teaching stills on one computer. Not a performance test. "
                      "The backend names refer to configured providers, not individual GPU kernels.",
                units="Per configuration and detector, compare 48 raw outputs, 51 merged choices "
                      "and three learned decisions to CPU. An exact list can differ in the last "
                      "coordinate or confidence digit without affecting a match. The final count "
                      "compares the learned run with the same browser sweep at its chosen position.",
                summary=summary, inputs=records)


def main():
    cli = ArgumentParser(description=__doc__)
    cli.add_argument("runs", type=Path, nargs="*")
    cli.add_argument("--save", type=Path)
    args = cli.parse_args()
    if args.runs:
        if not args.save or len(args.runs) != 3:
            cli.error("Pass the Chrome, Chrome GPU and WebKit results with --save FILE")
        data = collect([json.loads(p.read_bytes()) for p in args.runs])
        with args.save.open("xb") as f:
            f.write(z.compact(data))
    else:
        if args.save:
            cli.error("To verify public files, omit all arguments")
        data = json.loads((OUT/FILE).read_bytes())
        check(collect(data["inputs"]) == data, "Different browser summaries")
    for v in data["summary"]:
        print(v["browser"], v["detector"], v["paths"], v["changes"])


if __name__ == "__main__":
    main()
