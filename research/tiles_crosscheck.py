"""Compare Python and JS rankings from the same dense detector outputs.

Requires the verified sources, local CPU reference, models, Python environment
and Node. Stream only one frame's proposals at a time. No video in JavaScript.
This isolates fusion and ordering from JPEG decoding and hardware differences.
"""
import argparse
import json
import math
import os
import subprocess
import sys

if __package__:
    from . import tiles_report as report
else:
    import tiles_report as report

data = report.data
detect = report.trial.detect
score = report.score
check = data.check
SCRIPTS = ("tiles-fusion.js", "research/tiles_bridge.cjs", "research/tiles_crosscheck.py")


def pins():
    return {name: data.digest((data.ROOT/name).read_bytes()) for name in SCRIPTS}


def evaluate(width, height, regions, arrays, gains, engine):
    import numpy as np
    rows = np.concatenate(arrays).tolist()
    levels = [engine.level(regions[:1], arrays[:1], gains[:1], True),
              engine.level(regions[1:], arrays[1:], gains[1:], False)]
    n = len(arrays[0])
    rank = dict(whole=detect.nms(rows[:n]), tiles=detect.nms(rows[n:]), nms=detect.nms(rows))
    for key in ("F2", "F3"):
        rank[key] = engine.combine(key, levels, width, height)
    return rank


def javascript(stream, width, height, arrays):
    obj = dict(width=width, height=height, boxes=[arr.tolist() for arr in arrays])
    stream.stdin.write(data.encode(obj))
    stream.stdin.flush()
    line = stream.stdout.readline(131072)
    check(line.endswith(b"\n"), "No complete response from JS")
    rank = json.loads(line)
    report.keys(rank, data.MERGES)
    for row in rank.values():
        check(isinstance(row, list) and len(row) <= 24, "Unexpected number of boxes")
        for item in row:
            check(isinstance(item, list) and len(item) == 5 and all(map(math.isfinite, item))
                  and item[0] > 0 and data.valid(item[1:]), "Invalid JS box")
    return rank


def compare(stats, cpu, js, refs):
    stats["frames"] += 1
    differs = matched = False
    for k in data.MERGES:
        a, b = cpu[k], js[k]
        stats["boxes"][k] += len(a)
        if len(a) != len(b):
            stats["differentLengths"][k] += 1
            differs = True
        for original, other in zip(a, b):
            pixel = max(abs(x-y) for x, y in zip(original[1:], other[1:]))
            score_diff = abs(original[0]-other[0])
            for field, value in (("maxPixel", pixel), ("maxScore", score_diff)):
                stats[field][k] = max(stats[field][k], value)
            if pixel > 1e-6 or score_diff > 1e-9:
                stats["changed"][k] += 1
                differs = True
        for n in (4, 12, 24):
            for threshold in (.3, .5, .7):
                left = score.assign(refs, a[:n], threshold)
                right = score.assign(refs, b[:n], threshold)
                if left != right:
                    matched = True
    stats["changedFrames"] += int(differs)
    stats["changedMatches"] += int(matched)


def run(cam, model):
    spec = data.plan()["data"]["streams"][cam]
    w, h = spec["width"], spec["height"]
    regions = detect.views(w, h)
    source = report.read(report.REPORT)
    report.verify(source)
    check(data.digest(data.encode(source)) == report.PUBLISHED, "Unexpected release")
    base = source["results"][model][cam]["coverage"]
    ref = data.references(cam)
    detector = detect.Session(model)
    cpu = detect.Fusion()
    counts = {key: dict.fromkeys(data.MERGES, 0)
              for key in ("boxes", "maxPixel", "maxScore", "differentLengths", "changed")}
    stats = dict(camera=cam, model=model, frames=0, changedFrames=0, changedMatches=0,
                 code=pins(), release=report.PUBLISHED, **counts)
    command = ["node", str(data.ROOT/"research"/"tiles_bridge.cjs")]
    totals = {k: {} for k in ("cpu", "js")}
    with subprocess.Popen(command, stdin=subprocess.PIPE, stdout=subprocess.PIPE,
                          env={"PATH": os.environ["PATH"]}) as stream:
        try:
            for n, img in data.pictures(cam):
                if n % 30:
                    continue
                arrays, gains = zip(*(detector.run(img, area) for area in regions))
                ranked = evaluate(w, h, regions, arrays, gains, cpu)
                js = javascript(stream, w, h, arrays)
                compare(stats, ranked, js, ref[n//30])
                totals["cpu"][n] = ranked
                totals["js"][n] = js
        finally:
            stream.stdin.close()
            check(stream.wait(20) == 0, "JS bridge failed")
    check(stats["frames"] == 300 and stats["code"] == pins(), "Frame count or source changed")
    check(score.coverage(ref, totals["cpu"], (w, h)) == base, "CPU result changed")
    stats["sameCoverage"] = score.coverage(ref, totals["js"], (w, h)) == base
    return stats


if __name__ == "__main__":
    p = argparse.ArgumentParser(description=__doc__)
    p.add_argument("camera", choices=data.CAMERAS)
    p.add_argument("model", choices=data.MODELS)
    args = p.parse_args()
    sys.addaudithook(report.trial.reject)
    print(data.encode(run(args.camera, args.model)).decode(), end="")
