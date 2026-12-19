"""Run from repo root with python research/steam_pair.py BERYL.webm SMOKE.onnx
Use the original Beryl file linked below and the smoke weight in browser-models.json.
Outputs a descriptive pair of selected examples, never an accuracy estimate.
"""
import hashlib
import json
import sys
from pathlib import Path

import cv2
import onnxruntime as ort

from edge_probe import prepare

SOURCE = "https://commons.wikimedia.org/wiki/File:Beryl_spring_20190715_135607_VID.webm"
BERYL_SHA = "db524476faa4fcbc42d85efb6df2fe41e534ee4da87aa08bfb29a041f1c7d3cf"


def digest(path):
    with open(path, "rb") as stream:
        return hashlib.file_digest(stream, "sha256").hexdigest()


def evaluate(session, path, fps, credit):
    cap = cv2.VideoCapture(str(path))
    samples = []
    flagged = 0
    try:
        if abs(cap.get(cv2.CAP_PROP_FPS) - fps) > 0.001:
            raise ValueError("Unexpected frame rate")
        for frame in range(8 * fps):
            if not cap.grab():
                raise ValueError("Clip too short")
            if frame % (fps // 5):
                continue
            ok, image = cap.retrieve()
            if not ok or image.shape[0] * 16 != image.shape[1] * 9:
                raise ValueError("Expected a decoded 16:9 frame")
            out = session.run(None, {session.get_inputs()[0].name: prepare(image)})[0]
            scores = out[0, 5]
            flagged += int(float(scores.max()) >= 0.1)
            samples.append(round(float(scores.max()), 6))
    finally:
        cap.release()
    return {"credit": credit, "sha256": digest(path), "fps": fps,
            "flagged": flagged, "scores": samples}


def main(beryl, model):
    url, checksum = json.loads(Path("browser-models.json").read_text())["smoke"]
    if digest(model) != checksum or digest(beryl) != BERYL_SHA:
        raise ValueError("Source or model checksum mismatch")
    session = ort.InferenceSession(model, providers=["CPUExecutionProvider"])
    report = {
        "scope": "Two selected examples. Counts of correlated frames, not events or accuracy.",
        "sampling": "First 8 s at 5 Hz, starting at 0. Smoke class max >= 0.10.",
        "model": url, "sha256": checksum, "opencv": cv2.__version__, "ort": ort.__version__,
        "steam": evaluate(session, beryl, 30, "G. Edward Johnson, CC BY 3.0, " + SOURCE),
        "fire": evaluate(session, "media/facade.mp4", 20,
                         "Local Black Biz, CC BY 3.0, see media/SOURCES.md (facade)"),
    }
    print(json.dumps(report, indent=2))


if __name__ == "__main__":
    main(*sys.argv[1:])
