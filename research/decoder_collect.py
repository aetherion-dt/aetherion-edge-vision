"""Re-run the frozen canvas comparison offline on the torso cohort.

Use a private cache prepared with torso_data.py. A local browser helper
exchanges bytes through pipes with this process. Only counts and pooled
digests can enter the output. The helper does no network navigation.
"""
from __future__ import annotations

from argparse import ArgumentParser
from base64 import b64encode
from hashlib import sha256
from itertools import combinations
import io
import json
from pathlib import Path
import platform
import subprocess
import time

import cv2
import numpy as np
from PIL import Image, __version__ as pil

if __package__:
    from . import torso_collect as c, torso_score as score
else:
    import torso_collect as c
    import torso_score as score

d, check = c.d, c.check
ROOT = d.ROOT
PLAN = "c04703452fc2793373c4279b3c1e8f2224f04ada6ad18b714b0776ae83a9b09d"
SCRIPT = "4ab39cee4ce8618abe31d1848ae512f8a19ddd51953c4fe726879a94cd30ff8b"
BROWSER = ROOT / "research/decode-canvas.cjs"
KEYS = ("cv", "cd", "ch", "wd", "wh")
PAIRS = tuple(combinations(range(len(KEYS)), 2))


def verify():
    plan = ROOT / "research/decoder-plan.json"
    check(d.digest(plan.read_bytes()) == PLAN, "Different decoding plan")
    opts = score.load(plan)["inputs"]
    check(opts["planSHA256"] == score.PLAN and opts["collectorSHA256"] == score.COLLECTOR,
          "Prior reference changed")
    check(d.digest(score.FILES.read_bytes()) == opts["comparisonSHA256"], "Count reference changed")
    check(d.digest(BROWSER.read_bytes()) == SCRIPT, "Canvas implementation changed")
    records = score.load(score.FILES)
    score.validate(records)
    check(records["platform"] == [platform.python_version(), platform.system(), platform.machine(),
                                  np.__version__, cv2.__version__, c.ort.__version__], "Different CPU stack")
    return c.verified_plan(), records


def pixels(left, right):
    """Differing pixels, channel bytes, sum of absolute errors, maximum error."""
    check(left.shape == right.shape and left.dtype == right.dtype == np.uint8, "RGB shape")
    delta = np.abs(np.subtract(left, right, dtype=np.int16))
    return [int(np.count_nonzero(np.any(delta, axis=-1))), int(np.count_nonzero(delta)),
            int(delta.sum(dtype=np.int64)), int(delta.max())]


def canvas(child, index, jpeg, rgb):
    ok, png = cv2.imencode(".png", cv2.cvtColor(rgb, cv2.COLOR_RGB2BGR))
    check(ok, "Lossless control")
    h, w, _ = rgb.shape
    params = [index, w, h, b64encode(jpeg).decode("ascii"), b64encode(png).decode("ascii")]
    child.stdin.write(json.dumps(params, separators=(",", ":")).encode("ascii") + b"\n")
    child.stdin.flush()
    arrays = []
    for _ in range(8):
        buf = child.stdout.read(w*h*3)
        check(len(buf) == w*h*3, "Incomplete browser response")
        arrays.append(np.frombuffer(buf, np.uint8).reshape(h, w, 3))
    return [rgb, *arrays[:2], *arrays[4:6]], [*arrays[2:4], *arrays[6:]]


def annotated(base, truth):
    """Use exactly the assignment and incomplete-label policy of the torso study."""
    ignored, bucket = c.grade([base], truth)
    targets = truth[0]
    pairs = c.pairs(base, targets)
    good = {j for i, j in pairs.items() if c.error(base[i], targets[j]) <= .10}
    result = [len(base), ignored, len(pairs), len(good)]
    check(result == prior_counts((ignored, bucket)), "Assignment mismatch")
    return result, good


def prior_counts(record):
    ignored, bucket = record
    return [len(bucket)+ignored, ignored, sum(row[0] > 0 for row in bucket), sum(row[1] > 0 for row in bucket)]


def infer(rgb, sessions, truth):
    out = {}
    for group in [("fall", "multi"), ("rf",)]:
        tensor, geom = c.prepare(rgb, group[0], (0, 0))
        for key in group:
            model = sessions[key]
            names = ["dets", "labels", "keypoints"] if key == "rf" else None
            values = model.run(names, {model.get_inputs()[0].name: tensor})
            decoder = c.rf_pose if key == "rf" else c.yolo
            base = c.gate(decoder(values, geom), *geom[:2])
            digest = sha256()
            for arr in values:
                digest.update(arr.tobytes())
            out[key] = (*annotated(base, truth), digest.digest())
    return out


def photo(j, im, annotations, expected, path, child, sessions, prior, traces):
    jpeg = path.read_bytes()
    check(d.digest(jpeg) == expected, "Changed JPEG")
    rgb = c.picture(path, im)
    with Image.open(io.BytesIO(jpeg)) as jpg:
        check(jpg.format == "JPEG" and jpg.getexif().get(274, 1) == 1, "Orientation")
        icc = int(bool(jpg.info.get("icc_profile")))
    truth = c.labels(annotations)
    inputs, controls = canvas(child, j, jpeg, rgb)
    pairwise = [pixels(inputs[a], inputs[b]) for a, b in PAIRS]
    lossless = [pixels(rgb, test) for test in controls]
    runs, repeated = [], []
    for n, a in enumerate(inputs):
        traces["rgb"][n].update(a)
        if n:
            traces["png"][n-1].update(controls[n-1])
        same = next((i for i in range(n) if np.array_equal(a, inputs[i])), None)
        if same is not None:
            runs.append(runs[same])
            repeated.append(n)
        else:
            runs.append(infer(a, sessions, truth))
        for key in c.MODELS:
            traces[key][n].update(runs[n][key][2])
    model_rows = []
    for k in c.MODELS:
        data = [v[k][0] for v in runs]
        check(data[0] == prior_counts(prior[k][j]), "Native counts failed reproducibility")
        targets = [v[k][1] for v in runs]
        common = [len(targets[a] & targets[b]) for a, b in PAIRS]
        model_rows.append([data, common])
    record = [icc, int(rgb.size), pairwise, lossless, model_rows]
    return record, (len(inputs)-len(repeated))*len(c.MODELS)


def run(args):
    check(not args.output.exists(), "Use a fresh output path")
    plan, reference = verify()
    rows, hashes = d.prepare(args.cache)
    cv2.setNumThreads(1)
    cv2.ocl.setUseOpenCL(False)
    sessions = {k: c.open_model(args.rf if k == "rf" else args.yolo/(k+".onnx"), k, plan)
                for k in c.MODELS}
    traces = {k: [sha256() for _ in range(4 if k == "png" else 5)] for k in ("rgb", "png", *c.MODELS)}
    start = time.monotonic()
    result, calls = [], 0
    with subprocess.Popen(["node", str(BROWSER)], stdin=subprocess.PIPE, stdout=subprocess.PIPE) as child:
        try:
            stack = json.loads(child.stdout.readline())
            check(stack["chrome"].startswith("159.") and stack["webkit"] == "26.4", "Browser versions")
            for j, ((im, annotations), fingerprint) in enumerate(zip(rows, hashes, strict=True)):
                record, forwards = photo(j, im, annotations, fingerprint,
                                         args.cache/"val2017"/im["file_name"], child, sessions,
                                         reference["rows"]["native"], traces)
                result.append(record)
                calls += forwards
                if not j or (j+1) % 20 == 0:
                    print(j+1, "photos", calls, "inferences", round(time.monotonic()-start), "s", flush=True)
            child.stdin.write(b"end\n")
            child.stdin.close()
            acknowledgement = json.loads(child.stdout.readline())
            check(acknowledgement == {"photos": 296, "requests": 0} and child.wait(timeout=25) == 0,
                  "Incomplete or networked execution")
        finally:
            if child.poll() is None:
                child.terminate()
    check(len(result) == 296 and sum(item[0] for item in result) == 144, "Cohort changed")
    receipt = dict(schema=1, revision="7c54b210cffff2bd13aab1c8a551427a6094f6f5", plan=PLAN,
                   helper=SCRIPT, collector=d.digest(Path(__file__).read_bytes()), cpu=reference["platform"],
                   browser=stack, pillow=pil, requests=0, forwards=calls,
                   digests={k: [h.hexdigest() for h in stream] for k, stream in traces.items()},
                   rows=result)
    raw = score.byte_string(receipt)
    with args.output.open("xb") as f:
        f.write(raw)
    print(calls, "forward passes", d.digest(raw), flush=True)


if __name__ == "__main__":
    parser = ArgumentParser(description=__doc__)
    parser.add_argument("output", type=Path)
    parser.add_argument("--cache", type=Path, required=True)
    parser.add_argument("--yolo", type=Path, default=ROOT/"work/offline")
    parser.add_argument("--rf", type=Path, required=True)
    run(parser.parse_args())
