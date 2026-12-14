"""Exploratory, paired clip analysis. No model updates or frame export."""

import json, tempfile, subprocess
from pathlib import Path
import cv2, torch, numpy as np, onnxruntime as ort
from PIL import Image
from locked import ROOT, sha, tensor, manifest
from search import REV, folder
from transformers import AutoModel, AutoProcessor

prompts = [
    "a person lying on the floor",
    "a person standing or walking",
    "a person sitting on a chair",
    "a person lying on a bed",
    "a person bending over to pick something up",
]


def visual(meta, model, proc):
    with tempfile.TemporaryDirectory(dir=ROOT) as tmp:
        path = Path(tmp) / "source.mp4"
        assert meta["url"].startswith("https://raw.githubusercontent.com/ekramalam/")
        subprocess.run(
            [
                "curl",
                "--retry",
                "3",
                "--max-time",
                "120",
                "-fsSL",
                meta["url"],
                "-o",
                str(path),
            ],
            check=True,
        )
        assert sha(path.read_bytes()) == meta["sha256"]
        cap = cv2.VideoCapture(str(path))
        fps = cap.get(cv2.CAP_PROP_FPS)
        assert fps >= 5
        frames = []
        try:
            while cap.grab():
                if (cap.get(1) - 1) / fps + 1e-6 < len(frames) / 5:
                    continue
                ok, im = cap.retrieve()
                assert ok
                frames.append(Image.fromarray(cv2.cvtColor(im, cv2.COLOR_BGR2RGB)))
        finally:
            cap.release()
    margins = []
    for i in range(0, len(frames), 12):
        batch = proc(
            text=prompts,
            images=frames[i : i + 12],
            return_tensors="pt",
            padding="max_length",
            truncation=True,
        )
        with torch.inference_mode():
            scores = model(**batch).logits_per_text
        margins.extend((scores[0] - scores[1:].amax(dim=0)).tolist())
    return margins


def main():
    torch.set_num_threads(4)
    db = json.loads(Path("outputs/drop-eval.json").read_text())
    model = AutoModel.from_pretrained(folder, local_files_only=True).eval()
    proc = AutoProcessor.from_pretrained(folder, local_files_only=True)
    w = (ROOT / "tcn.onnx").read_bytes()
    assert sha(w) == db["tcn"]
    net = ort.InferenceSession(w, providers=["CPUExecutionProvider"])
    rows = []
    for meta, old in zip(db["test"], db["conditions"][0]["predictions"], strict=True):
        row = json.loads((ROOT / (meta["id"] + ".json")).read_text())
        assert manifest([row]) == [meta]
        x, _ = tensor(row)
        valid = x[0, 37].numpy() > 0
        logits = net.run(None, {"pose": x.numpy()})[0][0]
        assert (
            valid.sum() >= 3 and bool(np.sort(logits[valid])[-3:].mean() >= 0) == old[0]
        )
        rgb = visual(meta, model, proc)
        assert len(rgb) == len(logits)
        peak = int(np.argmax(rgb))
        rows.append(
            dict(
                id=meta["id"],
                pose=[float(v) if ok else None for v, ok in zip(logits, valid)],
                rgb=rgb,
                peak=peak,
                combined=old[0] and rgb[peak] > 0,
            )
        )
        print(meta["id"], old[0], round(rgb[peak], 2), flush=True)
    Path("outputs/fusion.json").write_text(
        json.dumps(dict(revision=REV, prompts=prompts, hz=5, rows=rows), indent=1)
        + "\n"
    )


if __name__ == "__main__":
    main()
