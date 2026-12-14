"""Small head-crop classifier. Uses annotated regions; NOT a full-scene detector."""

import json, zipfile, hashlib, cv2
import numpy as np
import torch
from torch import nn
from pathlib import Path
from compare_data import download
from model_duel import Detector, MODELS, match

ROOT = Path("work/v1")
SHA = "e5817aa9c73f33e525d76ca6bc6af4e4eac9dcea9bcfef1cfd1a71c09fbc1232"
URL = "https://github.com/ultralytics/assets/releases/download/v0.0.0/construction-ppe.zip"


def load(archive, meta):
    path = "construction-ppe/images/" + meta["split"] + "/" + meta["file"]
    blob = archive.read(path)
    assert hashlib.sha256(blob).hexdigest() == meta["sha256"]
    im = cv2.imdecode(np.frombuffer(blob, np.uint8), cv2.IMREAD_COLOR)
    h, w = im.shape[:2]
    crops = []
    truth = []
    for line in archive.read(
        path.replace("/images/", "/labels/").replace(".jpg", ".txt")
    ).splitlines():
        k, x, y, b, d = map(float, line.split())
        if k not in (0, 6):
            continue
        l, t, r, v = np.clip([x - b / 2, y - d / 2, x + b / 2, y + d / 2], 0, 1)
        crop = im[int(h * t) : int(np.ceil(h * v)), int(w * l) : int(np.ceil(w * r))]
        crops.append((cv2.resize(crop, (48, 48)), int(k == 6)))
        truth.append(("bare" if k == 6 else "hat", [l, t, r, v]))
    return im, crops, truth


def tensors(crops):
    x, y = zip(*crops)
    return torch.tensor(np.stack(x)).permute(0, 3, 1, 2).float() / 255, torch.tensor(y)


def main():
    torch.set_num_threads(4)
    torch.manual_seed(91)
    z = zipfile.ZipFile(download(URL, ROOT / "ppe.zip", SHA))
    data = [
        json.loads(s) for s in z.read("construction-ppe/manifest.jsonl").splitlines()
    ]
    assert len(set(a["sha256"] for a in data)) == 1000
    train = [a for a in data if a["split"] == "train"]
    val = [a for a in data if a["split"] == "val"]
    assert (len(train), len(val)) == (800, 200)
    X, Y = tensors([item for a in train for item in load(z, a)[1]])
    net = nn.Sequential(
        nn.Conv2d(3, 16, 3, 2, 1),
        nn.BatchNorm2d(16),
        nn.ReLU(),
        nn.Conv2d(16, 32, 3, 2, 1),
        nn.BatchNorm2d(32),
        nn.ReLU(),
        nn.Conv2d(32, 48, 3, 2, 1),
        nn.BatchNorm2d(48),
        nn.ReLU(),
        nn.AdaptiveAvgPool2d((2, 2)),
        nn.Flatten(),
        nn.Linear(192, 2),
    )
    opt = torch.optim.AdamW(net.parameters(), lr=0.002)
    for _ in range(14):
        for ids in torch.randperm(len(Y)).split(64):
            x = X[ids]
            if torch.rand(()) < 0.5:
                x = x.flip(3)
            loss = nn.functional.cross_entropy(
                net(x), Y[ids], weight=1 / Y.bincount().float()
            )
            opt.zero_grad()
            loss.backward()
            opt.step()
    net.eval()
    torch.save(net.state_dict(), ROOT / "head.pt")
    detectors = []
    for k, bare in [("ppe", 2), ("newppe", 1)]:
        url, digest = MODELS[k]
        detectors.append(
            Detector(
                download(
                    "https://huggingface.co/" + url,
                    Path("work/ab") / (k + ".onnx"),
                    digest,
                ),
                [bare],
                0.1,
            )
        )
    rows = []
    for a in val:
        im, crops, truth = load(z, a)
        bare = [v for v in truth if v[0] == "bare"]
        stats = [
            dict(match(bare, [["bare", *b[1:]] for b in det(im)], 0.35))
            for det in detectors
        ]
        cm = np.zeros((2, 2), int)
        if crops:
            x, y = tensors(crops)
            with torch.inference_mode():
                for expected, output in zip(y, net(x).argmax(1)):
                    cm[int(expected), int(output)] += 1
        rows.append(dict(sha=a["sha256"], matrix=cm.tolist(), detectors=stats))
    Path("outputs/safety.json").write_text(
        json.dumps(
            dict(archive=SHA, train=Y.bincount().tolist(), rows=rows),
            separators=(",", ":"),
        )
        + "\n"
    )
    print(Y.bincount(), np.sum([r["matrix"] for r in rows], 0))


if __name__ == "__main__":
    main()
