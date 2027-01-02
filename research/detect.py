"""Replay or precompute detections for a local video, without storing raw frames."""
import argparse
import ast
import json
import math
from pathlib import Path
import cv2
import numpy as np
import onnxruntime as ort


class Detector:
    def __init__(self, model, classes, threshold):
        options = ort.SessionOptions()
        options.intra_op_num_threads = 4
        self.net = ort.InferenceSession(str(model), options, providers=["CPUExecutionProvider"])
        self.names = ast.literal_eval(self.net.get_modelmeta().custom_metadata_map["names"])
        self.classes = classes
        self.threshold = threshold

    def __call__(self, image):
        h, w = image.shape[:2]
        if not min(h, w):
            raise ValueError("Empty image")
        ratio = 640 / max(h, w)
        sw, sh = round(w*ratio), round(h*ratio)
        x, y = (640-sw)//2, (640-sh)//2
        square = np.full((640, 640, 3), 114, np.uint8)
        square[y:y+sh, x:x+sw] = cv2.resize(image, (sw, sh))
        blob = cv2.dnn.blobFromImage(square, 1/255, swapRB=True)
        output = self.net.run(None, {self.net.get_inputs()[0].name: blob})[0][0]
        if output.ndim != 2:
            raise ValueError(f"Expected detection matrix, got {output.shape}")
        # End-to-end exports contain one row per box, already suppressed.
        if output.shape[1] == 6 and output.shape[0] != len(self.names) + 4:
            result = []
            for a, b, c, d, confidence, label in output:
                if (not np.isfinite([a,b,c,d,confidence,label]).all() or
                        confidence < self.threshold or label not in self.classes or
                        label != int(label) or not 0 <= label < len(self.names)):
                    continue
                if c <= a or d <= b:
                    continue
                box = np.clip([(a-x)/sw,(b-y)/sh,(c-x)/sw,(d-y)/sh],0,1)
                if box[2] > box[0] and box[3] > box[1]:
                    result.append([self.names[int(label)],round(float(confidence),3),
                                   *[round(float(n), 4) for n in box]])
            return result
        if output.shape[0] != len(self.names) + 4:
            raise ValueError(f"Unrecognized detection matrix {output.shape}")
        rows = output.T
        rows = rows[np.isfinite(rows).all(axis=1)]
        labels = rows[:, 4:].argmax(axis=1)
        result = []
        for cls in self.classes:
            candidates = rows[(labels == cls) & (rows[:, 4+cls] >= self.threshold)]
            if not len(candidates):
                continue
            boxes = candidates[:, :4].copy()
            boxes[:, :2] -= boxes[:, 2:]/2
            scores = candidates[:, 4+cls].tolist()
            for i in cv2.dnn.NMSBoxes(boxes.tolist(), scores, self.threshold, .5):
                a,b,c,d = boxes[i]
                corners = np.clip([(a-x)/sw,(b-y)/sh,(a+c-x)/sw,(b+d-y)/sh],0,1)
                result.append([self.names[cls],round(scores[i],3),*corners.round(4).tolist()])
        return result


def main():
    parser = argparse.ArgumentParser(description=__doc__)
    parser.add_argument("video")
    parser.add_argument("model", type=Path)
    parser.add_argument("output", type=Path)
    parser.add_argument("--classes", type=int, nargs="+", required=True)
    parser.add_argument("--threshold", type=float, default=.35)
    parser.add_argument("--hz", type=float, default=5)
    args = parser.parse_args()
    detect = Detector(args.model, args.classes, args.threshold)
    video = cv2.VideoCapture(args.video)
    fps = video.get(cv2.CAP_PROP_FPS)
    if not math.isfinite(fps) or not 0 < args.hz <= fps:
        parser.error("Check video or sample rate")
    samples = []
    index = 0
    while video.grab():
        if index >= round(len(samples)*fps/args.hz):
            ok, image = video.retrieve()
            if not ok:
                raise ValueError("Decode failed")
            samples.append([round(index/fps,4),detect(image)])
        index += 1
    video.release()
    if not samples:
        raise ValueError("No frames")
    args.output.write_text(json.dumps(samples, separators=(",",":"),allow_nan=False))
    print(args.video, len(samples), sum(bool(row[1]) for row in samples), "positive samples")


if __name__ == "__main__":
    main()
