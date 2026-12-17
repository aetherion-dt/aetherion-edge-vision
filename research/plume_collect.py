"""Recompute the frozen FIRESENSE clip traces without saving any frames.

Place the two original archives under work/plume/sources and the verified
models in the folders in docs/plume.md. No model download or video upload.
"""
import argparse
from fractions import Fraction
from hashlib import md5, sha256
import json
import os
from pathlib import Path
import re
import subprocess
import sys
import tempfile
from zipfile import ZipFile

if __package__:
    from . import plume_score as score
else:
    import plume_score as score

WORK = score.ROOT / "work" / "plume"
check = score.check


def deny(event, _args):
    if event in ("socket.connect", "socket.bind", "socket.sendto", "socket.getaddrinfo"):
        raise PermissionError("Use local files only")


def verified(path, expected):
    check(path.resolve() == path and path.is_file(), "Use a local, regular input")
    h = sha256()
    with path.open("rb") as stream:
        for block in iter(lambda: stream.read(2 << 20), b""):
            h.update(block)
    check(h.hexdigest() == expected, "Input hash mismatch")


def archives(config):
    source = WORK / "sources"
    seen = set()
    for task in score.ARCHIVE_ORDER:
        spec = config["archives"][task]
        path = source / spec["name"]
        verified(path, spec["sha256"])
        check(path.stat().st_size == spec["bytes"], "Source size changed")
        publisher = md5(usedforsecurity=False)
        with path.open("rb") as file:
            for chunk in iter(lambda: file.read(2 << 20), b""):
                publisher.update(chunk)
        check(publisher.hexdigest() == spec["md5"], "Publisher checksum mismatch")
        with ZipFile(path) as store:
            groups = {label: [] for label in score.BANDS}
            for entry in store.infolist():
                if entry.is_dir():
                    continue
                parts = entry.filename.split("/")
                check(len(parts) >= 2 and parts[-2] in groups and parts[-1].endswith(".avi")
                      and 0 < entry.file_size <= 500 << 20, "Unexpected archive entry")
                digest = sha256(store.read(entry)).hexdigest()
                check(digest not in seen, "Repeated AVI bytes")
                seen.add(digest)
                groups[parts[-2]].append((digest, entry))
            for group, rows in groups.items():
                want = spec["positive" if group == "pos" else "negative"]
                check(len(rows) == want, "Recheck the published clip counts")
                for order, (digest, entry) in enumerate(sorted(rows), 1):
                    key = score.LABELS[task]+("+" if group == "pos" else "-")+f"{order:02}"
                    with tempfile.TemporaryDirectory(dir=WORK) as tmp:
                        clip = Path(tmp) / "input.avi"
                        clip.write_bytes(store.read(entry))
                        verified(clip, digest)
                        yield key, task, group, clip
        verified(path, spec["sha256"])


def probe(clip):
    process = subprocess.run(
        ["ffprobe", "-v", "error", "-protocol_whitelist", "file", "-format_whitelist", "avi",
         "-select_streams", "v:0", "-show_entries",
         "stream=time_base,width,height,nb_frames:frame=pts,best_effort_timestamp,duration,width,height",
         "-of", "json", str(clip)], timeout=120, check=True, capture_output=True)
    check(not process.stderr.strip(), "Unresolved frame errors")
    doc = json.loads(process.stdout)
    stream, = doc["streams"]
    frames = doc["frames"]
    unit = Fraction(stream["time_base"])
    width, height = stream["width"], stream["height"]
    check(1 <= width <= 1920 and 1 <= height <= 1200 and
          all(r["width"] == width and r["height"] == height and r["duration"] == 1
              and r["pts"] == r["best_effort_timestamp"] for r in frames), "Changed frame grid")
    times = [r["pts"] for r in frames]
    schedule = score.clock(times, unit, frames[-1]["duration"])
    meta = dict(decoded=len(times), declared=int(stream["nb_frames"]),
                durationMS=int(1000*unit*(times[-1]-times[0]+frames[-1]["duration"])),
                slots=len(schedule), held=schedule.count(-1))
    return (width, height), schedule, meta


def decode(clip, shape, schedule, expected):
    """Emit exactly one array for each distinct scheduled frame."""
    import numpy as np
    width, height = shape
    args = ["ffmpeg", "-hide_banner", "-nostdin", "-v", "error", "-xerror",
            "-protocol_whitelist", "file", "-format_whitelist", "avi", "-threads", "1",
            "-noautorotate", "-i", str(clip), "-map", "0:v:0", "-an", "-sn", "-dn",
            "-fps_mode", "passthrough", "-pix_fmt", "bgr24", "-threads", "1",
            "-f", "rawvideo", "pipe:1"]
    indices = {n: i for i, n in enumerate(schedule) if n >= 0}
    check(len(indices) == len(schedule)-schedule.count(-1), "Repeated source frame")
    frame_size = width*height*3
    with tempfile.TemporaryFile(dir=WORK) as errors:
        with subprocess.Popen(args, stdin=subprocess.DEVNULL, stdout=subprocess.PIPE,
                              stderr=errors) as proc:
            try:
                for index in range(expected):
                    raw = proc.stdout.read(frame_size)
                    check(len(raw) == frame_size, "Truncated decoded video")
                    if index in indices:
                        data = np.frombuffer(raw, np.uint8).reshape(height, width, 3)
                        yield indices[index], data
                check(not proc.stdout.read(1) and proc.wait(timeout=20) == 0 and
                      errors.tell() == 0, "Frame mismatch or decoder errors")
            finally:
                if proc.poll() is None:
                    proc.kill()


def session(config, key):
    import onnxruntime as ort
    item = config["models"][key]
    source = score.ROOT / "work" / ("ab" if key in ("fire", "smoke") else "plume")
    path = source/(key+".onnx")
    verified(path, item["graphSHA256"])
    options = ort.SessionOptions()
    options.intra_op_num_threads = 4
    options.inter_op_num_threads = 1
    # Pinned standalone graphs. No sidecar files or custom operators.
    engine = ort.InferenceSession(path.read_bytes(), options, providers=["CPUExecutionProvider"])
    entry, = engine.get_inputs()
    output, = engine.get_outputs()
    n = item["size"]
    check(entry.shape == [1, 3, n, n] and
          output.shape == [1, 4+len(item["outputs"]), item["anchors"]], "Unexpected model layout")
    return engine, entry.name


def fit(bgr, size):
    import numpy as np
    import cv2
    h, w = bgr.shape[:2]
    long = max(w, h)
    width, height = round(size*w/long), round(size*h/long)
    dx, dy = (size-width)//2, (size-height)//2
    check(min(height, width) > 0, "Empty input")
    image = np.full((size, size, 3), 114, np.uint8)
    image[dy:dy+height, dx:dx+width] = cv2.resize(bgr, (width, height),
                                                  interpolation=cv2.INTER_LINEAR)
    tensor = np.ascontiguousarray(image[:, :, ::-1].transpose(2, 0, 1)[None], np.float32)
    tensor /= np.float32(255)
    return tensor, (dx, dy, dx+width, dy+height)


def reduce_output(raw, label, bounds):
    import numpy as np
    v = raw[0]
    check(np.isfinite(v).all() and v[4:].min() >= 0 and v[4:].max() <= 1,
          "Non-finite result or invalid score range")
    l, t, r, b = bounds
    x, y, w, h = v[:4]
    eligible = ((w > 0) & (h > 0) & (x+w/2 > l) & (x-w/2 < r) &
                (y+h/2 > t) & (y-h/2 < b))
    if len(v) > 5:
        eligible &= (v[4+label] > v[4]) if label else (v[4] >= v[5])
    val = v[4+label, eligible].max(initial=0)
    return int(float(val)*score.DIVISOR)


def one(clip, config, models, key, task, group):
    shape, grid, meta = probe(clip)
    methods = config["tasks"][task]["methods"]
    series = {method: [-1]*len(grid) for method in methods}
    visited = []
    for tick, bgr in decode(clip, shape, grid, meta["decoded"]):
        visited.append(tick)
        fitted = {}
        for method in methods:
            item = config["models"][method]
            scale = item["size"]
            if scale not in fitted:
                fitted[scale] = fit(bgr, scale)
            batch, area = fitted[scale]
            engine, name = models[method]
            output, = engine.run(None, {name: batch})
            series[method][tick] = reduce_output(output, item["outputs"].index(task), area)
    check(visited == [i for i, n in enumerate(grid) if n >= 0], "Missed observations")
    return dict(key=key, task=task, truth=group, scores=series, **meta)


def generate(label, resume):
    import cv2
    import numpy as np
    import onnxruntime as ort
    cv2.setNumThreads(1)
    config = score.plan()
    check(WORK.resolve() == WORK and re.fullmatch("[a-z][a-z0-9-]{0,29}", label), "Local run name")
    directory = WORK/label
    directory.mkdir(mode=0o700, exist_ok=resume)
    check(directory.resolve() == directory, "Invalid run path")
    ffmpeg = subprocess.check_output(["ffmpeg", "-version"]).decode().splitlines()[0].split()[2]
    check(ffmpeg == "8.1.1", "Use the recorded FFmpeg version")
    metadata = dict(schema=1, plan=score.PIN, ffmpeg=ffmpeg, numpy=np.__version__,
                    opencv=cv2.__version__, runtime=ort.__version__,
                    source={p.name: sha256(p.read_bytes()).hexdigest()
                            for p in (Path(__file__), Path(score.__file__))})
    info = directory/"config.json"
    if resume:
        check(info.resolve() == info and info.read_bytes() == score.encode(metadata),
              "Incompatible partial run")
    else:
        with info.open("xb") as f:
            f.write(score.encode(metadata))
    models = {method: session(config, method) for method in config["models"]}
    clips = []
    for key, task, group, path in archives(config):
        target = directory/(key+".json")
        if resume and target.exists():
            check(target.resolve() == target, "Invalid partial result")
            item = json.loads(target.read_bytes())
            check((item["key"], item["task"], item["truth"]) == (key, task, group), "Wrong row")
        else:
            item = one(path, config, models, key, task, group)
            with target.open("xb") as f:
                f.write(score.encode(item))
        clips.append(item)
        print(f"Completed {len(clips)}/{config['clock']['total']} clips", flush=True)
    check(len(clips) == config["clock"]["total"] and
          sum(r["decoded"] for r in clips) == config["clock"]["decoded"], "Recording set changed")
    result = dict(**metadata, clips=clips, summary=score.summary(config, clips))
    payload = score.encode(result)
    with (directory/"scores.json").open("xb") as f:
        f.write(payload)
    print("Trace digest", sha256(payload).hexdigest())


if __name__ == "__main__":
    cli = argparse.ArgumentParser(description=__doc__)
    cli.add_argument("run", help="Fresh subfolder name under work/plume/")
    cli.add_argument("--resume", action="store_true", help="Continue an interrupted local computation")
    args = cli.parse_args()
    os.umask(0o077)
    sys.addaudithook(deny)
    generate(args.run, args.resume)
