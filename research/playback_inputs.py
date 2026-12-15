"""Post-hoc reproducibility check for the *six* public playback examples.

Compare two local Python builds on one host with the same pose weights and
three decode/resize paths. Only aggregate differences are exported.
"""
import argparse
from hashlib import sha256
import json
from pathlib import Path
import subprocess
import sys

if __package__:
    from . import alert_playback as play
else:
    import alert_playback as play

ROOT, require = play.ROOT, play.require
PATHS = ("native", "sharedDecode", "sharedBoth")
STAGES = ("bgr", "resized", "tensor", "network", "pose")


def digest(x):
    return sha256(x.tobytes()).hexdigest()


def bundled_frames(key, count):
    import cv2
    stream = cv2.VideoCapture(str(ROOT / "media" / (key+".mp4")))
    try:
        require(stream.isOpened() and stream.get(cv2.CAP_PROP_FPS) == 20, "OpenCV frame rate")
        for i in range(count):
            require(stream.grab() and abs(stream.get(cv2.CAP_PROP_POS_MSEC)-i*50) < .05,
                    "OpenCV time mismatch")
            if i % 4 == 0:
                ok, frame = stream.retrieve()
                require(ok and frame.shape == (540, 960, 3), "OpenCV decoder failed")
                yield frame
        require(not stream.grab(), "Extra frames")
    finally:
        stream.release()


class Instrument:
    def __init__(self, model):
        self.model = model
        self.rows = []

    def get_inputs(self):
        return self.model.get_inputs()

    def run(self, output, inputs):
        out = self.model.run(output, inputs)
        self.rows[-1].update(tensor=digest(next(iter(inputs.values()))), network=digest(out[0]))
        return out


def probe():
    import cv2
    import numpy as np
    import onnxruntime as ort
    from field import model, poses
    require(Path.cwd() == ROOT, "Run at repository root")
    play.paired.verify()
    cases = play.public_cases(play.annotations())
    clips, _ = play.study.source.load()
    heads = play.study.training(clips["cauca"])
    require(play.study.source.digest(ROOT / "work/ab/multi.onnx") ==
            play.study.actions.PLAN["inputs"]["weightsSHA256"], "Unexpected pose weights")
    session = Instrument(model("multi", [0]))
    variants = {}
    for method in PATHS:
        session.rows = []
        decisions, spans = [], []
        for key, case in cases.items():
            frames = bundled_frames if method == "native" else play.shared_frames
            poses_for_clip = []
            for bgr in frames(key, case["frames"]):
                reduced = (play.resize_for_model(bgr) if method == "sharedBoth"
                           else cv2.resize(bgr, (640, 360)))
                row = dict(bgr=digest(bgr), resized=digest(reduced))
                session.rows.append(row)
                best = max(poses(session, reduced), key=lambda q: q["p"], default=None)
                points = best["points"][5:] if best and best["p"] >= .25 else None
                row["pose"] = sha256(json.dumps(points, separators=(",", ":")).encode()).hexdigest()
                poses_for_clip.append([[x/960, y/540, p] for x, y, p in points] if points else None)
            for opt in play.study.actions.PLAN["conditions"]:
                ticks, _, labels = play.study.sequence(poses_for_clip, opt, heads)
                for m in play.paired.METHODS:
                    decisions.extend(play.STATES[v] for v in labels[m])
                    spans.append(play.study.scoring.merge(
                        ticks, labels[m], opt["stride"]*200, 50*case["frames"]))
        variants[method] = dict(fingerprints=session.rows, decisions="".join(decisions), spans=spans)
    return dict(versions=dict(numpy=np.__version__, opencv=cv2.__version__,
                              onnxruntime=ort.__version__,
                              ffmpeg=subprocess.check_output(["ffmpeg", "-version"],
                                                             text=True).split()[2]), paths=variants)


def compare(a, b):
    def difference(x, y):
        return sum(v != w for v, w in zip(x, y, strict=True))

    check = {}
    published = json.loads((ROOT / "outputs/alert-playback.json").read_bytes())
    reference = [item["conditions"][opt["name"]][m]
                 for item in published["clips"].values() for opt in published["settings"]
                 for m in play.paired.METHODS]
    ref_decisions = "".join(r["decisions"] for r in reference)
    ref_spans = [r["alerts"] for r in reference]
    for key in PATHS:
        left, right = a["paths"][key], b["paths"][key]
        rows = left["fingerprints"]
        require(len(rows) == 201 and len(left["decisions"]) == len(ref_decisions) == 1608 and
                len(left["spans"]) == len(ref_spans) == 72, "Bad audit dimensions")
        diffs = {k: difference([r[k] for r in rows], [r[k] for r in right["fingerprints"]])
                 for k in STAGES}
        check[key] = dict(different=diffs,
                          decisions=difference(left["decisions"], right["decisions"]),
                          timelines=difference(left["spans"], right["spans"]),
                          vsShipped=[dict(decisions=difference(x["decisions"], ref_decisions),
                                          timelines=difference(x["spans"], ref_spans))
                                     for x in (left, right)])
    return dict(schema=1, scope="post-hoc, six previously public excerpts, two builds on one host",
                versions=[a["versions"], b["versions"]], frames=201, decisions=1608, timelines=72,
                measurements=check, script=play.study.source.digest(Path(__file__)),
                playback=play.study.source.digest(ROOT / "outputs/alert-playback.json"))


if __name__ == "__main__":
    if sys.argv[1:] == ["--probe"]:
        print(json.dumps(probe(), separators=(",", ":")))
    else:
        parser = argparse.ArgumentParser(description=__doc__)
        parser.add_argument("other_python", type=Path, help="Second trusted local Python interpreter")
        parser.add_argument("output", type=Path, help="New JSON summary under work/")
        args = parser.parse_args()
        path = args.output.absolute()
        require(path.resolve() == path and path.is_relative_to(ROOT/"work") and not path.exists(),
                "Use a new output below work/")
        reports = [json.loads(subprocess.check_output(
            [str(interpreter), "-B", __file__, "--probe"], timeout=300))
            for interpreter in (sys.executable, args.other_python.absolute())]
        result = compare(*reports)
        path.parent.mkdir(parents=True, exist_ok=True)
        with path.open("x", encoding="utf-8") as f:
            f.write(json.dumps(result, separators=(",", ":"), allow_nan=False) + "\n")
        for name, counts in result["measurements"].items():
            print(name, counts)
