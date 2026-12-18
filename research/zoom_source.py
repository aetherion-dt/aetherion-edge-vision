"""Validate the four synthetic train pairs for the one-crop study.

Never access test scenes. Images and identity fields stay out of the exported
records. The only network path requires an explicit --download.
"""
from __future__ import annotations

from argparse import ArgumentParser
from collections import Counter
from concurrent.futures import ThreadPoolExecutor
import json
from pathlib import Path

if __package__:
    from . import warehouse_source as src
else:
    import warehouse_source as src

check, compact = src.check, src.compact
HERE = Path(__file__).resolve().parent
PLAN_HASH = "15ae54835db71772b9b219771d0508a1d7dea1385e5e9d36d68c49d7a84d16ec"


def read_plan():
    path = HERE / "zoom-plan.json"
    check(src.digest(path) == PLAN_HASH, "Unexpected one-crop protocol")
    plan = json.loads(path.read_bytes())
    path = HERE / "zoom-inputs.json"
    check(src.digest(path) == plan["inputSHA256"], "Unexpected synthetic manifest")
    return plan, json.loads(path.read_bytes())


PLAN, MANIFEST = read_plan()
FRAMES = tuple(PLAN["split"]["frames"])
LAG = PLAN["split"]["priorFrames"]
DECODE = tuple(t for f in FRAMES for t in (f-LAG, f))
SETS = tuple(MANIFEST["sets"])
INPUTS = {x["path"]: x for x in MANIFEST["files"]}
RENDERS = ("base", "transfer")


def keys():
    for i, pair in enumerate(SETS):
        for camera in pair["cameras"]:
            for render in range(2):
                yield i, camera, render


def movie(i, camera, render):
    check(0 <= i < len(SETS) and camera in SETS[i]["cameras"] and
          render in (0, 1), "Unknown view")
    name = SETS[i][RENDERS[render]]
    return f"{name}/videos/Camera_{camera:04d}.mp4"


def path(root, name):
    return src.local(root, name, INPUTS)


def retrieve(root, name):
    target = path(root, name)
    url = MANIFEST["source"] + MANIFEST["prefix"] + name
    src.fetch_checked(target, url, INPUTS[name])


def verify(root):
    def audit(name):
        item = path(root, name)
        src.verify_file(item, INPUTS[name])
        if name.endswith(".mp4"):
            return src.check_clock(item)

    with ThreadPoolExecutor(2) as pool:
        meta = dict(zip(INPUTS, pool.map(audit, INPUTS)))
    for pair in SETS:
        for key in ("calibration", "ground_truth"):
            a, b = [INPUTS[pair[r]+"/"+key+".json"]["sha256"] for r in RENDERS]
            check(a == b, "Expected identical annotations and calibration")
        calibration = json.loads(path(root, pair["base"]+"/calibration.json").read_bytes())
        check(sorted(s["id"] for s in calibration["sensors"]) ==
              [f"Camera_{c:04d}" for c in pair["cameras"]], "Unexpected camera index")
    return [meta[movie(*key)] for key in keys()]


def labels(root):
    by_time = {}
    for i, pair in enumerate(SETS):
        name = pair["base"]+"/ground_truth.json"
        target = path(root, name)
        src.verify_file(target, INPUTS[name])
        raw = json.loads(target.read_bytes())
        check(set(raw) == {str(i) for i in range(9000)}, "Frame list mismatch")
        for f in FRAMES:
            for c, boxes in src.frame_boxes(raw[str(f)], pair["cameras"]).items():
                by_time[i, c, f] = boxes
        del raw
    return by_time


def pictures(root, key):
    name = movie(*key)
    target = path(root, name)
    src.verify_file(target, INPUTS[name])
    stream = iter(src.decode(target, DECODE))
    for expected in FRAMES:
        t0, earlier = next(stream)
        t, now = next(stream)
        check(t0 == expected-LAG and t == expected, "Unexpected frame pair")
        yield t, earlier, now
    check(next(stream, None) is None, "Extra frame")


if __name__ == "__main__":
    cli = ArgumentParser(description=__doc__)
    cli.add_argument("root", type=Path)
    cli.add_argument("--download", action="store_true", help="Fetch 168 files (20.60 GB)")
    args = cli.parse_args()
    folder = args.root.resolve()
    if args.download:
        with ThreadPoolExecutor(2) as workers:
            for k, _ in enumerate(workers.map(lambda name: retrieve(folder, name), INPUTS), 1):
                print(k, "/", len(INPUTS), "inputs verified", flush=True)
    colors = verify(folder)
    print("Color metadata", Counter(map(compact, colors)), flush=True)
    refs = labels(folder)
    print(len(refs), "pairs,", sum(map(len, refs.values())), "paired boxes,",
          sum(not r for r in refs.values()), "empty views")
