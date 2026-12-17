"""Recompute scale-aware cluster evidence on the three released stills only."""
import argparse
import os
import subprocess
import sys

if __package__:
    from . import tiles_frames as demo, support_trial as run
else:
    import tiles_frames as demo, support_trial as run

check, data, report = demo.check, demo.data, demo.report
FILE = data.ROOT/"outputs"/"tiles-clusters.json"


def generate():
    import cv2
    source = report.read(demo.TABLE)
    demo.verify(source)
    result = dict(examples=data.digest(data.encode(source)), code=run.pins(), plan=run.plan, cases={})
    nets = {key: demo.detect.Session(key) for key in data.MODELS}
    command = ["node", str(data.ROOT/"research"/"support_bridge.cjs"), "--pipe"]
    with subprocess.Popen(command, stdin=subprocess.PIPE, stdout=subprocess.PIPE,
                          env={"PATH": os.environ["PATH"]}) as stream:
        try:
            for camera, item in source["frames"].items():
                image = cv2.imread(str(demo.name(camera)))
                h, w = image.shape[:2]
                labels = [data.Reference(box, False, None) for box in item["boxes"]]
                result["cases"][camera] = {}
                for key, net in nets.items():
                    arrays = [net.run(image, area)[0] for area in demo.detect.views(w, h)]
                    proof = run.ask(stream, w, h, arrays)
                    run.stats.validate(labels, item["rankings"][key], proof)
                    result["cases"][camera][key] = proof["trace"]["F3"]
        finally:
            stream.stdin.close()
            check(stream.wait(15) == 0, "Bridge failed")
    return result


def verify(doc):
    report.keys(doc, ("examples", "code", "plan", "cases"))
    check(doc["examples"] == data.digest(demo.TABLE.read_bytes()) and
          doc["plan"] == run.plan and doc["code"] == run.pins(), "Different implementation")
    report.keys(doc["cases"], data.CAMERAS)
    frames = report.read(demo.TABLE)["frames"]
    for camera, sample in doc["cases"].items():
        report.keys(sample, data.MODELS)
        for key, trace in sample.items():
            old = frames[camera]["rankings"][key]["F3"]
            check(len(old) == min(len(trace), 24) and len(trace) <= 500, "Changed candidate limit")
            for i, value in enumerate(trace):
                report.keys(value, ("sigma", "cover", "support", "numerator", "probability", "row"))
                scores = run.stats.scores(value)
                row = value["row"]
                check(len(row) == 5 and data.valid(row[1:]) and scores["F3"] == row[0] and
                      (i == 0 or trace[i-1]["row"][0] >= row[0]), "Bad rank")
                if i < 24:
                    check(abs(row[0]-old[i][0]) <= 1e-9 and
                          all(abs(a-b) <= 1e-6 for a, b in zip(row[1:], old[i][1:])), "Changed cluster")


if __name__ == "__main__":
    p = argparse.ArgumentParser(description=__doc__)
    g = p.add_mutually_exclusive_group()
    g.add_argument("--write", action="store_true")
    g.add_argument("--replay", action="store_true")
    args = p.parse_args()
    sys.addaudithook(report.trial.reject)
    if args.write:
        study = generate()
        verify(study)
        with FILE.open("xb") as f:
            f.write(data.encode(study))
    released = report.read(FILE)
    verify(released)
    if args.replay:
        check(released == generate(), "Rerun changed")
    print("Verified cluster data for three stills", data.digest(data.encode(released)))
