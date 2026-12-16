"""Compare fixed detectors and crop layouts on the same 30 decoded BGR24 images.

Only counts, timing, package versions and content digests leave the private folder.
Per-frame annotation indices are ephemeral. There is no cross-view association.
"""
import argparse
import json
from pathlib import Path
import platform
import subprocess
import sys
from time import perf_counter_ns

if __package__:
    from . import aerial_metrics as metrics, aerial_trial as baseline, campus_frames as frames
else:
    import aerial_metrics as metrics
    import aerial_trial as baseline
    import campus_frames as frames

source, check, local, sha = frames.source, frames.check, frames.local, frames.sha
ROOT = local.ROOT
LAYOUTS, CUTS = metrics.VIEWS, metrics.CUTS
BITS = 1 << len(LAYOUTS)
CHOICE = Path(__file__).with_name("two-view-selection.json")


def signatures():
    files = ["research/"+f for f in ("scene_scan.py", "scene-plan.json", "two-view-plan.json",
                                     "two-view-selection.json", "campus_source.py", "campus_frames.py",
                                     "campus_trial.py")]
    return dict(baseline.signatures(), **{f: sha((ROOT/f).read_bytes()) for f in files})


def encode_counts(labels, predictions):
    """A four-bit membership histogram keeps all paired comparisons without locations.

    Match against all eligible human boxes first, then select the small subset.
    Unmatched predictions always refer to the all-box assignment.
    """
    check(set(predictions) == set(LAYOUTS), "Missing layout")
    boxes = [rect for _, rect in labels]
    assigned = [metrics.assign(boxes, predictions[view]) for view in LAYOUTS]
    result = []
    for c in range(len(CUTS)):
        small, other = [0]*BITS, [0]*BITS
        for j, (is_small, _) in enumerate(labels):
            index = sum(1 << k for k, item in enumerate(assigned) if j in item[c][0])
            (small if is_small else other)[index] += 1
        unmatched = [item[c][1] for item in assigned]
        result.append(dict(small=small, other=other, unverified=unmatched))
    return result


def measure(model, picture, series, labels):
    by_layout = {}
    times = {v: [] for v in LAYOUTS}
    for i in range(baseline.REPEATS):
        for view in baseline.order(series, i):
            start = perf_counter_ns()
            pred = model.predict(picture, view)
            times[view].append(round((perf_counter_ns()-start)/1000))
            if i == 0:
                by_layout[view] = pred
            else:
                check(by_layout[view] == pred, "Repeat did not yield the same outputs")
    counts = encode_counts(labels, {view: by_layout[view][0] for view in LAYOUTS})
    return dict(durationUS=[times[v] for v in LAYOUTS], counts=counts)


def run(name):
    import cv2
    import numpy as np
    import onnxruntime as ort
    cv2.setNumThreads(0)
    cv2.ocl.setUseOpenCL(False)
    check(cv2.getNumThreads() == 1, "Require one OpenCV thread")
    check(local.PLAN["targets"] == ["person", "car"] and local.PLAN["matchIoU"] == .5 and
          LAYOUTS == ["full", "halves", "squares", "grid"] and CUTS == [.15, .35, .51, .65] and
          baseline.REPEATS == 3, "The overhead comparison has changed")
    folder = local.workspace(name)
    dest = folder/"runs.json"
    check(not dest.exists(), "Already measured. Use a fresh work directory.")
    pins, refs = frames.verified(name)
    sel = pins["selection"]
    check(json.loads(CHOICE.read_bytes()) == sel, "The prior window selection differs")
    models = local.PLAN["models"]
    paths = [baseline.model_path(spec) for spec in models]
    ffmpeg = subprocess.check_output(["ffmpeg", "-version"], timeout=15).splitlines()[0].split()[2]
    versions = dict(system=platform.system(), arch=platform.machine(), python=platform.python_version(),
                    numpy=np.__version__, opencv=cv2.__version__, onnxruntime=ort.__version__,
                    ffmpeg=ffmpeg.decode("ascii"), provider="CPUExecutionProvider",
                    opencvThreads=1, inferenceThreads=1)
    result = dict(schema=1, sourceSHA256=signatures(), inputsSHA256=sha(source.PINS.read_bytes()),
                  versions=versions, warmupCalls=2, repeats=baseline.REPEATS, layouts=LAYOUTS,
                  thresholds=CUTS, runs=[])
    for spec, path in zip(models, paths):
        print("Running", spec["name"], flush=True)
        model = baseline.Detector(spec, path)
        for _ in range(result["warmupCalls"]):
            model.predict(np.zeros((1080, 1920, 3), dtype=np.uint8), "full")
        frames_out = []
        for i in range(frames.LENGTH):
            for cam in frames.VIEWS:
                row = pins["videos"][str(cam)]["frames"][i]
                t = sel["start"]+i
                check(row["second"] == t, "Selection order changed")
                raw = local.raw_file(frames.frame(folder, cam, t), frames.SIZE)
                check(sha(raw) == row["bgrSHA256"], "Frame changed while measuring")
                image = np.frombuffer(raw, dtype=np.uint8).reshape(1080, 1920, 3)
                measured = measure(model, image, len(frames_out)+1, refs[cam][t])
                frames_out.append(dict(camera=cam, second=t, **measured))
            print("Checked both cameras at", t, flush=True)
        result["runs"].append(dict(model=spec["id"], sha256=spec["sha256"], samples=frames_out))
        del model
    check(signatures() == result["sourceSHA256"], "Measurement code changed")
    check(sha(source.PINS.read_bytes()) == result["inputsSHA256"], "Input manifest changed")
    local.save(dest, (json.dumps(result, separators=(",", ":"), allow_nan=False)+"\n").encode())
    print("Saved aggregate counts and timings to work/" + name + "/runs.json")


if __name__ == "__main__":
    parser = argparse.ArgumentParser(description=__doc__)
    parser.add_argument("--run", required=True, metavar="NAME")
    try:
        run(parser.parse_args().run)
    except (ValueError, OSError, KeyError, ImportError, subprocess.SubprocessError) as exc:
        sys.exit(str(exc))
