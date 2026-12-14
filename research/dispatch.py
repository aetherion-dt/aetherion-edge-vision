"""Detection counts on unlabeled clips. Not an accuracy benchmark."""

import json, hashlib
from pathlib import Path
import cv2
from range_eval import model, zoom
from detect import Detector
from compare_data import CACHE, download


def main():
    path, digest = json.loads(Path("browser-models.json").read_text())["vehicle"]
    net = Detector(
        download("https://huggingface.co/" + path, CACHE / "vehicle.onnx", digest),
        [0, 2, 3, 5, 7],
        0.35,
    )
    rf = model("rf")
    data = {}
    for name, meta in json.loads(Path("media/dispatch.json").read_text()).items():
        clip = Path("media", name + ".mp4")
        assert hashlib.sha256(clip.read_bytes()).hexdigest() == meta["sha256"]
        cap = cv2.VideoCapture(str(clip))
        assert cap.get(cv2.CAP_PROP_FPS) == 20
        rows = []
        while cap.grab():
            if (int(cap.get(1)) - 1) % 4:
                continue
            ok, im = cap.retrieve()
            assert ok
            a = net(im)
            b, _ = zoom(rf, im)
            p = sum(d[0] == "person" for d in a)
            rows.append([p, len(a) - p, sum(d[1] >= 0.35 for d in b)])
        cap.release()
        assert len(rows) == 45
        data[name] = rows
        print(name, [(max(c), sum(n >= 2 for n in c)) for c in zip(*rows)], flush=True)
    Path("outputs/dispatch.json").write_text(
        json.dumps(
            dict(
                hz=5,
                columns=[
                    "YOLO11n people",
                    "YOLO11n vehicles",
                    "RF-DETR Nano + ROI people",
                ],
                rows=data,
            ),
            separators=(",", ":"),
        )
        + "\n"
    )


if __name__ == "__main__":
    main()
