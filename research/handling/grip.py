"""Estimate visible material at the fingertips, never force or pickup success.

Inputs are REBOOT26 LeRobot v3 session folders. Keep both cameras, the
right wrist depth frames and the joint stream on the original 30 Hz clock.
Each display episode stays outside model fitting and fold evaluation.
"""

import argparse
from collections import defaultdict
from pathlib import Path

import av
import cv2
import numpy as np
import pyarrow.parquet as pq
from frames import pack, thin
from scipy.ndimage import median_filter
from sklearn.linear_model import LogisticRegression
from sklearn.metrics import confusion_matrix
from sklearn.model_selection import StratifiedGroupKFold

# Manual visual tags for the first closing action, at offsets 24 and 46.
# Ambiguous trials have no tag. Tags refer to appearance between the jaws.
PRESENT = {
    "bar": [1, 2, 3, *range(6, 20), *range(22, 30), 31, 32, 35, 36, *range(41, 62)],
    "cyl": [2, 13, 14, 18, 20, 22, 23, *range(28, 60)],
}
ABSENT = {
    "bar": [0, 4, 5, 30, 33, 37, 39, 40],
    "cyl": [0, 1, 4, 5, 6, 7, 8, 9, 10, 15, 16, 21, 24, 25, 27],
}
HOLDOUT = {"bar": [1, 5, 32, 33, 45], "cyl": [0, 29, 31, 47]}
# Episode, inclusive frame range. Use every second sample, without cuts.
CASES = {
    "roll": ("cyl", 29, 232, 720),
    "miss": ("bar", 5, 218, 544),
    "bar": ("bar", 32, 254, 524),
    "tip": ("cyl", 0, 138, 392),
    "insert": ("bar", 45, 328, 602),
    "release": ("cyl", 47, 338, 552),
    "lost": ("cyl", 31, 220, 496),
}
WRIST = "observation.images.cam_right_wrist"
BENCH = "observation.images.cam_high"


def tags(part, episode, joint):
    """Source frame and appearance tag. Skip late samples in short actions."""
    signal = median_filter(joint, 3)
    crossings = np.flatnonzero((signal[:-1] > 10) & (signal[1:] <= 10)) + 1
    first = next(
        int(v) for v in crossings if v > 40 and np.mean(signal[v : v + 6]) <= 10.5
    )
    opened = first + np.flatnonzero(signal[first:] > 11)
    release = int(opened[0]) if len(opened) else len(signal) - 1
    for frame in (first + 24, first + 46):
        if frame < release - 3:
            yield frame, int(episode in PRESENT[part])
    if not (part == "cyl" and episode == 22):
        yield min(release + 11, len(joint) - 1), 0


def descriptor(image):
    """Pool brightness, two gradient magnitudes and blue-red contrast."""
    region = image[216:440, 208:432].astype(float)
    grey = region @ np.array([0.114, 0.587, 0.299])

    def blocks(x):
        return x.reshape(8, 28, 8, 28).mean((1, 3)).ravel()

    gx = np.abs(np.diff(grey, axis=1, append=grey[:, -1:]))
    gy = np.abs(np.diff(grey, axis=0, append=grey[-1:]))
    light = blocks(grey)
    return np.r_[
        (light - light.mean()) / max(20, light.std()),
        blocks(gx) / 9,
        blocks(gy) / 9,
        blocks(region[:, :, 0] - region[:, :, 2]) / 30,
    ]


def train(examples):
    """Group by episode, including the post-release negative samples."""
    x = np.array([r[-1] for r in examples])
    y = np.array([r[3] for r in examples])
    group = np.array([f"{r[0]}_{r[1]}" for r in examples])
    held = np.array([r[1] in HOLDOUT[r[0]] for r in examples])
    estimates = np.full(len(x), -1)
    dev = np.flatnonzero(~held)
    split = StratifiedGroupKFold(5, shuffle=True, random_state=19)
    folds = [(dev[a], dev[b]) for a, b in split.split(x[dev], y[dev], group[dev])]
    folds.append((dev, np.flatnonzero(held)))
    # alpha replaced the inverse regularization strength C in sklearn 1.10.
    penalty = (
        {"alpha": 1 / 0.15}
        if "alpha" in LogisticRegression().get_params()
        else {"C": 0.15}
    )
    for fit, test in folds:
        assert not set(group[fit]) & set(group[test])
        model = LogisticRegression(
            solver="lbfgs", class_weight="balanced", tol=1e-8, max_iter=500, **penalty
        )
        model.fit(x[fit], y[fit])
        assert (estimates[test] == -1).all()
        estimates[test] = model.predict(x[test])
    assert (estimates >= 0).all()
    for name, mask in (("cross-validation", ~held), ("holdout", held)):
        print(
            name,
            "episodes",
            len(set(group[mask])),
            "frames",
            mask.sum(),
            "TN FP FN TP",
            confusion_matrix(y[mask], estimates[mask]).ravel(),
        )
    for j in np.flatnonzero(estimates != y):
        print("mismatch", *examples[j][:4])
    return model


class Sessions:
    """Resolve metadata rather than assuming one episode per video file."""

    def __init__(self, root):
        self.root = root
        self.rows = {}
        for path in sorted((root / "meta/episodes").rglob("*.parquet")):
            for record in pq.read_table(path).to_pylist():
                self.rows[record["episode_index"]] = record
        self.cache = {}

    def table(self, i, columns):
        row = self.rows[i]
        chunk, file = row["data/chunk_index"], row["data/file_index"]
        path = self.root / f"data/chunk-{chunk:03d}/file-{file:03d}.parquet"
        table = pq.read_table(
            path, columns=["frame_index", *columns], filters=[("episode_index", "=", i)]
        )
        assert np.array_equal(table["frame_index"].to_numpy(), np.arange(row["length"]))
        return table

    def joint(self, i):
        if i not in self.cache:
            column = self.table(i, ["observation.state"])["observation.state"]
            self.cache[i] = np.array(column.to_pylist())[:, 13] * 1000
        return self.cache[i]

    def depth(self, camera, i, indices):
        key = camera + "_depth"
        data = self.table(i, [key])[key]
        for t in indices:
            yield cv2.imdecode(np.frombuffer(data[t].as_py()["bytes"], np.uint8), -1)

    def video(self, i, camera):
        row = self.rows[i]
        key = "videos/" + camera
        chunk, file = row[key + "/chunk_index"], row[key + "/file_index"]
        loc = f"{key}/chunk-{chunk:03d}/file-{file:03d}.mp4"
        return self.root / loc, round(30 * row[key + "/from_timestamp"])

    def read(self, camera, requests):
        grouped = defaultdict(dict)
        for i, t in requests:
            p, start = self.video(i, camera)
            grouped[p][start + t] = (i, t)
        for path, frames in grouped.items():
            with av.open(str(path)) as video:
                stream = video.streams.video[0]
                video.seek(int(min(frames) / 30 / stream.time_base), stream=stream)
                for frame in video.decode(stream):
                    t = round(frame.pts * frame.time_base * 30)
                    if t in frames:
                        yield frames.pop(t), frame.to_ndarray(format="bgr24")
                        if not frames:
                            break
            assert not frames


def learning_set(sessions):
    for part in ("bar", "cyl"):
        source = sessions[part]
        labels = {
            (i, frame): value
            for i in sorted(PRESENT[part] + ABSENT[part])
            for frame, value in tags(part, i, source.joint(i))
        }
        values = {k: descriptor(image) for k, image in source.read(WRIST, labels)}
        for (i, t), tag in labels.items():
            yield part, i, t, tag, values[i, t]


def samples(source, model, i, first, last, camera):
    indices = range(first, last + 1, 2)
    requests = [(i, t) for t in indices]
    main = source.read(WRIST, requests)
    joint = source.joint(i)
    bench = camera == BENCH
    alternate = source.read(BENCH, requests) if bench else ((r, None) for r in requests)
    for t, (idx, wrist), (alt, other), z in zip(
        indices, main, alternate, source.depth(camera, i, indices), strict=True
    ):
        assert idx == alt == (i, t)
        assert z.shape == wrist.shape[:2] == (480, 640)
        if bench:
            # Keep the workstation and omit the screen edge at the bottom.
            rgb = cv2.resize(
                other[16:436, 40:600], (448, 336), interpolation=cv2.INTER_AREA
            )
            grid = thin(z[16:436, 40:600])
            grid[(grid < 4800) | (grid > 15800)] = 0
        else:
            rgb = wrist
            grid = thin(z)
            grid[(grid < 460) | (grid > 3600)] = 0
        score = model.predict_proba(descriptor(wrist)[None])[0, 1]
        record = {
            "f": t,
            "score": round(float(score), 4),
            "joint": round(float(joint[t]), 3),
        }
        yield record, rgb, None, grid


def build(sessions, output):
    model = train(list(learning_set(sessions)))
    for name, (part, i, first, last) in CASES.items():
        for view, cam in (("wrist", WRIST), ("bench", BENCH)):
            key = name + ("-bench" if cam == BENCH else "")
            meta = {
                "key": key,
                "source": "REBOOT",
                "part": part,
                "episode": i,
                "hz": 30,
                "stride": 2,
                "camera": view,
            }
            if cam == BENCH:
                # Approximate projection adjusted for the crop. Not a calibration.
                meta.update(
                    zRange=[6400, 13300],
                    pivot=10900,
                    intrinsic=[535 * 640 / 560, 535 * 480 / 420, 320, 256],
                )
            else:
                meta.update(zRange=[460, 3600], roi=[208, 216, 224, 224], pivot=1650)
            data = samples(sessions[part], model, i, first, last, cam)
            pack(output / (key + ".bin"), meta, data)


if __name__ == "__main__":
    parser = argparse.ArgumentParser(description=__doc__)
    parser.add_argument("root", type=Path)
    parser.add_argument("output", type=Path)
    args = parser.parse_args()
    build(
        {
            key: Sessions(args.root / f"16mm-{part}_recovery_install")
            for key, part in (("bar", "bar"), ("cyl", "cylinder"))
        },
        args.output,
    )
