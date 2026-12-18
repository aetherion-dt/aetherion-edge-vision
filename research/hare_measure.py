"""CPU-only external fall screen. No individual decisions, poses or clips leave memory."""
from __future__ import annotations

import argparse
from collections import Counter
from fractions import Fraction
import hashlib
import json
import math
from pathlib import Path
import platform
import subprocess

if __package__:
    from . import hare_sample as h
    from . import hare_report as summary
else:
    import hare_sample as h
    import hare_report as summary


def serial(obj):
    return json.dumps(obj, sort_keys=True, allow_nan=False, separators=(",", ":")).encode()


def ticks(count, fps):
    """Return the source frame nearest each 5 Hz instant before the end of the clip."""
    h.require(count > 0 and fps >= 5, "insufficient frames or frame rate")
    return tuple(min(count - 1, math.floor(i * fps / 5 + Fraction(1, 2)))
                 for i in range(math.ceil(count * 5 / fps)))


def geometry(path):
    cmd = ["ffprobe", "-v", "error", "-threads", "1", "-select_streams", "v:0",
           "-show_entries", "stream=width,height,avg_frame_rate,r_frame_rate,nb_frames,"
           "time_base,codec_name:frame=best_effort_timestamp,width,height",
           "-print_format", "json", "-i", str(path)]
    check = subprocess.run(cmd, stdout=subprocess.PIPE, stderr=subprocess.PIPE)
    h.require(check.returncode == 0 and not check.stderr, "probe failure")
    info = json.loads(check.stdout)
    stream, = info["streams"]
    count = int(stream["nb_frames"])
    fps = Fraction(stream["avg_frame_rate"])
    width, height = stream["width"], stream["height"]
    h.require(count == len(info["frames"]) > 0 and stream["codec_name"] == "h264" and
              fps == Fraction(stream["r_frame_rate"]) and width > 0 and height > 0, "metadata")
    clock = Fraction(stream["time_base"])
    first = int(info["frames"][0]["best_effort_timestamp"])
    for i, frame in enumerate(info["frames"]):
        pts = int(frame["best_effort_timestamp"])
        h.require((frame["width"], frame["height"]) == (width, height) and
                  abs((pts - first) * clock - i / fps) <= clock / 2, "variable geometry or PTS")
    return count, fps, width, height


def model(path, key):
    import onnxruntime as ort
    h.require(h.digest(path.read_bytes()) == h.PLAN["models"][key]["sha256"], "model hash")
    opt = ort.SessionOptions()
    opt.intra_op_num_threads = opt.inter_op_num_threads = 1
    opt.execution_mode = ort.ExecutionMode.ORT_SEQUENTIAL
    return ort.InferenceSession(str(path), opt, providers=["CPUExecutionProvider"])


def canvas(frame):
    import cv2
    import numpy as np
    height, width = frame.shape[:2]
    scale = min(960 / width, 540 / height)
    w, y = round(width * scale), round(height * scale)
    left, top = (960 - w) // 2, (540 - y) // 2
    out = np.full((540, 960, 3), 10, np.uint8)
    out[top:top + y, left:left + w] = cv2.resize(frame, (w, y), interpolation=cv2.INTER_LINEAR)
    return out


def accept(boxes):
    candidates = [b for b in boxes if b["p"] >= .25]
    if len(candidates) != 1:
        return None, min(2, len(candidates))
    body = [[x / 960, y / 540, score] for x, y, score in candidates[0]["points"][5:]]
    h.require(len(body) == 12 and all(math.isfinite(z) for v in body for z in v), "pose")
    return body, 1


def observe(video, dims, engines, infer):
    import cv2
    count, fps, width, height = dims
    wanted = set(ticks(count, fps))
    buffers = {(k, view): [] for k in engines for view in ("intact", "blackout")}
    cap = cv2.VideoCapture(str(video), cv2.CAP_FFMPEG, [cv2.CAP_PROP_N_THREADS, 1])
    try:
        h.require(cap.isOpened() and abs(cap.get(cv2.CAP_PROP_FPS) - float(fps)) < 1e-4 and
                  cap.get(cv2.CAP_PROP_FRAME_COUNT) == count, "decoder disagrees")
        for i in range(count):
            ok, frame = cap.read()
            h.require(ok and frame.shape == (height, width, 3), "decoded frames disagree")
            if i not in wanted:
                continue
            image = canvas(frame)
            for view in ("intact", "blackout"):
                if view == "blackout":
                    image[351:] = 0
                for key, net in engines.items():
                    buffers[key, view].append(accept(infer(net, image)))
        h.require(not cap.grab(), "extra frame")
    finally:
        cap.release()
    h.require(len(wanted) == len(ticks(count, fps)) and
              all(len(row) == len(wanted) for row in buffers.values()), "sampling")
    return buffers


def trajectory(samples, step, mask, head):
    import numpy as np
    from trajectory import features
    f = features({"samples": samples}, step, mask)
    if f is None:
        return None
    vector = np.nan_to_num((f - head["mean"]) / head["std"]).clip(-3, 3)
    return bool(vector @ head["weights"] >= 0)


def state(outcome):
    return "hold" if outcome is None else "flag" if outcome else "clear"


def score(buffers, head):
    batch = []
    detected = []
    for model_id, step, kind in summary.VARIANTS:
        view = "blackout" if kind == "blackout" else "intact"
        stream = buffers[model_id, view]
        batch.append(dict(samples=[p for p, _ in stream], step=step,
                          mask=0.35 if kind == "censor" else 0))
        detected.append(Counter(z for _, z in stream[::step]))
    # A single process receives the 12 variant inputs for one clip, without labels.
    res = subprocess.run(["node", str(h.HERE / "hare_rules.cjs")], input=serial(batch),
                         stdout=subprocess.PIPE, stderr=subprocess.PIPE)
    h.require(res.returncode == 0, "rule evaluation failed")
    decisions = json.loads(res.stdout)
    out = {}
    for v, args, row, counts in zip(summary.VARIANTS, batch, decisions, detected, strict=True):
        q = row["instant"], row["temporal"], trajectory(**args, head=head)
        h.require(row["total"] == sum(counts.values()) and row["usable"] <= counts[1], "coverage")
        out[v] = tuple(map(state, q)), dict(ticks=row["total"], usable=row["usable"],
                                           absent=counts[0], multiple=counts[2])
    return out


def run(args):
    import cv2
    import numpy as np
    import onnxruntime as ort
    from field import poses
    h.require(not args.output.exists(), "refusing overwrite")
    cv2.setNumThreads(1)
    rows, cohort = h.prepare(args.metadata, args.clips)
    engines = {k: model(args.models / (k + ".onnx"), k) for k in h.PLAN["models"]}
    head = json.loads((h.ROOT / "outputs/temporal-trial.json").read_bytes())["trajectoryModel"]
    h.require(len(set(head["trainingSHA256"])) == 48, "published head")
    videos, dims = [], []
    for row in rows:
        path = args.clips / row.path
        videos.append(path)
        dims.append(geometry(path))
    print(f"{len(rows)} clips verified, timestamps checked", flush=True)
    records, fingerprint = [], hashlib.sha256()
    for i, (video, meta) in enumerate(zip(videos, dims, strict=True)):
        buffers = observe(video, meta, engines, poses)
        predictions = score(buffers, head)
        records.append(predictions)
        fingerprint.update(serial([buffers[k] for k in sorted(buffers)]) + b"\n")
        fingerprint.update(serial([predictions[k] for k in summary.VARIANTS]) + b"\n")
        del buffers
        if (i + 1) % 10 == 0:
            print(f"{i + 1}/{len(rows)} clips", flush=True)
    engine = dict(python=platform.python_version(), cv2=cv2.__version__, numpy=np.__version__,
                  ort=ort.__version__, device="CPU", threads=1,
                  ffprobe=subprocess.check_output(["ffprobe", "-version"]).decode().split()[2],
                  node=subprocess.check_output(["node", "--version"]).decode().strip())
    counts = Counter(f"{w}x{y} @ {fps}" for _, fps, w, y in dims)
    total = sum(len(ticks(n, fps)) for n, fps, _, _ in dims)
    data = dict(schema=1, planSHA256=h.digest((h.HERE / "hare-plan.json").read_bytes()),
                software=engine, cohort=cohort, sourceFormats=dict(counts),
                sourceFrames=sum(n for n, *_ in dims), ticks=total, forwards=4 * total,
                runSHA256=fingerprint.hexdigest(),
                sources={f: h.digest((h.HERE / f).read_bytes()) for f in
                         ("hare_sample.py", "hare_measure.py", "hare_rules.cjs", "hare_report.py")},
                **summary.report(rows, records))
    summary.check(data)
    with args.output.open("xb") as f:
        f.write(serial(data) + b"\n")
    print("Aggregate checks passed", h.digest(args.output.read_bytes()), flush=True)


if __name__ == "__main__":
    parser = argparse.ArgumentParser(description=__doc__)
    for name in ("metadata", "clips", "models", "output"):
        parser.add_argument("--" + name, required=True, type=Path)
    run(parser.parse_args())
