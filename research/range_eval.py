"""COCO pilot plus synchronized public clips. Scores refer to COCO boxes only."""

import json
from time import perf_counter
from hashlib import sha256
from pathlib import Path
import numpy as np
import cv2
import onnxruntime as ort
from distant import distant, photo, CACHE
from model_duel import Detector, download, MODELS, iou


def model(key):
    path, digest = MODELS[key]
    loc = download(
        "https://huggingface.co/" + path,
        (
            Path("work/next")
            if key in ("dfine", "int8")
            else Path("work/v1")
            if key == "rf"
            else CACHE
        )
        / (key + ".onnx"),
        digest,
    )
    if key not in ("dfine", "int8", "rf"):
        return Detector(loc, [0], 0.1)
    opts = ort.SessionOptions()
    opts.intra_op_num_threads = 4
    net = ort.InferenceSession(str(loc), opts, providers=["CPUExecutionProvider"])

    def detect(im):
        side, person = (384, 1) if key == "rf" else (640, 0)
        x = cv2.dnn.blobFromImage(im, 1 / 255, (side, side), swapRB=True)
        scores, rects = net.run(["logits", "pred_boxes"], {"pixel_values": x})
        out = []
        for logits, (cx, cy, w, h) in zip(scores[0], rects[0]):
            p = 1 / (1 + np.exp(-logits[person]))
            if p >= 0.1 and logits.argmax() == person:
                out.append(
                    [
                        "person",
                        round(float(p), 3),
                        *np.clip(
                            [cx - w / 2, cy - h / 2, cx + w / 2, cy + h / 2], 0, 1
                        ).tolist(),
                    ]
                )
        return out

    return detect


def zoom(net, im):
    base = net(im)
    seeds = [
        ((l + r) / 2, (t + b) / 2)
        for _, p, l, t, r, b in base
        if (r - l) * (b - t) < 0.035
    ]
    if not seeds:
        return base, None
    cx, cy = max(
        seeds,
        key=lambda s: sum(
            abs(s[0] - x) < 0.23 and abs(s[1] - y) < 0.23 for x, y in seeds
        ),
    )
    h, w = im.shape[:2]
    x, y = int(np.clip(cx - 0.25, 0, 0.5) * w), int(np.clip(cy - 0.25, 0, 0.5) * h)
    sw, sh = w // 2, h // 2
    for k, p, l, t, r, b in net(im[y : y + sh, x : x + sw]):
        if min(l, t, 1 - r, 1 - b) < 0.015 or p < 0.35:
            continue
        rect = [(x + sw * l) / w, (y + sh * t) / h, (x + sw * r) / w, (y + sh * b) / h]
        if not any(iou(rect, a[2:]) > 0.45 for a in base if a[1] >= 0.35):
            base.append([k, p, *rect])
    return base, [x / w, y / h, sw / w, sh / h]


def count(pred, im, anns):
    w, h = im["width"], im["height"]
    rest = [
        ([x / w, y / h, (x + b) / w, (y + d) / h], b * d < 1024)
        for x, y, b, d in (a["bbox"] for a in anns)
    ]
    tp = fp = small = 0
    for _, p, *box in sorted(pred, key=lambda z: -z[1]):
        if p < 0.35:
            continue
        score, i = max(
            ((iou(box, b), i) for i, (b, _) in enumerate(rest)), default=(0, None)
        )
        if score < 0.5:
            fp += 1
        else:
            tp += 1
            small += int(rest.pop(i)[1])
    return [tp, fp, len(rest), small, sum(int(s) for _, s in rest)]


def run():
    nets = [model(k) for k in ["vehicle", "newcar", "dfine", "rf"]]

    def predict(im, idx):
        pairs = [None] * 6
        for j in range(6):
            i = (idx + j) % 6
            start = perf_counter()
            boxes, crop = (
                zoom(nets[1 if i == 3 else 3], im)
                if i in (3, 5)
                else (nets[3 if i == 4 else i](im), None)
            )
            pairs[i] = dict(
                ms=round(1000 * (perf_counter() - start), 2), boxes=boxes, crop=crop
            )
        return pairs

    samples = []
    for j, entry in enumerate(distant()):
        im, anns = entry
        path = photo(entry)
        image = cv2.imread(str(path))
        if not j:
            for i in range(6):
                predict(image, i)
        results = predict(image, j)
        samples.append(
            dict(
                id=im["id"],
                sha256=sha256(path.read_bytes()).hexdigest(),
                scores=[count(p["boxes"], im, anns) for p in results],
                ms=[p["ms"] for p in results],
                zoom=results[3]["crop"] is not None,
            )
        )
    print(np.sum([s["scores"] for s in samples], axis=0), flush=True)
    clips = {}
    for k in ["works", "hall", "crowd", "crossing", "parking", "site"]:
        cap = cv2.VideoCapture("media/" + k + ".mp4")
        assert cap.get(5) == 20
        rows = []
        while cap.grab():
            f = int(cap.get(1)) - 1
            if f % 4:
                continue
            ok, img = cap.retrieve()
            assert ok
            pairs = predict(img, len(rows))
            for result in pairs:
                result["boxes"] = [
                    [p, *[round(v, 4) for v in rect]]
                    for _, p, *rect in result["boxes"]
                    if p >= 0.35
                ]
            rows.append(dict(t=f / 20, pairs=pairs))
        cap.release()
        clips[k] = rows
        print(k, len(rows), flush=True)
    Path("outputs/range.json").write_text(
        json.dumps(
            dict(
                models=[
                    "YOLO11n",
                    "YOLO26n",
                    "D-FINE Nano",
                    "YOLO26n + ROI",
                    "RF-DETR Nano",
                    "RF-DETR + ROI",
                ],
                samples=samples,
                clips=clips,
            ),
            separators=(",", ":"),
        )
        + "\n"
    )


if __name__ == "__main__":
    run()
