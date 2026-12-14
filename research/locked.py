"""Weakly supervised binary clip experiment, separate from the live alarm path."""

import hashlib, json, sys
from pathlib import Path
import numpy as np
import torch
from torch import nn
from torch.nn import functional as F
import onnxruntime as ort

ROOT = Path("work/six")
sha = lambda b: hashlib.sha256(b).hexdigest()


def cohort(train, extra=False):
    rows = []
    for s in [1] if train else [2, 3, 4]:
        for kind in ("ADL", "Fall"):
            for n in range(5, 9) if extra else range(1, 9 if train else 5):
                name = f"{s}-{kind}-{n:02}"
                row = json.loads((ROOT / (name + ".json")).read_text())
                if (row["id"], row["subject"], row["room"], row["label"]) != (
                    name,
                    s,
                    [0, 1, 2, 2, 3][s],
                    int(kind == "Fall"),
                ):
                    raise ValueError(name)
                rows.append(row)
    return rows


def tensor(row, step=1, mask=0):
    out = []
    last = None
    flat = []
    trigger = False
    history = []
    for j, frame in enumerate(row["samples"]):
        if j % step:
            continue
        p = np.array(frame or [[0, 0, 0]] * 12, dtype=np.float32)
        valid = (p[:, 2] >= 0.3) & (p[:, 1] < 1 - mask)
        usable = valid[[0, 1, 6, 7]].all()
        delta = (j - last) / 5 if last is not None else 0
        if usable:
            last = j
            hip = p[6:8, :2].mean(0)
            dx, dy = np.abs((hip - p[:2, :2].mean(0)) * [16 / 9, 1])
            history = [v for v in history if j - v[0] <= 7]
            history.append((j, hip[1], dy > dx and dy > 0.08))
            flat.append(dx > dy and dx > 0.045)
            count = 3 if step == 1 else 2
            trigger |= (
                len(flat) >= count
                and all(flat[-count:])
                and any(up and hip[1] - y > 0.1 for _, y, up in history)
            )
            p[:, :2] -= hip
            p[:, 0] *= 16 / 9
            p[~valid] = 0
        else:
            history.clear()
            flat.clear()
            p[:] = 0
        out.append([*p.flatten(), min(delta, 2), float(usable)])
    x = torch.tensor(out, dtype=torch.float32).T[None]
    return x, bool(trigger)


class Net(nn.Module):
    def __init__(self, kind):
        super().__init__()
        self.kind = kind
        layers = []
        for i, d in enumerate((1, 2, 4)):
            k = 1 if kind == "frame" else 3
            layers.extend(
                [
                    nn.ConstantPad1d(((k - 1) * d, 0), 0),
                    nn.Conv1d(38 if not i else 24, 24, k, dilation=d),
                    nn.ReLU(),
                ]
            )
        self.net = nn.Sequential(*layers, nn.Conv1d(24, 1, 1))

    def forward(self, x):
        if self.kind != "gap":
            x = torch.cat([x[:, :36], x[:, 36:37] * 0, x[:, 37:]], 1)
        return self.net(x).squeeze(1)


def fit(rows, kind):
    torch.manual_seed(17)
    net = Net(kind)
    optimizer = torch.optim.AdamW(net.parameters(), lr=0.003)
    samples = [(tensor(r, s)[0], r["label"]) for r in rows for s in (1, 2)]
    for _ in range(30):
        for i in torch.randperm(len(samples)):
            x, y = samples[i]
            valid = x[0, 37] > 0
            if not valid.any():
                continue
            logits = net(x)[0, valid]
            score = logits.topk(min(3, len(logits))).values.mean()
            loss = F.binary_cross_entropy_with_logits(score, torch.tensor(float(y)))
            optimizer.zero_grad()
            loss.backward()
            optimizer.step()
    return net.eval()


def manifest(rows):
    return [
        {k: v for k, v in r.items() if k != "samples"}
        | {"pose": sha(json.dumps(r["samples"]).encode())}
        for r in rows
    ]


def run():
    torch.set_num_threads(1)
    train = cohort(True)
    key = sha(json.dumps(manifest(train), sort_keys=True).encode())
    if sys.argv[1:] != ["--approve", key]:
        print("Inspect work/six/train.json before --approve", key)
        (ROOT / "train.json").write_text(json.dumps(manifest(train), indent=2))
        return
    models = {}
    for kind in ("frame", "tcn", "gap"):
        path = ROOT / (kind + ".onnx")
        net = fit(train, kind)
        x = tensor(train[0])[0]
        torch.testing.assert_close(net(x)[:, :10], net(x[:, :, :10]))
        torch.onnx.export(
            net,
            x,
            str(path),
            input_names=["pose"],
            output_names=["logit"],
            opset_version=17,
            dynamic_axes={"pose": {2: "samples"}, "logit": {1: "samples"}},
            dynamo=False,
        )
        opts = ort.SessionOptions()
        opts.intra_op_num_threads = 1
        session = ort.InferenceSession(
            str(path), opts, providers=["CPUExecutionProvider"]
        )
        for z in (x, x[:, :, :10]):
            np.testing.assert_allclose(
                session.run(None, {"pose": z.numpy()})[0],
                net(z).detach().numpy(),
                atol=1e-4,
                rtol=1e-4,
            )
        models[kind] = session
    hashes = {k: sha((ROOT / (k + ".onnx")).read_bytes()) for k in models}
    (ROOT / "freeze.json").write_text(json.dumps(hashes))
    score(train, key, models, hashes, False)


def score(train, key, models, hashes, extra):
    test = cohort(False, extra)
    if extra:
        assert not {r["sha256"] for r in cohort(False)} & {r["sha256"] for r in test}
    if len({r["sha256"] for r in train + test}) != len(train + test):
        raise ValueError("duplicate")
    for k in ("room", "subject"):
        if {r[k] for r in train} & {r[k] for r in test}:
            raise ValueError("leak")
    results = []
    for step, mask in ((1, 0), (2, 0), (1, 0.2), (2, 0.2)):
        for kind in ["rule", *models]:
            counts = dict(tp=0, fp=0, tn=0, fn=0, hold=0)
            predictions = []
            for r in test:
                x, rule = tensor(r, step, mask)
                valid = x[0, 37].numpy() > 0
                if valid.sum() < 3:
                    label = None
                elif kind == "rule":
                    label = rule
                else:
                    logits = models[kind].run(None, {"pose": x.numpy()})[0][0, valid]
                    label = bool(np.sort(logits)[-3:].mean() >= 0)
                counts[
                    "hold"
                    if label is None
                    else ("t" if label == r["label"] else "f") + ("p" if label else "n")
                ] += 1
                predictions.append(label)
            results.append(
                dict(
                    model=kind,
                    hz=5 / step,
                    mask=mask,
                    **counts,
                    predictions=predictions,
                )
            )
    report = dict(
        approved=key,
        hashes=hashes,
        train=manifest(train),
        test=manifest(test),
        scores=results,
    )
    Path("outputs/extension.json" if extra else "outputs/locked.json").write_text(
        json.dumps(report, indent=2) + "\n"
    )


if __name__ == "__main__":
    if sys.argv[1:] == ["--extend"]:
        previous = json.loads(Path("outputs/locked.json").read_text())
        train = cohort(True)
        key = sha(json.dumps(manifest(train), sort_keys=True).encode())
        assert key == previous["approved"]
        models = {}
        for k, digest in previous["hashes"].items():
            path = ROOT / (k + ".onnx")
            assert sha(path.read_bytes()) == digest
            models[k] = ort.InferenceSession(
                str(path), providers=["CPUExecutionProvider"]
            )
        score(train, key, models, previous["hashes"], True)
    else:
        run()
