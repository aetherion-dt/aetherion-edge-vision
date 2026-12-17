"""Replay the low-frame-rate and synthetic strip comparison on local files.

Example: python research/bands_trial.py --source campus-v2 --run bands-a-17-scale
         --camera 17 --model scale
Each invocation makes a new private output directory. Neither frames nor tracks
are saved. All source files and model weights must be obtained separately.
"""
import argparse
from hashlib import sha256
import json
from pathlib import Path
import platform
import subprocess
import sys
import warnings

if __package__:
    from . import bands_inputs as data, bands_methods as methods, bands_score as scoring, aerial_trial
else:
    import bands_inputs as data, bands_methods as methods, bands_score as scoring, aerial_trial

check = data.check
SOURCES = ("bands_inputs.py", "bands_methods.py", "bands_score.py",
           "bands_trial.py", "bands-native.cjs")


def digests():
    return {k: data.sha(Path(__file__).with_name(k).read_bytes()) for k in SOURCES}


def reject(event, _args):
    if event in ("socket.connect", "socket.bind", "socket.sendto", "socket.getaddrinfo"):
        raise PermissionError("Use local inputs")


def inputs(folder, camera, model, targets, masked):
    import numpy as np
    spec, = [v for v in aerial_trial.PLAN["models"] if v["id"] == model]
    net = aerial_trial.Detector(spec, aerial_trial.model_path(spec))
    memory, pixel_hash = {}, sha256()
    for n, (t, bgr) in enumerate(data.stream(folder, camera, targets), 1):
        original = np.frombuffer(bgr, dtype=np.uint8).reshape(1080, 1920, 3)
        for covered in ((False, True) if t in masked else (False,)):
            pixels = data.cover(original) if covered else original
            pixel_hash.update(t.to_bytes(4, "big") + bytes([covered]))
            pixel_hash.update(pixels)
            rows = net.predict(pixels, "squares")[0]
            memory[t, covered] = scoring.validate_rows(
                [[float(p), *map(float, box)] for p, box in rows])
        if n % 100 == 0 or n == len(targets):
            print("Frames", n, "of", len(targets), "images", len(memory), flush=True)
    check(len(memory) == len(targets)+len(masked), "Unexpected condition count")
    return memory, pixel_hash.hexdigest(), spec["sha256"]


def trial(dataset, name, camera, model):
    warnings.simplefilter("error", RuntimeWarning)
    sys.addaudithook(reject)
    design = data.protocol()
    check(model in design["detector"]["models"] and camera in data.CAMERAS, "Unknown trial")
    src = data.local.workspace(dataset)
    dst = data.local.workspace(name, create=True)
    source = digests()
    run = methods.synthetic()
    import cv2
    cv2.setNumThreads(0)
    cv2.ocl.setUseOpenCL(False)
    check(cv2.getNumThreads() == 1 and not cv2.ocl.useOpenCL(), "Use one CPU thread")
    pins = data.source.pinned()
    data.source.load(dataset, pins)
    archive = data.source.annotations(src)
    windows, ticks, masks = data.geometry(archive, camera)
    demo = data.illustration(archive)
    print("Source verified", camera, model, "windows", len(windows), "illustration", demo,
          flush=True)
    memory, pixels, model_hash = inputs(src, camera, model, ticks, masks)
    before = scoring.digest([(k, v) for k, v in sorted(memory.items())])
    with methods.native() as js:
        counts = scoring.evaluate(memory, windows, run, js)
    check(before == scoring.digest([(k, v) for k, v in sorted(memory.items())]),
          "Input changed during tracking")
    check(digests() == source and design == data.protocol(), "Code or inputs changed")
    tools = {k: subprocess.check_output([k, "-version" if k == "ffmpeg" else "--version"],
                                      text=True).splitlines()[0] for k in ("ffmpeg", "node")}
    report = dict(schema=1, camera=camera, model=model, illustrativeStart=demo,
                  plan=data.PIN, source=source, system=platform.system(), machine=platform.machine(),
                  python=platform.python_version(), packages=methods.VERSIONS, tools=tools,
                  weights=model_hash, frames=len(ticks), masks=len(masks), crops=4*len(memory),
                  imagesSHA256=pixels, boxesSHA256=before, counts=counts)
    raw = json.dumps(report, separators=(",", ":"), allow_nan=False).encode()+b"\n"
    data.local.save(dst / "counts.json", raw)
    print(camera, model, "count digest", data.sha(raw), flush=True)


if __name__ == "__main__":
    cli = argparse.ArgumentParser(description=__doc__)
    cli.add_argument("--source", required=True, metavar="NAME")
    cli.add_argument("--run", required=True, metavar="NAME")
    cli.add_argument("--camera", type=int, choices=data.CAMERAS, required=True)
    cli.add_argument("--model", choices=("scale", "vehicle"), required=True)
    opts = cli.parse_args()
    trial(opts.source, opts.run, opts.camera, opts.model)
