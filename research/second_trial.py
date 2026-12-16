"""Evaluate one-second continuity, with no appearance features or persisted links.

Runs locally against the verified ToCaDa work directory. FFmpeg streams intermediate
frames into memory. The Node process has no access to other windows through its
measurement API. Neither process writes locations, predictions or identifiers.
"""
from bisect import bisect_left
from concurrent.futures import ThreadPoolExecutor
from contextlib import contextmanager
from decimal import Decimal
from fractions import Fraction
import argparse
import json
from pathlib import Path
import platform
import re
import subprocess
import sys

if __package__:
    from . import campus_trial as pilot, verify_campus as previous
else:
    import campus_trial as pilot
    import verify_campus as previous

frames, metrics, source = pilot.frames, pilot.metrics, pilot.source
check, local, sha, ROOT = pilot.check, pilot.local, pilot.sha, pilot.ROOT
SPEC = ROOT/"research/one-second-plan.json"
EXPECTED = "3b61803c0a0678132c3d6daeb9d0bb34231805bb5ab6e89003a629f87e7f9e8a"
REPLAY = ROOT/"research/second-links.cjs"
MODELS = ("vehicle", "scale", "rtv4")
VIEWS = ("full", "halves", "squares")
CAMERAS = (17, 24)
POLICIES = ("single", "bands", "motion", "recovery", "mutual")
FIELDS = ("reference", "paired", "retained", "elsewhere", "unresolved", "withheld")
TICKS = 71


def sources():
    paths = ["track.js", "research/one-second-plan.json", "research/second-links.cjs",
             "research/second_trial.py", "research/two-view-inputs.json", "outputs/two-view-study.json"]
    return dict(pilot.signatures(), **{p: sha((ROOT/p).read_bytes()) for p in paths})


def prereq():
    check(sha(SPEC.read_bytes()) == EXPECTED, "Protocol changed")
    d = json.loads(SPEC.read_bytes())["inputs"]
    for name, item in [("tracker", "track.js"), ("modelPlan", "research/aerial-plan.json"),
                       ("detector", "research/aerial_trial.py"), ("assignment", "research/aerial_metrics.py"),
                       ("selection", "research/two-view-selection.json")]:
        check(d[name+"SHA256"] == sha((ROOT/item).read_bytes()), "Changed prerequisite")
    study = previous.derive()
    check(previous.REPORT.read_bytes() == previous.encoded(study), "Check the published two-view analysis")
    return study


def groups(blob, cam, references):
    """Keep only annotation membership within each adjacent endpoint pair."""
    check(cam in CAMERAS and sha(blob) == source.ANN_SHA, "Expected the fixed video annotations")
    data, = (raw for name, raw in frames.scan.safe_members(blob).items()
             if name.split("/")[-1] == f"bboxF2C{cam}.json")
    seq = {t: [] for t in range(180, 195)}
    for entry in json.loads(data, parse_float=Decimal)["visualObj"]:
        if entry["category"].strip().casefold() not in ("person", "human"):
            continue
        previous_in_object = {}
        for row in entry["tbbox"]:
            stamp = row["time"]
            b = [row["bbox"][s] for s in ("left", "top", "right", "bot")]
            if stamp not in seq or row["fully_visible"] != 1 or b[2] <= b[0] or b[3] <= b[1]:
                continue
            check(stamp not in previous_in_object, "Duplicate endpoint annotation")
            bounds = [float(max(0, min(2*v, m))) for v, m in zip(b, (1920, 1080, 1920, 1080))]
            small = b[3]-b[1] <= 60
            idx = len(seq[stamp])
            check((small, bounds) == references[stamp][idx], "Annotation order changed")
            previous_in_object[stamp] = idx
            seq[stamp].append(None)
        for start, idx in previous_in_object.items():
            if start+1 in previous_in_object:
                j = previous_in_object[start+1]
                if references[start][idx][0] and references[start+1][j][0]:
                    seq[start][idx] = j
    check(all(len(seq[t]) == len(references[t]) for t in seq), "Missing manual entries")
    pairs = [[(i, j) for i, j in enumerate(seq[t]) if j is not None] for t in range(180, 194)]
    check(sum(map(len, pairs)) == (32 if cam == 17 else 29), "Different eligibility")
    return pairs


def pick(timestamps, period):
    check(len(timestamps) > TICKS and 0 < period < 1, "Time base or stream length")
    check(all(type(t) is int for t in timestamps) and
          all(a < b for a, b in zip(timestamps, timestamps[1:])), "Non-increasing timestamps")
    selected = []
    for i in range(TICKS):
        target = Fraction(900+i, 5)
        j = bisect_left(timestamps, timestamps[0]+target/period)
        options = [n for n in [j-1, j] if 0 <= n < len(timestamps)]

        def error(n):
            return (timestamps[n]-timestamps[0])*period-target
        n = min(options, key=lambda n: (abs(error(n)), n))
        check(abs(error(n)) <= Fraction(1, 20), "No frame in tolerance")
        if selected:
            check(n > selected[-1][0], "Repeated frame")
        selected.append([n, timestamps[n], round(error(n)*1000000)])
    return selected


def schedule(path, info):
    cmd = ["ffprobe", "-v", "error", "-protocol_whitelist", "file,pipe", "-threads", "1",
           "-select_streams", "v:0", "-show_entries", "frame=pts:stream=time_base", "-show_frames",
           "-show_streams", "-of", "json", str(path)]
    data = json.loads(subprocess.check_output(cmd, timeout=250))
    stamps = [v["pts"] for v in data["frames"]]
    check(data["streams"][0]["time_base"] == info["timeBase"] and
          len(stamps) == info["frameCount"] and stamps[0] == info["firstPTS"], "Stream disagreement")
    result = pick(stamps, Fraction(info["timeBase"]))
    for j, r in enumerate(info["frames"]):
        check(result[5*j] == [r["index"], r["pts"], r["errorUS"]], "Different endpoint PTS")
    return result


def streamed(path, schedule, pins):
    condition = "+".join(f"eq(n\\,{j})" for j, _, _ in schedule)
    cmd = ["ffmpeg", "-nostdin", "-v", "info", "-nostats", "-copyts", "-protocol_whitelist",
           "file,pipe", "-threads", "1", "-hwaccel", "none", "-noautorotate",
           "-i", str(path), "-map", "0:v:0", "-an", "-sn", "-dn", "-filter_threads", "1",
           "-vf", "select="+condition+",format=bgr24,showinfo", "-fps_mode", "passthrough",
           "-frames:v", str(TICKS), "-threads:v", "1", "-f", "rawvideo", "pipe:1"]
    with subprocess.Popen(cmd, stdout=subprocess.PIPE, stderr=subprocess.PIPE) as child:
        with ThreadPoolExecutor(max_workers=1) as pool:
            log = pool.submit(child.stderr.read)
            try:
                for j in range(TICKS):
                    b = child.stdout.read(frames.SIZE)
                    check(len(b) == frames.SIZE, "Truncated input")
                    if j % 5 == 0:
                        check(sha(b) == pins["frames"][j//5]["bgrSHA256"], "Different endpoint pixels")
                    yield b
                check(not child.stdout.read(1), "Unexpected video frames")
                check(child.wait(15) == 0, "Local decoder failed")
                pts = [int(n) for n in re.findall(rb"\bn:\s*\d+\s+pts:\s*(-?\d+)", log.result())]
                check(pts == [t for _, t, _ in schedule], "Unexpected decoded frame times")
            finally:
                if child.poll() is None:
                    child.kill()


def align(refs, values, expected, index):
    """Marker for score 0.35, computed before tracking against every eligible box."""
    remaining = set(range(len(refs)))
    hits = {}
    for j in sorted(range(len(values)), key=lambda j: -values[j][0]):
        p, *box = values[j]
        if p < .35 or not remaining:
            break
        overlap, n = max(((metrics.iou(box, refs[i][1]), -i) for i in remaining))
        if overlap >= .50:
            remaining.remove(-n)
            hits[-n] = j
    for tag, flag in (("small", True), ("other", False)):
        matched = sum(n for mask, n in enumerate(expected[tag]) if mask & (1 << index))
        check(sum(refs[i][0] == flag for i in hits) == matched, "Endpoint matches differ")
    missing = sum(x[0] >= .35 for x in values)-len(hits)
    check(missing == expected["unverified"][index], "Endpoint unverified count differs")
    return hits


@contextmanager
def handler():
    with subprocess.Popen(["node", str(REPLAY)], stdin=subprocess.PIPE, stdout=subprocess.PIPE,
                          text=True, encoding="utf-8") as node:
        def measure(payload):
            node.stdin.write(json.dumps(payload, separators=(",", ":"), allow_nan=False)+"\n")
            node.stdin.flush()
            line = node.stdout.readline(32768)
            check(line.endswith("\n"), "Rejected association window")
            return json.loads(line)
        try:
            yield measure
            node.stdin.close()
            check(not node.stdout.read(1) and node.wait(15) == 0, "Unexpected response")
        finally:
            if node.poll() is None:
                node.kill()


def measure_block(windows, refs, pairs, pilot_frames, view, execute):
    check(len(windows) == TICKS and len(pilot_frames) == 15, "Incomplete grid")
    ends = [align(refs[t+180], windows[t*5], pilot_frames[t]["counts"][1], view) for t in range(15)]
    counts = []
    for j in range(14):
        payload = dict(frames=windows[5*j:5*j+6],
                       checks=[[ends[j].get(a), ends[j+1].get(b)] for a, b in pairs[j]],
                       verified=list(ends[j+1].values()))
        counts.append(execute(payload))
    return counts


def trial(name):
    import onnxruntime as ort
    import cv2
    import numpy as np
    cv2.setNumThreads(0)
    cv2.ocl.setUseOpenCL(False)
    check(cv2.getNumThreads() == 1, "Set OpenCV to a single thread")
    report = prereq()
    root = local.workspace(name)
    output = root/"links.json"
    check(not output.exists(), "Use a fresh study name")
    pins, refs = frames.verified(name)
    source.load(name, pins)
    version = lambda exe: subprocess.check_output([exe, "-version"], timeout=20).split()[2].decode("ascii")
    node = subprocess.check_output(["node", "--version"], timeout=20).strip().decode("ascii")
    versions = dict(python=platform.python_version(), system=platform.system(), arch=platform.machine(),
                    numpy=np.__version__, opencv=cv2.__version__, onnxruntime=ort.__version__,
                    ffmpeg=version("ffmpeg"), node=node)
    packet = dict(schema=1, sourceSHA256=sources(), versions=versions, planSHA256=EXPECTED,
                  inputsSHA256=sha(source.PINS.read_bytes()), policies=POLICIES, fields=FIELDS,
                  layouts=VIEWS, models=MODELS, cameras=[])
    engines = {}
    for spec in local.PLAN["models"]:
        engines[spec["id"]] = pilot.baseline.Detector(spec, pilot.baseline.model_path(spec))
    check(tuple(engines) == MODELS, "Detector order")
    with handler() as execute:
        for camera in CAMERAS:
            meta = pins["videos"][str(camera)]
            path = root/source.filename(camera)
            times = schedule(path, meta)
            both = groups(source.annotations(root), camera, refs[camera])
            data = {(m,v): [] for m in MODELS for v in VIEWS}
            samples = []
            for i, bgr in enumerate(streamed(path, times, meta)):
                samples.append(sha(bgr))
                photo = np.frombuffer(bgr, dtype=np.uint8).reshape((1080, 1920, 3))
                for (mid, v), seq in data.items():
                    candidates = engines[mid].predict(photo, v)[0]
                    seq.append([[float(p), *box] for p, box in candidates])
                if i % 10 == 0:
                    print("View", camera, "sample", i+1, "of", TICKS, flush=True)
            check(len(samples) == TICKS, "Missing decoded timestamps")
            measured = dict(camera=camera, timing=times, bgrSHA256=samples,
                            reference=[len(row) for row in both], series=[])
            for (mid, v), seq in data.items():
                fixed = next(r["samples"] for r in report["frames"] if r["model"] == mid)
                prior = [frame for frame in fixed if frame["camera"] == camera]
                measured["series"].append(dict(model=mid, layout=v,
                    windows=measure_block(seq, refs[camera], both, prior, VIEWS.index(v), execute)))
            packet["cameras"].append(measured)
            del data, both
    check(sources() == packet["sourceSHA256"], "Source changed during replay")
    local.save(output, (json.dumps(packet, separators=(",", ":"), allow_nan=False)+"\n").encode())
    print("Stored aggregate counts for 28 windows without positions or links")


if __name__ == "__main__":
    p = argparse.ArgumentParser(description=__doc__)
    p.add_argument("--run", required=True, metavar="NAME")
    try:
        trial(p.parse_args().run)
    except (ValueError, OSError, KeyError, TypeError, IndexError, AssertionError, subprocess.SubprocessError) as e:
        sys.exit(str(e))
