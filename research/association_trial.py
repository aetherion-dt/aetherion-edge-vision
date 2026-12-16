"""Compare one open-source tracker package and the local browser rule.

A one-second input is shared by all methods. Every method is reset before
processing another window. No predicted position or identity is written out.
"""
import argparse
from contextlib import contextmanager
from importlib.metadata import version
import json
import platform
import subprocess
import sys
import warnings

if __package__:
    from . import second_trial as prior, verify_seconds as saved, tracker_rules as rules
else:
    import second_trial as prior
    import verify_seconds as saved
    import tracker_rules as rules

check, sha, ROOT, local = prior.check, prior.sha, prior.ROOT, prior.local
PLAN = ROOT / "research/association-plan.json"
NODE = ROOT / "research/tracker-native.cjs"
DIGEST = "ee18b3ffab65ea030ecdc39ac26770278e816908538b61c72bbf44b070c34f68"
VERSIONS = dict(numpy="2.2.6", supervision="0.33.4", scipy="1.18.1",
                onnxruntime="1.32.0", trackers="2.7.1", opencv="4.12.0.88")


def prerequisites():
    raw = PLAN.read_bytes()
    check(sha(raw) == DIGEST, "Changed protocol")
    plan = json.loads(raw)
    check(plan["previous"]["sha256"] == prior.EXPECTED and plan["options"] == rules.OPTIONS and
          tuple(plan["implementations"]["names"]) == rules.EXTERNAL and
          tuple(plan["fields"]) == rules.FIELDS and tuple(plan["starts"]) == rules.STARTS,
          "Association rules differ from the plan")
    report = saved.derive()
    check(saved.encoded(report) == saved.REPORT.read_bytes(), "Changed prior scores")
    return report


def pins():
    paths = [PLAN, NODE, saved.REPORT, ROOT / "research/tracker_rules.py",
             ROOT / "research/association_trial.py", ROOT / "research/one-second-runs.json"]
    return dict(prior.sources(), **{p.relative_to(ROOT).as_posix(): sha(p.read_bytes()) for p in paths})


@contextmanager
def native():
    with subprocess.Popen(["node", str(NODE)], stdin=subprocess.PIPE, stdout=subprocess.PIPE,
                          text=True, encoding="utf-8") as node:
        def measure(window):
            node.stdin.write(json.dumps(window, separators=(",", ":"), allow_nan=False)+"\n")
            node.stdin.flush()
            reply = node.stdout.readline(4096)
            check(reply.endswith("\n"), "Missing local counts")
            return json.loads(reply)
        try:
            yield measure
            node.stdin.close()
            check(not node.stdout.read(1) and node.wait(timeout=15) == 0, "Local run failed")
        finally:
            if node.poll() is None:
                node.kill()


def evaluate(window, reference, associate):
    rules.verify_window(window)
    current = reference(window)
    results = []
    for j, start in enumerate(rules.STARTS):
        series = []
        for dropped in range(5):
            cells = [current[j][dropped]]
            for method in rules.EXTERNAL:
                a, b = associate(window["frames"], method, dropped, start)
                cells.append(rules.count(window, a, b))
            series.append(cells)
        results.append(series)
    return results


def source_windows(name, analyze):
    """Replay the fixed detection inputs. Check every decoded image against the prior run."""
    import numpy as np
    import cv2
    cv2.setNumThreads(0)
    cv2.ocl.setUseOpenCL(False)
    check(cv2.getNumThreads() == 1, "Expected a single OpenCV thread")
    report = prior.prereq()
    root = local.workspace(name)
    example = json.loads(saved.RAW.read_bytes())
    meta = prior.source.pinned()
    check(prior.source.load(name, meta) == {
        k: v["sha256"] for k, v in meta["videos"].items()}, "Changed source")
    labels = prior.source.annotations(root)
    refs = prior.frames.verified(name)[1]
    engines = {spec["id"]: prior.pilot.baseline.Detector(
        spec, prior.pilot.baseline.model_path(spec)) for spec in local.PLAN["models"]}
    for cam in prior.CAMERAS:
        selected = next(v for v in example["cameras"] if v["camera"] == cam)
        path = root / prior.source.filename(cam)
        video = meta["videos"][str(cam)]
        plan = prior.schedule(path, video)
        check(plan == selected["timing"], "Different timestamp choices")
        groups = prior.groups(labels, cam, refs[cam])
        series = {(mid, v): [] for mid in prior.MODELS for v in prior.VIEWS}
        for i, bgr in enumerate(prior.streamed(path, plan, video)):
            check(sha(bgr) == selected["bgrSHA256"][i], "Decoded image changed")
            pixels = np.frombuffer(bgr, dtype=np.uint8).reshape((1080, 1920, 3))
            for (mid, view), samples in series.items():
                items = engines[mid].predict(pixels, view)[0]
                samples.append([[float(score), *map(float, box)] for score, box in items])
            if i % 10 == 0:
                print("Camera", cam, "sample", i+1, "of", prior.TICKS, flush=True)
        for (mid, view), seq in series.items():
            fixed = next(r["samples"] for r in report["frames"] if r["model"] == mid)
            by_camera = [frame for frame in fixed if frame["camera"] == cam]
            counts = prior.measure_block(seq, refs[cam], groups, by_camera,
                                         prior.VIEWS.index(view), analyze)
            yield dict(camera=cam, model=mid, layout=view, windows=counts)
        del series, groups


def reject_network(event, _args):
    if event in ("socket.connect", "socket.bind", "socket.sendto", "socket.getaddrinfo"):
        raise PermissionError("This experiment uses local inputs only")


def trial(name):
    warnings.simplefilter("error", RuntimeWarning)
    sys.addaudithook(reject_network)
    prerequisites()
    path = local.workspace(name) / "association-runs.json"
    check(not path.exists(), "Choose a new run directory")
    versions = {k: version("opencv-python" if k == "opencv" else k) for k in VERSIONS}
    check(versions == VERSIONS, "Use the specified package versions")
    import numpy
    versions.update(python=platform.python_version(), system=platform.system(), arch=platform.machine(),
                    blas=numpy.__config__.CONFIG["Build Dependencies"]["blas"]["name"],
                    node=subprocess.check_output(["node", "-v"], timeout=25).decode().strip())
    signatures = pins()
    runner = rules.factory()
    with native() as reference:
        records = list(source_windows(name, lambda x: evaluate(x, reference, runner)))
    check(pins() == signatures, "Source changed during measurement")
    output = dict(schema=1, versions=versions, planSHA256=DIGEST, sourceSHA256=signatures,
                  fields=rules.FIELDS, policies=rules.POLICIES, starts=rules.STARTS, runs=records)
    local.save(path, (json.dumps(output, separators=(",", ":"), allow_nan=False)+"\n").encode())
    print("Stored counts for 252 one-second inputs without positions or links")


if __name__ == "__main__":
    parser = argparse.ArgumentParser(description=__doc__)
    parser.add_argument("--run", required=True, metavar="NAME")
    try:
        trial(parser.parse_args().run)
    except (RuntimeWarning, AssertionError, ValueError, OSError, TypeError,
            LookupError, ImportError, subprocess.SubprocessError) as error:
        sys.exit(str(error))
