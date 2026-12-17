"""Rebuild the precomputed public example frames, never the validation data.

Only reads the three credited examples. Pixel coordinates belong to
already public photographs or the credited excerpt. No identities.
"""
import argparse
import json
from pathlib import Path

if __package__:
    from . import focus_media as media, focus_trial as trial
else:
    import focus_media as media
    import focus_trial as trial

DEST = media.ROOT/"outputs/focus-examples.json"


def frames(source):
    import cv2
    path = str(media.ROOT/source["path"])
    if not source["seconds"]:
        img = cv2.imread(path, cv2.IMREAD_COLOR | cv2.IMREAD_IGNORE_ORIENTATION)
        trial.check(img is not None, "Unavailable still")
        yield 0, img
        return
    cap = cv2.VideoCapture(path, cv2.CAP_FFMPEG)
    try:
        fps = source["fps"]
        trial.check(cap.isOpened() and cap.get(cv2.CAP_PROP_FPS) == fps, "Frame rate changed")
        for i in range(source["seconds"]*fps):
            trial.check(cap.grab(), "Missing video frame")
            if i % fps == 0:
                ok, image = cap.retrieve()
                trial.check(ok, "Frame decoding failed")
                yield i // fps, image
        trial.check(not cap.grab(), "Excerpt too long")
    finally:
        cap.release()


def example(image, second, models):
    core = trial.core
    h, w = image.shape[:2]
    slots, overflow = core.retain(models["scale"].predict(image, "squares")[0])
    methods = {key: {v: trial.infer(models[key], image, v, slots) for v in core.VIEWS}
               for key in trial.METHODS}
    return dict(second=second, width=w, height=h, slots=slots, overflow=overflow, models=methods)


def build(weights):
    import cv2
    cv2.setNumThreads(1)
    cv2.ocl.setUseOpenCL(False)
    sources = media.manifest()
    media.verify(sources)
    trial.check(trial.file_hash(trial.PLAN_FILE) == trial.HASH, "Different model settings")
    detectors = trial.models(weights)
    entries = {}
    for item in sources["sources"]:
        examples = []
        for second, image in frames(item):
            trial.check(tuple(image.shape) == (item["height"], item["width"], 3), "Wrong size")
            examples.append(example(image, second, detectors))
        entries[item["key"]] = examples
    return dict(schema=1, mode="precomputed", sampleHz=1, sources=media.PIN, plan=trial.HASH,
                code=trial.signatures(), generator=trial.file_hash(Path(__file__)), examples=entries)


if __name__ == "__main__":
    cli = argparse.ArgumentParser(description=__doc__)
    cli.add_argument("--rf", type=Path, default=media.ROOT/"work/focus-models")
    cli.add_argument("--write", action="store_true", help="Create the first example file")
    options = cli.parse_args()
    obj = build(options.rf)
    if options.write:
        with DEST.open("x", encoding="utf-8") as f:
            f.write(json.dumps(obj, allow_nan=False, separators=(",", ":"))+"\n")
    else:
        trial.check(json.loads(json.dumps(obj, allow_nan=False)) == json.loads(DEST.read_bytes()), "Playback differs from local predictions")
        print("Verified 14 public samples against local CPU inference.")
