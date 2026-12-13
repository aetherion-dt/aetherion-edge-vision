"""Train a frame MLP and causal Pose-TCN, then score locked evaluation clips."""
import argparse
import json
import math
from pathlib import Path

import numpy as np
import torch
from torch import nn
from torch.nn import functional as F

LABELS = ("other", "fall", "sit", "kneel", "pick")
TRAIN_FPS = 10


class PoseModel(nn.Module):
    def __init__(self, temporal):
        super().__init__()
        self.layers = nn.ModuleList()
        inputs = 51
        for dilation in (1, 2, 4, 8):
            self.layers.append(nn.Conv1d(inputs, 64, 3 if temporal else 1, dilation=dilation))
            inputs = 64
        self.head = nn.Conv1d(64, len(LABELS), 1)

    def forward(self, x):
        for layer in self.layers:
            left = (layer.kernel_size[0] - 1) * layer.dilation[0]
            x = F.relu(layer(F.pad(x, (left, 0))))
        return self.head(x)


def inputs(data, fps, mask):
    raw = np.asarray([frame or [[0, 0, 0]] * 17 for frame in data["frames"]], dtype=np.float32)
    times = np.arange(math.ceil(len(raw) * TRAIN_FPS / data["fps"])) / TRAIN_FPS
    observed = np.floor(times * fps + 1e-8) / fps
    indices = np.minimum(len(raw)-1, np.floor(observed*data["fps"]+1e-8).astype(int))
    pose = raw[indices].copy()
    visible = pose[:, :, 2] >= .35
    if mask:
        visible &= pose[:, :, 1] < 1 - mask
    # Exclude face landmarks from the learned classifier.
    visible[:, :5] = False
    pose[:, :, 0] *= data["width"] / data["height"]
    pose[:, :, :2] -= pose[:, [11, 12], :2].mean(axis=1, keepdims=True)
    pose[~visible] = 0
    usable = visible[:, [11, 12]].all(axis=1) & (visible.sum(axis=1) >= 6)
    return torch.from_numpy(pose.reshape(-1, 51).T.copy())[None], usable


def truth_at(events, times):
    target = np.zeros(len(times), dtype=np.int64)
    for start, end, label in events:
        target[(times >= start) & (times < end)] = LABELS.index(label)
    return target


def train(model, clips, epochs):
    optimizer = torch.optim.AdamW(model.parameters(), lr=.001)
    for _ in range(epochs):
        for index in torch.randperm(len(clips)).tolist():
            data, events = clips[index]
            x, usable = inputs(data, TRAIN_FPS, 0)
            if not usable.any():
                continue
            y = truth_at(events, np.arange(len(usable)) / TRAIN_FPS)
            y[~usable] = -100
            optimizer.zero_grad()
            F.cross_entropy(model(x), torch.from_numpy(y)[None]).backward()
            optimizer.step()


def segments(labels, fps):
    split = np.flatnonzero(np.diff(np.r_[-2, labels, -2]))
    return [(a / fps, b / fps, LABELS[labels[a]]) for a, b in zip(split, split[1:]) if labels[a] > 0]


def match(predicted, truth):
    pairs = []
    for i, (a, b, label) in enumerate(predicted):
        for j, (c, d, actual) in enumerate(truth):
            if label == actual:
                iou = max(0, min(b, d) - max(a, c)) / (max(b, d) - min(a, c))
                if iou >= .3:
                    pairs.append((iou, i, j))
    used_pred, used_truth, delays = set(), set(), []
    for _, i, j in sorted(pairs, reverse=True):
        if i not in used_pred and j not in used_truth:
            used_pred.add(i)
            used_truth.add(j)
            delays.append(predicted[i][0] - truth[j][0])
    return len(used_pred), delays


@torch.inference_mode()
def evaluate(model, clips, fps, mask, threshold):
    counts = {label: [0, 0, 0] for label in LABELS[1:]}
    delays, abstained, total = [], 0, 0
    for data, events in clips:
        rate = min(fps, data["fps"])
        x, usable = inputs(data, rate, mask)
        confidence, label = model(x).softmax(dim=1).max(dim=1)
        labels = label[0].numpy()
        labels[~usable | (confidence[0].numpy() < threshold)] = -1
        abstained += int((labels < 0).sum())
        total += len(labels)
        candidates = segments(labels, TRAIN_FPS)
        for action, count in counts.items():
            pred = [item for item in candidates if item[2] == action]
            truth = [item for item in events if item[2] == action]
            matched, delay = match(pred, truth)
            counts[action] = [count[0]+matched, count[1]+len(pred), count[2]+len(truth)]
            delays.extend(delay)
    return dict(abstention=abstained/total,
                delay_seconds=dict(median=float(np.median(delays)), p90=float(np.percentile(delays, 90))) if delays else None,
                per_action={label: dict(tp=tp, predictions=p, events=t,
                                        precision=tp/p if p else None, recall=tp/t if t else None)
                            for label, (tp, p, t) in counts.items()})


def main():
    parser = argparse.ArgumentParser(description=__doc__)
    parser.add_argument("manifest", type=Path)
    parser.add_argument("--epochs", type=int, default=15)
    parser.add_argument("--export-dir", type=Path, help="New directory for torch.export artifacts")
    args = parser.parse_args()
    if args.epochs < 1:
        parser.error("Use at least one training epoch")
    rows = json.loads(args.manifest.read_text())
    groups = {split: {row["subject"] for row in rows if row["split"] == split}
              for split in ("train", "test", "external")}
    if not groups["train"] or not (groups["test"] or groups["external"]):
        parser.error("Training and evaluation subjects are required")
    if any(groups[a] & groups[b] for a, b in (("train","test"), ("train","external"), ("test","external"))):
        parser.error("Subject overlaps between splits")
    clips = {split: [] for split in groups}
    seen = set()
    for row in rows:
        path = (args.manifest.parent / row["pose"]).resolve()
        if path in seen:
            parser.error("Duplicate pose file")
        seen.add(path)
        clips[row["split"]].append((json.loads(path.read_text()), row["events"]))
    if args.export_dir:
        args.export_dir.mkdir(parents=True, exist_ok=False)
    for temporal in (False, True):
        torch.manual_seed(42)
        model = PoseModel(temporal)
        train(model, clips["train"], args.epochs)
        model.eval()
        if args.export_dir:
            example = torch.zeros(1, 51, 31)
            shape = ({2: torch.export.Dim("time", min=2)},)
            artifact = torch.export.export(model, (example,), dynamic_shapes=shape)
            output = args.export_dir / ("pose_tcn.pt2" if temporal else "frame_mlp.pt2")
            torch.export.save(artifact, output)
            test = torch.randn(1, 51, 45)
            torch.testing.assert_close(torch.export.load(output).module()(test), model(test))
        for split in ("test", "external"):
            if clips[split]:
                for fps, mask in ((10, 0), (5, 0), (10, .2), (5, .2)):
                    for threshold in (0, .5, .8):
                        result = evaluate(model, clips[split], fps, mask, threshold)
                        print(json.dumps(dict(model="pose_tcn" if temporal else "frame_mlp",
                                              split=split, fps_cap=fps, mask=mask,
                                              threshold=threshold, **result)))


if __name__ == "__main__":
    main()
