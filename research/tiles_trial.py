"""Run one tile trial on local, verified files. Keep only counts and digests."""
import argparse
from importlib.metadata import version
import platform
import statistics
import sys
from time import perf_counter_ns
import warnings

if __package__:
    from . import tiles_inputs as data, tiles_detector as detect, tiles_score as score
else:
    import tiles_inputs as data, tiles_detector as detect, tiles_score as score

check = data.check
SOURCES = ("tiles_inputs.py", "tiles_detector.py", "tiles_score.py", "tiles_trial.py",
           "bands_inputs.py", "bands_methods.py", "tracker_rules.py")
PACKAGES = {**score.links.VERSIONS, "onnx": "1.19.1", "pandas": "3.1.2", "av": "19.1.0"}


def pins():
    return {k: data.digest((data.ROOT/"research"/k).read_bytes()) for k in SOURCES}


def reject(event, _args):
    if event.startswith("socket.") and event != "socket.__new__":
        raise PermissionError("Local tile experiment only")


def dest(repeat, cam, model):
    check(repeat in ("first", "second") and cam in data.CAMERAS and model in data.MODELS,
          "Unknown run")
    return data.WORK/"runs"/f"{repeat}-{cam}-{model}.json"


def summarize(values):
    x = sorted(values)
    check(x and min(x) > 0, "Timing failure")
    return {"n": len(x), "medianNS": round(statistics.median(x)),
            "p95NS": x[(95*len(x)-1)//100], "sumNS": sum(x)}


def trial(repeat, cam, model):
    sys.addaudithook(reject)
    warnings.simplefilter("error", RuntimeWarning)
    result = dest(repeat, cam, model)
    check(result.resolve() == result and not result.exists() and not result.is_symlink(),
          "Use a new result file")
    result.parent.mkdir(mode=0o700, parents=True, exist_ok=True)
    check(all(version(k) == v for k, v in PACKAGES.items()), "Check locked wheels")
    count = data.plan()["data"]["streams"][cam]
    src = pins()
    data.inputs("sources")
    run = score.links.factory()
    net = detect.Detector(model)
    start = perf_counter_ns()
    cache = {}
    for n, bgr in data.pictures(cam):
        cache[n] = net.frame(bgr, n)
        if len(cache) % 100 == 0:
            print(repeat, cam, model, len(cache), "of 900", round((perf_counter_ns()-start)/1e9, 2),
                  "s", flush=True)
    detect_ns = perf_counter_ns()-start
    check(len(cache) == 900 and set(cache) == set(range(0, 9000, 10)), "Frame selection changed")
    check(model != "scale" or net.session.checked > 0, "No selected outputs to verify")
    refs = data.references(cam)
    counts = score.coverage(refs, cache, (count["width"], count["height"]))
    motion_start = perf_counter_ns()
    motion = score.association(refs, cache, run)
    motion_ns = perf_counter_ns()-motion_start
    check(src == pins(), "Code changed during the trial")
    body = dict(schema=1, plan=data.PIN, code=src, packages=PACKAGES, camera=cam,
                model=model, evidence=net.proof(), coverage=counts, motion=motion)
    record = dict(body=body, machine=[platform.system(), platform.machine(), platform.python_version()],
                  cost=dict(totalDetectionNS=detect_ns, associationNS=motion_ns,
                            sections={key: summarize(y) for key, y in net.ns.items()}))
    if repeat == "second":
        baseline = dest("first", cam, model)
        if baseline.exists():
            import json
            check(baseline.resolve() == baseline and body == json.loads(baseline.read_bytes())["body"],
                  "Repetition changed. Retain the first result and investigate.")
    with result.open("xb") as f:
        f.write(data.encode(record))
    print("Verified", repeat, cam, model, data.digest(data.encode(body)), flush=True)


if __name__ == "__main__":
    p = argparse.ArgumentParser(description=__doc__)
    p.add_argument("repeat", choices=["first", "second"])
    p.add_argument("camera", choices=data.CAMERAS)
    p.add_argument("model", choices=data.MODELS)
    args = p.parse_args()
    trial(args.repeat, args.camera, args.model)
