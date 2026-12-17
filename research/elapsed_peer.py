"""Local JSON-lines bridge for an optional, unmodified external package.

Runs in a separate interpreter. No video paths, reference labels, appearance
features or model files are accepted. Each request is one two-second sequence.
Only endpoint row correspondences, never track numbers, leave this process.
"""
from argparse import ArgumentParser
from contextlib import redirect_stdout
from hashlib import sha256
from importlib.metadata import distribution, version
import json
from math import isfinite
import os
from pathlib import Path
import sys
from tempfile import TemporaryDirectory
from types import SimpleNamespace

HERE = Path(__file__).resolve().parent
PIN = "8b47350c6d02c27342a7f5d0498055bae51290432b733d6b11b4bdfe4e9f374a"


def check(ok, msg):
    if not ok:
        raise ValueError(msg)


def offline(event, args):
    if event in ("socket.connect", "socket.bind", "socket.sendto", "socket.getaddrinfo"):
        raise PermissionError("Local data only")


def verify():
    raw = (HERE / "elapsed-plan.json").read_bytes()
    check(sha256(raw).hexdigest() == PIN, "Clock plan changed")
    plan = json.loads(raw)
    lock = (HERE / "elapsed-macos-arm64.txt").read_bytes()
    check(sha256(lock).hexdigest() == plan["pins"]["research/elapsed-macos-arm64.txt"],
          "Check separate environment lock")
    for line in lock.decode().splitlines():
        if line.startswith("#"):
            continue
        name, v = line.split()[0].split("==")
        check(version(name) == v, f"Check optional package {name}")
    external = plan["external"]
    package = distribution("ultralytics")
    check(package.version == external["version"], "Unexpected external tracker package")
    for name, expected in external["files"].items():
        local = Path(package.locate_file("ultralytics/" + name))
        check(sha256(local.read_bytes()).hexdigest() == expected, "Check installed tracker files")
    return plan


def elapsed(ticks, timed):
    """Use the same initial dt in both arms. No state exists before that call."""
    count = len(ticks)
    check(count >= 3 and count % 2 == 1 and all(type(i) is int for i in ticks)
          and ticks == sorted(set(ticks)) and ticks[0] == -6 and ticks[-1] == 6
          and ticks[count // 2] == 0, "Invalid schedule")
    mean = 2 / (count - 1)
    return [mean] + [(b - a) / 6 if timed else mean for a, b in zip(ticks, ticks[1:])]


def validate(frame):
    check(type(frame) is list and len(frame) <= 1024, "Box count")
    for row in frame:
        check(type(row) is list and len(row) == 5 and
              all(type(n) in (int, float) and isfinite(n) for n in row), "Box format")
        score, x, y, r, d = row
        check(.15 <= score <= 1 and 0 <= x < r <= 1920 and 0 <= y < d <= 1080, "Box range")
    check(len(set(tuple(r[1:]) for r in frame)) == len(frame), "Duplicate input")
    return frame


def answer(tracker, batch, dt, threshold, np):
    original = batch.data.copy()
    report = tracker.update(batch, img=None, feats=None, dt=dt, conf_thresh=threshold)
    check(np.array_equal(batch.data, original), "Tracker modified input")
    check(report.shape == (len(report), 8) and np.isfinite(report).all(), "Invalid output")
    result = {}
    for hit in report:
        index, serial = int(hit[7]), int(hit[4])
        check(hit[7] == index and 0 <= index < len(original) and index not in result and
              hit[4] == serial and serial >= 0 and hit[6] == 0, "Invalid row reference")
        check(hit[5] == original[index, 4], "Changed detection order or confidence")
        result[index] = serial
    check(len(set(result.values())) == len(result), "Repeated track within frame")
    return result


def adapter(plan):
    from ultralytics.trackers.ultralytics_tracker import UltralyticsTracker
    from ultralytics.engine.results import Boxes
    import numpy as np

    conf = dict(plan["external"]["settings"])
    threshold = conf.pop("conf_thresh")
    check(conf["with_reid"] is False, "Appearance matching is not allowed")
    schedules = tuple(plan["schedules"].values())

    def run(entry):
        check(type(entry) is list and len(entry) == 2, "Malformed request")
        ticks, arrays = entry
        check(ticks in schedules and len(ticks) == len(arrays), "Unknown observation sequence")
        frames = [np.asarray([[x, y, r, d, p, 0] for p, x, y, r, d in validate(frame)],
                             dtype=np.float32).reshape(-1, 6) for frame in arrays]
        paired = []
        for timed in (False, True):
            tracker = UltralyticsTracker(SimpleNamespace(tracker_type="ultralytics-tracker", **conf))
            first, final = {}, {}
            for k, rows, dt in zip(ticks, frames, elapsed(ticks, timed)):
                mapping = answer(tracker, Boxes(rows.copy(), (1080, 1920)), dt, threshold, np)
                if k == 0:
                    first = mapping
                if k == 6:
                    final = {number: i for i, number in mapping.items()}
            paired.append([[i, final.get(first[i], -1)] for i in sorted(first)])
        check([a for a, _ in paired[0]] == [a for a, _ in paired[1]], "Unequal starting sets")
        if elapsed(ticks, True) == elapsed(ticks, False):
            check(paired[0] == paired[1], "Uniform timing control failed")
        return paired

    return run


def serve():
    """Keep import messages off the structured response channel."""
    output = sys.stdout
    with TemporaryDirectory(prefix="elapsed-") as temp, redirect_stdout(sys.stderr):
        os.environ.update(HOME=temp, YOLO_CONFIG_DIR=temp, YOLO_OFFLINE="true",
                          YOLO_VERBOSE="False", YOLO_AUTOINSTALL="false", MPLCONFIGDIR=temp,
                          XDG_CACHE_HOME=temp, OPENBLAS_NUM_THREADS="1", VECLIB_MAXIMUM_THREADS="1",
                          OMP_NUM_THREADS="1", MKL_NUM_THREADS="1", NUMEXPR_NUM_THREADS="1")
        sys.addaudithook(offline)
        plan = verify()
        run = adapter(plan)
        print(json.dumps({"plan": PIN, "package": plan["external"]["version"]}),
              file=output, flush=True)
        for line in sys.stdin.buffer:
            check(len(line) <= 1 << 22, "Request too large")
            result = run(json.loads(line))
            print(json.dumps(result, separators=(",", ":")), file=output, flush=True)


if __name__ == "__main__":
    parser = ArgumentParser(description=__doc__)
    parser.add_argument("--stdio", action="store_true", required=True)
    parser.parse_args()
    serve()
