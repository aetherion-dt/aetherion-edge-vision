"""Frozen public teaching clips. No field material, labels from reviewers or network."""
from hashlib import sha256
from fractions import Fraction
from pathlib import Path
import argparse
import json
import subprocess
import sys

ROOT = Path(__file__).resolve().parents[1]
SCENES = ["windsor", "parking", "paver", "railcrew", "warehouse", "forward", "site", "berlin"]
BUNDLES = {"windsor": ["fire", "smoke"], "parking": ["vehicle", "newcar"],
           "paver": ["ppe", "newppe"], "railcrew": ["ppe", "newppe"],
           "warehouse": ["fire", "smoke"], "forward": [],
           "site": ["ppe", "newppe"], "berlin": ["vehicle", "newcar"]}
CHANNELS = {"fire": {0: "flame"}, "smoke": {0: "flame", 1: "smoke"},
            "vehicle": {n: "vehicle" for n in (2, 3, 5, 7)},
            "ppe": {0: "helmet", 2: "noHelmet"},
            "newppe": {0: "helmet", 1: "noHelmet"}}
CHANNELS["newcar"] = CHANNELS["vehicle"]
APPROVED = {"Public domain", "CC BY 3.0", "CC BY 4.0", "CC0"}
FALL = "70293a2f700b07a35837912011d2e8bb2cbb11e6449ac8f2e5fdaf3dc4a188ea"


def check(valid, message):
    if not valid:
        raise ValueError(message)


def checksum(path):
    return sha256(path.read_bytes()).hexdigest()


def clips():
    data = json.loads((ROOT/"media/provenance.json").read_bytes())
    check(data["transform"]["fps"] == 20, "Unexpected frame rate")
    result = {}
    for key in SCENES:
        src = ROOT/"media"/f"{key}.mp4"
        info = data["clips"][key]
        origin, = info["origin"]
        ref = data["origins"][origin]
        check(checksum(src) == info["sha256"] and
              checksum(src.with_suffix(".jpg")) == info["previewSHA256"], "Example changed")
        check(ref["license"] in APPROVED, "Unsupported media")
        url = "https://zenodo.org/records/12921216" if key == "forward" else ref["url"]
        result[key] = dict(sha256=info["sha256"], preview=info["previewSHA256"],
                           frames=info["frames"], credit=ref["author"],
                           license=ref["license"], source=url)
    return result


def clock(src, count):
    command = ["ffprobe", "-v", "error", "-protocol_whitelist", "file",
               "-format_whitelist", "mov", "-select_streams", "v:0",
               "-show_entries", "stream=start_pts,time_base,duration,width,height:packet=pts",
               "-of", "json", str(src)]
    p = subprocess.run(command, check=True, capture_output=True, timeout=40)
    check(not p.stderr.strip(), "Movie verification failed")
    data = json.loads(p.stdout)
    v, = data["streams"]
    check(v["width"] == 960 and v["height"] == 540 and v["start_pts"] == 0
          and Fraction(v["duration"]) == Fraction(count, 20), "Unexpected dimensions or duration")
    check(sorted(k["pts"]*Fraction(v["time_base"]) for k in data["packets"]) ==
          [Fraction(k, 20) for k in range(count)], "Expected exact 20 fps presentation times")


def records(engine, bgr, name):
    """Compute the maximum for each task and one non-person region per task.

    Always group the four road classes first, then keep the largest score.
    Coordinates are rounded to display pixels. Never emit an identity or pose.
    """
    import cv2
    import numpy as np
    size = 320 if name == "smoke" else 640
    h = 9*size//16
    pad = (size-h)//2
    image = np.full((size, size, 3), 114, np.uint8)
    image[pad:pad+h] = cv2.resize(bgr, (size, h))
    batch = cv2.dnn.blobFromImage(image, 1/255, swapRB=True)
    pred = engine.run(None, {engine.get_inputs()[0].name: batch})[0][0].T
    check(np.isfinite(pred).all(), "Invalid prediction")
    labels = pred[:, 4:].argmax(axis=1)
    boxes = dict.fromkeys(CHANNELS[name].values())
    for index, task in CHANNELS[name].items():
        eligible = np.flatnonzero((labels == index) & (pred[:, 4+index] >= .25))
        if not len(eligible):
            continue
        anchor = eligible[np.argmax(pred[eligible, 4+index])]
        x, y, w, bh = map(float, pred[anchor, :4])
        v = float(pred[anchor, 4+index])
        if boxes[task] is not None and boxes[task][0] >= v:
            continue
        coords = [max(0, min(limit, round(z*960/size))) for z, limit in zip(
            (x-w/2, y-pad-bh/2, x+w/2, y-pad+bh/2), (960, 540, 960, 540))]
        if coords[0] < coords[2] and coords[1] < coords[3]:
            boxes[task] = (v, *coords)
    return {k: [round(b[0], 4), *b[1:]] if b else None for k, b in boxes.items()}


def collect():
    import cv2
    import numpy as np
    import onnxruntime as ort
    manifest = clips()
    models = json.loads((ROOT/"browser-models.json").read_bytes())
    previous = ROOT/"outputs/alert-playback.json"
    check(checksum(previous) == FALL, "Replay inputs changed")
    fall = json.loads(previous.read_bytes())["clips"]["forward"]
    engines, hashes = {}, {}
    options = ort.SessionOptions()
    options.intra_op_num_threads = 4
    for name in CHANNELS:
        path = ROOT/"work"/"ab"/(name+".onnx")
        check(checksum(path) == models[name][1], "Supply the pinned model first")
        hashes[name] = models[name][1]
        engines[name] = ort.InferenceSession(str(path), sess_options=options,
                                           providers=["CPUExecutionProvider"])
    predictions = {}
    for key in SCENES:
        src = ROOT/"media"/f"{key}.mp4"
        n = manifest[key]["frames"]
        clock(src, n)
        streams = {}
        if key == "forward":
            check(fall["sha256"] == manifest[key]["sha256"], "Expected public forward clip")
            for method in ("instant", "trend"):
                streams[method] = {"fall": fall["conditions"]["full"][method]["decisions"]}
        else:
            for name in BUNDLES[key]:
                streams[name] = {k: [] for k in sorted(set(CHANNELS[name].values()))}
            cap = cv2.VideoCapture(str(src))
            try:
                for j in range(n):
                    ok, frame = cap.read()
                    check(ok and frame.shape == (540, 960, 3), "Unreadable example")
                    if j % 4:
                        continue
                    for name in BUNDLES[key]:
                        for task, b in records(engines[name], frame, name).items():
                            streams[name][task].append(b)
                check(not cap.grab(), "Longer file")
            finally:
                cap.release()
        check(all(len(s) == (n+3)//4 for rows in streams.values() for s in rows.values()),
              "Signal grid mismatch")
        predictions[key] = streams
    return dict(schema=1, scope="practice-only", stepMS=200, threshold=.25,
                fps=20, files=manifest, models=hashes, fall=FALL,
                numpy=np.__version__, opencv=cv2.__version__, runtime=ort.__version__,
                script=checksum(Path(__file__)), predictions=predictions)


def offline(event, _args):
    if event in ("socket.connect", "socket.bind", "socket.sendto", "socket.getaddrinfo"):
        raise PermissionError("The practice generator runs locally")


if __name__ == "__main__":
    parser = argparse.ArgumentParser(description=__doc__)
    parser.add_argument("output", type=Path)
    file = parser.parse_args().output.absolute()
    check(file.resolve() == file and (ROOT/"work") in file.parents and file.suffix == ".json",
          "Write to a new JSON file under work/")
    sys.addaudithook(offline)
    result = collect()
    with file.open("xb") as stream:
        stream.write((json.dumps(result, ensure_ascii=False, separators=(",", ":"),
                                 allow_nan=False)+"\n").encode())
    print("Eight public examples verified", checksum(file))
