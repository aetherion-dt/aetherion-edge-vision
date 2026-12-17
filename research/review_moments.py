"""Prepare four public, hand-selected review examples. No user recordings.

Run from the project root after preparing the offline cache including fire.onnx.
A normal run verifies the stored examples. --write requires a new output path.
"""
import argparse
from hashlib import sha256
import json
from pathlib import Path

ROOT = Path(__file__).resolve().parents[1]
DEST = ROOT / "outputs/review-moments.json"
FPS = 20
CLIPS = ("bridge", "windsor", "tipper", "backward")
MEDIA = ("media/focus/bridge.mp4",) + tuple("media/" + k + ".mp4" for k in CLIPS[1:])
SOURCES = MEDIA + (
    "browser-models.json", "media/focus-sources.json", "media/alert-pose-backward.png",
    "media/roads.json", "media/scenes.json", "media/fire-distance.json",
    "outputs/focus-examples.json", "outputs/alert-playback.json",
    "outputs/truck-reference.json", "outputs/home-compare.json",
    "research/detect.py", "research/fire_distance.py", "research/review_moments.py",
)


def require(ok):
    if not ok:
        raise ValueError("Unexpected input for the public event viewer")


def digest(path):
    p = ROOT / path
    require(p.resolve() == p and p.is_file())
    return sha256(p.read_bytes()).hexdigest()


def read(path):
    return json.loads((ROOT / path).read_bytes())


def relative(box, width, height):
    return [round(x / span, 8) for x, span in zip(box, (width, height) * 2, strict=True)]


def intersection(a, b):
    def area(box):
        return max(0, box[2] - box[0]) * max(0, box[3] - box[1])
    both = area([max(a[0], b[0]), max(a[1], b[1]), min(a[2], b[2]), min(a[3], b[3])])
    return both / (area(a) + area(b) - both)


def truck():
    d = read("outputs/truck-reference.json")
    sequence = read("outputs/home-compare.json")["tipper"]["frames"]
    require(d["fps"] == FPS and d["clip"] == "tipper")
    target = 112
    rect = next(box[1:] for box in d["boxes"] if box[0] == target)
    ref = relative(rect, *d["size"])
    models = []
    for group in sequence[target // d["stride"]]:
        candidates = [(intersection(b, ref), confidence, b)
                      for name, confidence, *b in group
                      if name == d["class"] and confidence >= d["cutoff"]]
        best, conf, box = max(candidates)
        models.append(dict(box=box, score=conf, iou=round(best, 8)))
    require(len(models) == 2 and models[0]["iou"] > .50 and .49 < models[1]["iou"] < .50)
    return dict(frame=target, models=models, reference=ref)


def bridge():
    frames = read("outputs/focus-examples.json")["examples"]["bridge"]
    rows = []
    for second in (9, 6):
        frame = frames[second]
        require(frame["second"] == second)
        signals = frame["models"]["newppe"]
        before, after = (signals[key]["evidence"] for key in ("full", "focus"))
        require(all(pair == [None, None] for pair in before))
        n = sum(a is not None and b is None for a, b in after)
        require(n == (2 if second == 9 else 0) and all(b is None for _, b in after))
        require((after[0][0] is not None) == (second == 9))
        rows.append(dict(frame=second * FPS, proposals=len(frame["slots"]), signals=n))
    return rows


def parking():
    import cv2
    from detect import Detector
    from fire_distance import TRUTH
    weights = "work/offline/fire.onnx"
    require(digest(weights) == read("browser-models.json")["fire"][1])
    net = Detector(ROOT / weights, [0], .1)
    cap = cv2.VideoCapture(str(ROOT / MEDIA[1]))
    require(cap.get(cv2.CAP_PROP_FPS) == FPS)
    selected = []
    try:
        for n in range(8 * FPS):
            require(cap.grab())
            if n not in (4 * FPS, 7 * FPS):
                continue
            ok, frame = cap.retrieve()
            require(ok and frame.shape == (540, 960, 3))
            ref = relative(TRUTH["windsor"][n // FPS], 240, 135)
            boxes = [dict(score=round(score, 3), box=box, iou=round(intersection(ref, box), 8))
                     for _, score, *box in net(frame)]
            require(boxes and any(b["iou"] >= .50 for b in boxes))
            selected.append(dict(frame=n, boxes=boxes, reference=ref))
    finally:
        cap.release()
    require(any(b["score"] >= .25 and b["iou"] >= .5 for b in selected[0]["boxes"]))
    require(not any(b["score"] >= .25 and b["iou"] >= .5 for b in selected[1]["boxes"]))
    return selected


def pose():
    data = read("outputs/alert-playback.json")
    clip = data["clips"]["backward"]
    require(clip["sha256"] == digest(MEDIA[3]))
    require(clip["diagramSHA256"] == digest("media/alert-pose-backward.png"))
    first = {k: clip["conditions"]["full"][k]["alerts"][0][0] for k in ("trend", "instant")}
    require(first == {"trend": 3800, "instant": 4200} and data["fps"] == FPS and data["stepMS"] == 200)
    return dict(frame=first["trend"] * FPS // 1000, startsMS=first, tile=data["tile"])


def render():
    return dict(schema=1, fps=FPS, kind="precomputed-public-examples", holdout=False,
                inputs={path: digest(path) for path in SOURCES},
                bridge=bridge(), windsor=parking(), tipper=truck(), backward=pose())


if __name__ == "__main__":
    parser = argparse.ArgumentParser(description=__doc__)
    parser.add_argument("--write", action="store_true")
    args = parser.parse_args()
    data = render()
    if args.write:
        with DEST.open("x", encoding="utf-8") as f:
            f.write(json.dumps(data, ensure_ascii=False, allow_nan=False, indent=2) + "\n")
    else:
        require(read(DEST) == data)
    print("Verified four public moments and their inputs.")
