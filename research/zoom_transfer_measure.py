"""Collect full-field and crop outputs on three existing MEVA development clips.

Run this step twice into separate private directories. No labels, overlays or
trained crop selectors are read during inference. Use zoom_transfer.py to score.
"""
from __future__ import annotations

from argparse import ArgumentParser
from fractions import Fraction
from hashlib import sha256
import json
from pathlib import Path

if __package__:
    from . import tiles_inputs as clips, zoom_measure as det
else:
    import tiles_inputs as clips
    import zoom_measure as det

ROOT, CAMERAS = clips.ROOT, clips.CAMERAS
PLAN = ROOT / "research/zoom-transfer-plan.json"
PIN = "7d36a425114f6dcf6375198ec78d4f20ae0392919a41c1aa3fd96787b0dcc4a7"
check, digest, compact = det.check, det.z.src.digest, det.z.compact
SECONDS = range(1, 300)
BLOCKS = tuple(tuple(t for t in SECONDS if t//60 == index) for index in range(5))


def plan():
    check(digest(PLAN) == PIN, "Different transfer plan")
    data = json.loads(PLAN.read_bytes())
    pins = data["inputs"]["pins"]
    check(tuple(data["inputs"]["cameras"]) == CAMERAS and
          pins["research/tiles-plan.json"] == clips.PIN and
          pins["research/zoom-plan.json"] == det.z.PLAN_HASH, "Different source study")
    for key, value in pins.items():
        if key.startswith("research/"):
            check(digest(ROOT/key) == value, "Code or protocol mismatch: " + key)
    return data


def expand(frame):
    """Preserve source coordinates. Only G423 needs eight bottom rows."""
    import cv2
    h, w, c = frame.shape
    check(h in (1072, 1080) and w == 1920 and c == 3, "Unexpected image shape")
    if h == 1072:
        return cv2.copyMakeBorder(frame, 0, 8, 0, 0, cv2.BORDER_REPLICATE)
    return frame


def pairs(camera, requested=SECONDS):
    """AVI timestamps are not used to re-order B frames. KPF indexes display order."""
    import av
    check(camera in CAMERAS and set(requested) <= set(SECONDS), "Unknown view or second")
    stream = clips.plan()["data"]["streams"][camera]
    source = clips.verify(clips.WORK/"raw"/(camera+".avi"), stream["video"])
    want = set(requested)
    now = {t*30 for t in want}
    with av.open(str(source), "r", format="avi", options={"protocol_whitelist": "file"}) as f:
        check(len(f.streams.video) == 1, "Unexpected video stream count")
        video = f.streams.video[0]
        video.codec_context.thread_count = 1
        check(video.codec_context.name == "h264" and video.frames == stream["frames"] and
              video.time_base == Fraction(1, 30) and video.average_rate == 30,
              "Unexpected codec, size or timing")
        count, earlier = 0, None
        for i, picture in enumerate(f.decode(video)):
            count += 1
            check(not picture.is_corrupt and (picture.width, picture.height) ==
                  (stream["width"], stream["height"]), "Corrupt picture or wrong size")
            if i + 15 in now:
                earlier = (i, expand(picture.to_ndarray(format="bgr24")))
            elif i in now:
                check(earlier is not None and earlier[0]+15 == i, "Missing half-second input")
                yield i//30, earlier[1], expand(picture.to_ndarray(format="bgr24"))
                earlier = None
                want.remove(i//30)
        check(count == stream["frames"] and not want and earlier is None, "Incomplete AVI")


def signature():
    import av
    check(av.__version__ == "19.1.0", "Use PyAV 19.1.0, which produced the reference images")
    cpu = det.signature()
    check((cpu["numpy"], cpu["opencv"], cpu["runtime"]) == ("2.2.6", "4.12.0", "1.32.0"),
          "Use the pinned CPU dependencies")
    return dict(transferPlan=PIN, source=digest(Path(__file__)), cpu=cpu,
                av=av.__version__, codec=list(av.library_versions["libavcodec"]))


def segment(folder, camera, block):
    return folder/f"{camera}-{block}.json"


def get(folder, camera, block, runtime):
    path = segment(folder, camera, block)
    doc = json.loads(path.read_bytes())
    check(doc["camera"] == camera and doc["block"] == block and doc["runtime"] == runtime
          and [row[0] for row in doc["rows"]] == list(BLOCKS[block]) and
          sha256(compact(doc["rows"])).hexdigest() == doc["content"],
          "Incorrect segment " + path.name)
    return doc


def collect(folder, cache, resume):
    import cv2
    import numpy as np
    plan()
    cv2.setNumThreads(1)
    runtime = signature()
    if resume:
        check(folder.is_dir() and not (folder/"run.json").exists(), "Need an incomplete run")
    else:
        folder.mkdir(exist_ok=False, parents=True)
    nets = det.sessions(cache)
    blank = np.full((1080, 1920, 3), 114, dtype=np.uint8)
    for i, net in enumerate(nets):
        for _ in range(5):
            det.call(net, i, blank)
    progress = []
    for j, camera in enumerate(CAMERAS):
        requested = []
        for b, seconds in enumerate(BLOCKS):
            if resume and segment(folder, camera, b).is_file():
                get(folder, camera, b, runtime)
            else:
                requested.extend(seconds)
        rows = []
        for t, earlier, current in pairs(camera, requested):
            b = t//60
            raw, _ = det.capture(nets, earlier, current, j*len(SECONDS)+t-1)
            rows.append([t, *raw])
            if t == BLOCKS[b][-1]:
                check(tuple(v[0] for v in rows) == BLOCKS[b] and runtime == signature(),
                      "Partial block or changed code")
                det.save_one(segment(folder, camera, b),
                             dict(runtime=runtime, camera=camera, block=b, rows=rows,
                                  content=sha256(compact(rows)).hexdigest()))
                rows = []
                print(camera, t, "of", len(SECONDS), "seconds", flush=True)
        check(not rows, "Partial block")
        for b in range(len(BLOCKS)):
            doc = get(folder, camera, b, runtime)
            progress.append([camera, b, doc["content"]])
    check(runtime == signature(), "Changed code")
    plan()
    calls = len(CAMERAS)*len(SECONDS)*len(nets)*(1+len(det.WINDOWS))
    check(calls == 28704, "Incomplete inference")
    det.save_one(folder/"run.json", dict(runtime=runtime, segments=progress, calls=calls))
    print(calls, "detector calls, plus 10 warm-ups", flush=True)


def main():
    cli = ArgumentParser(description=__doc__)
    cli.add_argument("folder", type=Path)
    cli.add_argument("--cache", type=Path, default=ROOT/"work/offline")
    cli.add_argument("--resume", action="store_true")
    args = cli.parse_args()
    collect(args.folder.resolve(), args.cache.resolve(), args.resume)


if __name__ == "__main__":
    main()
