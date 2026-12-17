"""Offline decisions for the six existing public examples, never for new subjects.

Use the playback environment described in docs/fall-review.md. Only the
decision strings are added. Image bytes and reference intervals already
belong to the reviewed public player. Do not export per-frame coordinates.
"""
import argparse
from hashlib import sha256
import json
from pathlib import Path
import sys

if __package__:
    from . import alert_playback as public, loss_trials as trials
else:
    import alert_playback as public, loss_trials as trials

study, plan, require = trials.study, trials.plan, trials.check
ROOT = plan.ROOT
PREV = ROOT / "outputs/alert-playback.json"


def offline(event, _args):
    if event in ("socket.connect", "socket.bind", "socket.sendto", "socket.getaddrinfo"):
        raise PermissionError("This replay requires local copies")


def example(samples, heads, original, bottom, k, phase):
    keep, _, _, labels = trials.observe(samples, heads, bottom, k, phase)
    out = {}
    for name in plan.METHODS:
        code = "".join(public.STATES[v] if ok else "-"
                       for ok, v in zip(keep, labels[name], strict=True))
        before = original[name]["decisions"]
        require(len(code) == len(before), "Changed sample grid")
        for c, old in zip(code, before, strict=True):
            require(c == "-" or ((c == "X") == (old == "X") and
                    (c == old or name == "trend" and k)), "Different shared pose or frame score")
        out[name] = code
    return out


def build():
    import cv2
    import numpy as np
    import onnxruntime as ort
    from field import model
    require(Path.cwd() == ROOT, "Run at the project root")
    sys.addaudithook(offline)
    design = plan.plan()
    trials.pairing.verify()
    old = json.loads(PREV.read_bytes())
    require([np.__version__, cv2.__version__, ort.__version__] ==
            [old["numpy"], old["opencv"], old["onnxruntime"]], "Use the pinned playback environment")
    weights = ROOT / "work/ab/multi.onnx"
    require(weights.is_file() and plan.digest(weights) == old["poseModel"], "Missing pose weights")
    samples, _ = study.source.load()
    heads = study.training(samples["cauca"])
    net = model("multi", [0])
    inputs = public.public_cases(public.annotations(False))
    result = {}
    for key, item in inputs.items():
        original = old["clips"][key]
        require(all(original[k] == (list(v) if k == "reference" and v else v)
                    for k, v in item.items()), "Source record changed")
        poses, raw, scaled = public.extract(key, item["frames"], net)
        require(raw == original["pixelSHA256"] and scaled == original["resizedSHA256"],
                "Shared frame pipeline differs")
        before, sheet = public.render(poses, item["frames"]*50, heads)
        require(json.loads(plan.encode(before)) == original["conditions"] and
                sha256(sheet).hexdigest() == original["diagramSHA256"] ==
                plan.digest(ROOT/"media"/("alert-pose-"+key+".png")), "Public replay differs")
        plan.balance(len(poses))
        result[key] = {}
        for mask, bottom in plan.MASKS.items():
            prior = original["conditions"]["lower" if bottom else "full"]
            result[key][mask] = {str(k): [example(poses, heads, prior, bottom, k, phase)
                                          for phase in range(plan.period(k))] for k in plan.RUNS}
    require(design == plan.plan(), "Protocol changed during replay")
    return dict(schema=1, plan=plan.PIN, prior=plan.digest(PREV),
                scripts={p: plan.digest(ROOT/"research"/p) for p in
                         ("loss_protocol.py", "loss_trials.py", "loss_examples.py")},
                kind="six-public-excerpts-only", omitted="-", clips=result)


if __name__ == "__main__":
    cli = argparse.ArgumentParser(description=__doc__)
    cli.add_argument("destination", type=Path)
    args = cli.parse_args()
    replay = build()
    plan.save(args.destination, replay)
    print(len(replay["clips"]), "existing illustrations reproduced with all sampling schedules.")
