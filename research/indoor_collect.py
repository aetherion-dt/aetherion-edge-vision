"""Run the fixed indoor lab evaluation against a private, verified local cache.

Run after indoor_clock.py. Keep only scalar traces and pooled digests.
"""
from __future__ import annotations

from argparse import ArgumentParser
from hashlib import sha256
import json
import os
from pathlib import Path
import platform
import subprocess
import sys
from tempfile import TemporaryDirectory, TemporaryFile
import time

if __package__:
    from . import indoor_clock as clock, plume_collect as model, plume_score as plume
else:
    import indoor_clock as clock
    import plume_collect as model
    import plume_score as plume


HERE = clock.HERE
SPEC = HERE / "indoor-plan.json"
PIN = "b3934ca965b776443addbf8972936a9e91f7975be8e3c991367c73cde36f4c96"
METHODS = ("fire", "smoke", "dual", "lookout", "viewer", "viewer640")
check = clock.check


def pinned():
    raw = SPEC.read_bytes()
    check(sha256(raw).hexdigest() == PIN, "Unexpected indoor analysis plan")
    plan = json.loads(raw)
    for name, digest in plan["pins"].items():
        check(sha256((HERE / name).read_bytes()).hexdigest() == digest, "Changed analysis dependency")
    config = plume.plan()
    check(list(config["models"]) == list(METHODS), "Model order")
    check({k: [v["size"], v["outputs"]] for k, v in config["models"].items()} ==
          plan["visual"]["graphs"], "Changed visual outputs")
    metadata = clock.sources()
    grid = json.loads(clock.GRID.read_bytes())
    check(plan["coverage"] == clock.report(grid, metadata), "Coverage mismatch")
    return plan, config, metadata, grid


def selection(grid):
    grouped = {}
    for j, row in enumerate(grid["series"]):
        for k, (_, _, slot) in enumerate(row["slots"]):
            if slot is not None:
                idx, pts, _ = slot
                by_time = grouped.setdefault(idx, {})
                check(pts not in by_time, "Duplicate frame")
                by_time[pts] = (j, k)
    return grouped


def select_at(points):
    """Bound expression depth for long recordings without changing any PTS."""
    if len(points) <= 16:
        return "+".join(f"eq(pts\\,{v})" for v in points)
    cut = len(points) // 2
    left, right = select_at(points[:cut]), select_at(points[cut:])
    return f"if(lt(pts\\,{points[cut]})\\,{left}\\,{right})"


def select_command(path, spec, stats, points):
    filt = "select=" + select_at(points) + ",format=bgr24"
    args = clock.key_command(path, spec, stats, filt)
    if "limit" in spec:
        # Once select has filtered out later frames, an output time limit
        # alone cannot prevent the demuxer from reading the damaged tail.
        i = args.index("-i")
        args[i:i] = ["-t", str(spec["limit"])]
    return args


def chosen_frames(path, spec, targets):
    """Select by original PTS, then recheck the PTS at each emitted frame."""
    import numpy as np
    points = sorted(targets)
    check(points and all(type(x) is int and x >= 0 for x in points), "Invalid source times")
    size = 1920 * 1080 * 3
    with TemporaryDirectory() as folder, TemporaryFile() as log:
        stats = Path(folder) / "pts"
        with subprocess.Popen(select_command(path, spec, stats, points), stdin=subprocess.DEVNULL,
                              stdout=subprocess.PIPE, stderr=log) as decoder:
            try:
                for pts in points:
                    frame = decoder.stdout.read(size)
                    check(len(frame) == size, "Missing or incomplete sampled frame")
                    yield targets[pts], np.frombuffer(frame, np.uint8).reshape(1080, 1920, 3)
                check(not decoder.stdout.read(1) and decoder.wait(timeout=60) == 0 and log.tell() == 0,
                      "Decoder error or extra frame")
                check(clock.origins(stats) == points, "Sample clock mismatch")
            finally:
                if decoder.poll() is None:
                    decoder.kill()


def hide_text(bgr):
    frame = bgr.copy()
    frame[0:72, 0:832] = 114
    frame[984:1080, 1632:1920] = 114
    return frame


def physical(root, record, entry):
    """Lower median per channel. Validate both clocks and leave holes in place."""
    import numpy as np
    t = clock.dates(root, record)
    first, summary = clock.windows(t, record["interval"])
    check(entry["id"] == record["id"] and entry["start"] == first, "Shifted sensor period")
    raw = (root / record["signals"]).read_bytes().splitlines()
    check(all(len(line.split(b",")) == 6 for line in raw), "Sensor columns")
    matrix = np.asarray([line.split(b",") for line in raw[1:]], dtype=np.int64)
    check(matrix.shape == (len(t), 6), "Signal count")
    cuts = np.searchsorted(t, (first + clock.STEP * np.arange(len(summary) + 1)) * 1_000_000)
    answer = []
    for k, ((n, ok), slot) in enumerate(zip(summary, entry["slots"], strict=True)):
        check(slot[:2] == [n, int(ok)] and cuts[k+1] - cuts[k] == n, "Unexpected sensor support")
        if not ok:
            answer.append(None)
            continue
        rank = (n - 1) // 2
        medians = np.partition(matrix[cuts[k]:cuts[k+1]], rank, axis=0)[rank]
        answer.append(medians.tolist())
    return answer


def detect(bgr, cfg, models, digest):
    """Reduce the same dense heads as the earlier smoke and flame study."""
    frame = hide_text(bgr)
    digest["input"].update(frame)
    tensors = {}
    row = []
    for key in METHODS:
        item = cfg["models"][key]
        size = item["size"]
        if size not in tensors:
            tensors[size] = model.fit(frame, size)
        batch, bounds = tensors[size]
        engine, name = models[key]
        raw, = engine.run(None, {name: batch})
        digest[key].update(raw.tobytes(order="C"))
        row.extend(model.reduce_output(raw, cls, bounds) for cls in range(len(item["outputs"])))
    return row


def generate(root):
    import cv2
    import numpy as np
    import onnxruntime as ort
    cv2.setNumThreads(1)
    clock.environment()
    _, config, metadata, grid = pinned()
    clock.ensure(root, metadata)
    models = {key: model.session(config, key) for key in METHODS}
    digest = {k: sha256() for k in ("input", *METHODS)}
    series = []
    streams = clock.videos(metadata)
    started = time.monotonic()
    for item, record in zip(grid["series"], metadata["records"], strict=True):
        series.append(dict(id=item["id"], sensor=physical(root, record, item),
                           camera=[None] * len(item["slots"])))
    calls = 0
    grouping = selection(grid)
    for idx in sorted(grouping):
        name = streams[idx]
        for (j, k), frame in chosen_frames(root / name, metadata["members"][name], grouping[idx]):
            check(series[j]["camera"][k] is None, "Duplicate camera result")
            series[j]["camera"][k] = detect(frame, config, models, digest)
            calls += len(models)
            if calls % (100 * len(models)) == 0:
                print("forwards", calls, "elapsed", round(time.monotonic() - started), flush=True)
        print("stream", idx + 1, "complete", calls, flush=True)
    for item, row in zip(grid["series"], series, strict=True):
        check(all((frame is None) == (slot[2] is None)
                  for frame, slot in zip(row["camera"], item["slots"], strict=True)),
              "Observation mismatch")
    clock.ensure(root, metadata)
    check(calls == sum(map(len, grouping.values())) * len(METHODS), "Incomplete study")
    fields = [k + "." + cls for k in METHODS for cls in config["models"][k]["outputs"]]
    return dict(schema=1, plan=PIN, collector=sha256(Path(__file__).read_bytes()).hexdigest(),
                cpu=[platform.system(), platform.machine(), platform.python_version(),
                     np.__version__, cv2.__version__, ort.__version__, "8.1.1"],
                digests={k: v.hexdigest() for k, v in digest.items()},
                fields=fields, signals=metadata["signals"], forwards=calls, records=series)


def main():
    os.umask(0o077)
    parser = ArgumentParser(description=__doc__)
    parser.add_argument("--cache", type=Path, required=True, help="Directory from indoor_clock.py")
    parser.add_argument("--output", type=Path, required=True)
    args = parser.parse_args()
    check(not args.output.exists() and not args.output.is_symlink(), "Use a fresh output file")
    sys.addaudithook(model.deny)
    data = clock.encode(generate(args.cache.absolute()))
    with args.output.open("xb") as f:
        f.write(data)
    print("sha256", sha256(data).hexdigest())


if __name__ == "__main__":
    main()
