"""Run the 11-still parking trial locally with already verified ONNX files.

Requires the numerical packages listed in aerial-requirements.txt. No network
access, downloads or image/box output. Durations are local to the machine.
"""
import argparse
import json
import platform
import sys
from time import perf_counter_ns

if __package__:
    from . import aerial_inputs as source, aerial_metrics as metrics
else:
    import aerial_inputs as source
    import aerial_metrics as metrics

ROOT, PLAN, check = source.ROOT, source.PLAN, source.check
REPEATS = 3


def signatures():
    paths = ["research/" + file for file in ("aerial-plan.json", "aerial_metrics.py",
                                             "aerial_inputs.py", "aerial_trial.py")]
    return {str(path): source.digest((ROOT/path).read_bytes()) for path in paths}


def order(series, repeat):
    """Start one layout later for each sequence and each repeat."""
    views = metrics.VIEWS
    offset = (series-1+repeat) % len(views)
    return views[offset:] + views[:offset]


def model_path(spec):
    path = ROOT/spec["file"]
    check(path.resolve() == path and path.is_file() and 0 < path.stat().st_size < 80_000_000,
          "Provide a local model at " + spec["file"])
    check(source.digest(path.read_bytes()) == spec["sha256"],
          "Unexpected model digest for " + spec["name"])
    return path


class Detector:
    def __init__(self, spec, path):
        import cv2
        import numpy as np
        import onnxruntime as ort

        self.cv, self.np = cv2, np
        self.end_to_end = spec["id"] != "vehicle"
        self.square = spec["geometry"] == "square"
        options = ort.SessionOptions()
        options.intra_op_num_threads = 1
        options.inter_op_num_threads = 1
        options.execution_mode = ort.ExecutionMode.ORT_SEQUENTIAL
        self.net = ort.InferenceSession(str(path), options, providers=["CPUExecutionProvider"])
        inputs = self.net.get_inputs()
        check(self.net.get_providers() == ["CPUExecutionProvider"] and len(inputs) == 1,
              "Expected one CPU input")
        self.name = inputs[0].name

    def decode_legacy(self, rows):
        """Best COCO category per anchor, then class-wise suppression in model pixels."""
        cv = self.cv
        check(rows.shape == (84, 8400), "Unexpected dense detector output")
        anchors = rows.T.astype(float)
        labels = anchors[:, 4:].argmax(axis=1)
        for label in PLAN["coco"]:
            found = anchors[(labels == label) & (anchors[:, 4+label] >= min(metrics.CUTS))]
            if not len(found):
                continue
            xywh = found[:, :4].copy()
            xywh[:, :2] -= xywh[:, 2:]*0.5
            scores = found[:, 4+label].tolist()
            # We have already selected the inclusive cutoff above.
            for idx in cv.dnn.NMSBoxes(xywh.tolist(), scores, 0.0, 0.5):
                l, t, w, h = xywh[idx].tolist()
                yield l, t, l+w, t+h, scores[idx], label

    def decode_end_to_end(self, rows):
        check(rows.shape == (300, 6), "Unexpected end-to-end detector output")
        for l, t, r, b, score, label in rows.tolist():
            if label in PLAN["coco"] and score >= min(metrics.CUTS):
                yield l, t, r, b, score, int(label)

    def crop(self, img, region, result):
        cv, np = self.cv, self.np
        left, top, right, bottom, _, _ = region
        view = img[top:bottom, left:right]
        height, width = view.shape[:2]
        if self.square:
            pixels = cv.resize(view, (640, 640), interpolation=cv.INTER_LINEAR)
        else:
            ratio = 640/max(height, width)
            sw, sh = round(width*ratio), round(height*ratio)
            x, y = (640-sw)//2, (640-sh)//2
            pixels = np.full((640, 640, 3), 114, np.uint8)
            pixels[y:y+sh, x:x+sw] = cv.resize(view, (sw, sh), interpolation=cv.INTER_LINEAR)
        blob = cv.dnn.blobFromImage(pixels, 1/255, swapRB=True)
        values = self.net.run(None, {self.name: blob})
        check(len(values) == 1 and values[0].shape[0] == 1 and np.isfinite(values[0]).all(),
              "Expected one finite batch")
        decode = self.decode_end_to_end if self.end_to_end else self.decode_legacy
        for l, t, r, b, score, label in decode(values[0][0]):
            if not self.square:
                l, t, r, b = (l-x)/sw, (t-y)/sh, (r-x)/sw, (b-y)/sh
            rect = metrics.restore(region, (l, t, r, b))
            if rect is not None:
                result[PLAN["coco"].index(label)].append((score, rect))

    def predict(self, img, layout):
        result = [[], []]
        for region in metrics.crops(layout):
            self.crop(img, region, result)
        return result


def measure(detector, series, image, targets):
    raw = {}
    elapsed = {view: [] for view in metrics.VIEWS}
    for repeat in range(REPEATS):
        for view in order(series, repeat):
            start = perf_counter_ns()
            predictions = detector.predict(image, view)
            elapsed[view].append(round((perf_counter_ns()-start)/1000))
            if repeat == 0:
                raw[view] = predictions
            else:
                check(raw[view] == predictions, "Model results changed on the repeated input")
    counts = metrics.count(targets, raw)
    return {"series": series, "results": [
        dict(view=view, durationUS=elapsed[view], counts=counts[view]) for view in metrics.VIEWS]}


def run(name):
    import cv2
    import numpy as np
    import onnxruntime as ort

    # Disable OpenCV parallel regions. In the pinned GCD build on macOS,
    # setNumThreads(1) runs serially but getNumThreads() reports CPU count.
    # Zero disables the parallel backend and reports one calling thread.
    cv2.setNumThreads(0)
    cv2.ocl.setUseOpenCL(False)
    check(cv2.getNumThreads() == 1, "Set one OpenCV thread")
    dest = source.workspace(name)/"runs.json"
    check(not dest.exists(), "Results already exist. Choose a new work directory to repeat.")
    samples = source.load(name)
    files = [model_path(spec) for spec in PLAN["models"]]
    versions = dict(system=platform.system(), arch=platform.machine(),
                    python=platform.python_version(), numpy=np.__version__,
                    opencv=cv2.__version__, onnxruntime=ort.__version__,
                    provider="CPUExecutionProvider", opencvThreads=1, inferenceThreads=1)
    check(versions["system"] and versions["arch"], "Unidentified measurement environment")
    result = dict(schema=1, sourceSHA256=signatures(),
                  inputsSHA256=source.digest(source.PINS.read_bytes()), versions=versions,
                  warmupCalls=2, repeats=REPEATS, columns=metrics.FIELDS, runs=[])
    for spec, path in zip(PLAN["models"], files):
        print("Running", spec["name"], flush=True)
        detector = Detector(spec, path)
        for _ in range(result["warmupCalls"]):
            detector.predict(np.zeros((1080, 1920, 3), dtype=np.uint8), "full")
        frames = []
        for series, _, picture, sha, targets, _ in samples:
            raw = source.raw_file(picture, source.LIMIT)
            check(source.digest(raw) == sha, "Frame changed before decoding")
            pixels = cv2.imdecode(np.frombuffer(raw, dtype=np.uint8),
                                  cv2.IMREAD_COLOR | cv2.IMREAD_IGNORE_ORIENTATION)
            check(pixels is not None and pixels.shape == (1080, 1920, 3), "Cannot decode JPEG")
            frames.append(measure(detector, series, pixels, targets))
            print("Checked sequence", series, "across", REPEATS, "passes", flush=True)
        result["runs"].append(dict(model=spec["id"], sha256=spec["sha256"], samples=frames))
        del detector
    check(signatures() == result["sourceSHA256"], "Source files changed while running")
    source.save(dest, (json.dumps(result, separators=(",", ":"), allow_nan=False)+"\n").encode())
    print("Saved aggregate counts and timings to work/" + name + "/runs.json")


if __name__ == "__main__":
    cli = argparse.ArgumentParser(description=__doc__)
    cli.add_argument("--run", required=True, metavar="NAME")
    try:
        run(cli.parse_args().run)
    except (OSError, ValueError, ImportError) as error:
        sys.exit(str(error))
