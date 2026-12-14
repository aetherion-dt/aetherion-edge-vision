"""One-person development set and disjoint-room holdout. Keep RGB local."""

from concurrent.futures import ThreadPoolExecutor
from hashlib import sha256
import json
from pathlib import Path
import subprocess
import sys
import cv2
from field import model, poses

ROOT = Path("work/six")
REV = "d3edb5d8d5c1d047270c11139396796469d08fbc"
BASE = (
    "https://raw.githubusercontent.com/ekramalam/GMDCSA24-A-Dataset-for-Human-Fall-Detection-in-Videos/"
    + REV
    + "/"
)


def extract(args):
    person, kind, n = args
    name = f"{person}-{kind}-{n:02}"
    dest = ROOT / (name + ".json")
    if dest.exists():
        return
    path = ROOT / (name + ".temp.mp4")
    url = BASE + f"Subject%20{person}/{kind}/{n:02}.mp4"
    try:
        subprocess.run(
            [
                "curl",
                "--retry",
                "3",
                "--max-time",
                "120",
                "-fsSL",
                url,
                "-o",
                str(path),
            ],
            check=True,
        )
        cap = cv2.VideoCapture(str(path))
        fps = cap.get(cv2.CAP_PROP_FPS)
        assert fps >= 5
        seq = []
        while cap.grab():
            t = (cap.get(1) - 1) / fps
            if t + 1e-6 < len(seq) / 5:
                continue
            ok, im = cap.retrieve()
            assert ok
            people = poses(net, im)
            best = max(people, key=lambda b: b["p"], default=None)
            seq.append(
                [[x / 960, y / 540, c] for x, y, c in best["points"][5:]]
                if best and best["p"] >= 0.25
                else None
            )
        cap.release()
        assert len(seq) > 5
        dest.write_text(
            json.dumps(
                dict(
                    id=name,
                    url=url,
                    subject=person,
                    room=[0, 1, 2, 2, 3][person],
                    label=int(kind == "Fall"),
                    sha256=sha256(path.read_bytes()).hexdigest(),
                    samples=seq,
                )
            )
        )
        print(name, len(seq), flush=True)
    finally:
        path.unlink(missing_ok=True)


if __name__ == "__main__":
    ROOT.mkdir(parents=True, exist_ok=True)
    net = model("multi", [0])
    with ThreadPoolExecutor(2) as pool:
        list(
            pool.map(
                extract,
                [
                    (s, k, i)
                    for s in range(1, 5)
                    for k in ("ADL", "Fall")
                    for i in range(1, 9 if s == 1 or "--extend" in sys.argv else 5)
                ],
            )
        )
