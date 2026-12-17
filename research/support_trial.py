"""Replay a single detector and camera. Keep aggregate counts and digests only."""
import argparse
from hashlib import sha256
from importlib.metadata import version
import json
import os
import platform
import subprocess
import sys

if __package__:
    from . import support_sample as src, support_stats as stats, tiles_crosscheck as bridge
else:
    import support_sample as src, support_stats as stats, tiles_crosscheck as bridge

data, check = src.data, src.check
plan = src.campus.PIN
FILES = ("tiles-bounds.js", "tiles-fusion.js", "research/support_bridge.cjs",
         "research/support_sample.py", "research/support_stats.py", "research/support_trial.py",
         "research/support_campus.py", "research/tiles_crosscheck.py", "research/tiles_report.py",
         "research/campus_source.py", "research/scene_scan.py", "research/aerial_inputs.py")


def pins():
    return {**{k: data.digest((data.ROOT/k).read_bytes()) for k in FILES},
            **{"research/"+k: v for k, v in bridge.report.trial.pins().items()}}


def filename(repeat, cam, model):
    check(repeat in ("first", "second") and cam in src.CAMS and model in data.MODELS, "Incorrect run")
    return src.WORK/f"{repeat}-{cam}-{model}.json"


def ask(stream, w, h, arrays):
    message = dict(width=w, height=h, boxes=[a.tolist() for a in arrays])
    stream.stdin.write(data.encode(message))
    stream.stdin.flush()
    line = stream.stdout.readline(2**20)
    check(line.endswith(b"\n"), "Missing or oversized JS message")
    return json.loads(line)


def replay(repeat, cam, model):
    from time import perf_counter
    started = perf_counter()
    file = filename(repeat, cam, model)
    src.old.local.workspace("support", create=True)
    check(file.resolve() == file and not file.exists() and not file.is_symlink(), "Output already exists")
    if repeat == "second":
        initial = bridge.report.read(filename("first", cam, model))
    manifest = pins()
    environment = bridge.report.trial.PACKAGES
    check(all(version(k) == v for k, v in environment.items()), "Different Python wheels")
    data.inputs("sources")
    command = ["node", str(data.ROOT/"research"/"support_bridge.cjs"), "--pipe"]
    node = subprocess.check_output(["node", "-v"], text=True).strip()
    session, fuse = bridge.detect.Session(model), bridge.detect.Fusion()
    tallies = stats.Tally()
    source, proposals, proofhash = {}, sha256(), sha256()
    trigger = None
    seen = 0
    with subprocess.Popen(command, stdin=subprocess.PIPE, stdout=subprocess.PIPE,
                          env={"PATH": os.environ["PATH"]}) as stream:
        try:
            for sec, bgr, refs in src.samples(cam, source):
                h, w = bgr.shape[:2]
                regions = bridge.detect.views(w, h)
                arrays, gains = zip(*(session.run(bgr, item) for item in regions))
                for a in arrays:
                    proposals.update(len(a).to_bytes(4, "little"))
                    proposals.update(a.astype("<f8", copy=False).tobytes())
                    seen += len(a)
                cpu = bridge.evaluate(w, h, regions, arrays, gains, fuse)
                proof = ask(stream, w, h, arrays)
                stats.validate(refs, cpu, proof)
                proofhash.update(data.encode(proof))
                tallies.update(refs, proof)
                if cam == "G424" and sec == 113:
                    anchor = stats.Tally()
                    anchor.update(refs, proof)
                    trigger = anchor.record()
                    if model == "scale":
                        example = src.campus.design()["trigger"]
                        top = proof["trace"]["F3"][0]
                        check(top["row"][0] == example["rankScore"] and top["cover"] == 0 and
                              top["support"] == example["support"] and
                              top["probability"] == example["maxInputScore"], "Trigger differs")
                if (sec+1) % 100 == 0:
                    print(repeat, cam, model, sec+1, round(perf_counter()-started, 2), "s", flush=True)
        finally:
            stream.stdin.close()
            check(stream.wait(20) == 0, "JS bridge failed")
    check(tallies.seconds == source["seconds"] and manifest == pins(), "Run configuration changed")
    record = dict(schema=1, camera=cam, model=model, plan=plan, code=manifest, node=node,
                  environment=environment, python=platform.python_version(), source=source,
                  proof=dict(calls=tallies.seconds*5, count=seen, candidates=proposals.hexdigest(),
                             outputs=proofhash.hexdigest(), verified=session.checked),
                  table=tallies.record(), trigger=trigger)
    if repeat == "second":
        check(record == initial, "Rerun changed. Review before releasing.")
    src.old.local.save(file, data.encode(record))
    print("Verified", repeat, cam, model, data.digest(data.encode(record)), flush=True)


if __name__ == "__main__":
    p = argparse.ArgumentParser(description=__doc__)
    p.add_argument("repeat", choices=("first", "second"))
    p.add_argument("camera", choices=src.CAMS)
    p.add_argument("model", choices=data.MODELS)
    args = p.parse_args()
    sys.addaudithook(bridge.report.trial.reject)
    replay(args.repeat, args.camera, args.model)
