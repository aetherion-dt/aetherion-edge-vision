"""Fit a compact cable-appearance probe to two xArm wrist views.

Reproduction uses the 25-episode Paddy Data recording. Windows are in the
sample's own row numbering. Timing labels are weak proxies for material at
the jaws. Wrist torque is retained separately for comparison after release.
"""

import argparse
import json
from concurrent.futures import ThreadPoolExecutor
from pathlib import Path

import cv2
import numpy as np
import sklearn
from sklearn.linear_model import LogisticRegression

if __package__:
    from .industry_phase import metadata, split
else:
    from industry_phase import metadata, split


def aperture(image):
    if image.shape != (720, 1280, 3):
        raise ValueError("Unexpected wrist RGB size")
    return cv2.resize(image[396:, 352:928], (192, 108), interpolation=cv2.INTER_AREA)


def descriptor(crop):
    """56 RGB-derived inputs. No time, pose, gripper or episode features."""
    p = cv2.resize(crop, (96, 54), interpolation=cv2.INTER_AREA)
    b, g, r = cv2.split(p.astype(float))
    y = (b + 2 * g + r) / 4
    dark = y < 62
    green = (g > r * 1.24) & (g > b * 1.12) & (g > 45)
    edge = np.hypot(cv2.Sobel(y, -1, 1, 0), cv2.Sobel(y, -1, 0, 1)) > 145
    planes = np.stack([y / 255, dark, green, edge], axis=-1)
    cells = planes.reshape(3, 18, 4, 24, 4).mean(axis=(1, 3))
    center = planes[25:, 36:60]
    return np.r_[cells.ravel(), center.mean((0, 1)), center.std((0, 1))]


def windows(index, arms):
    # Sample approach, contact/transport, clear. Boundaries are offline labels,
    # never features. The intervals deliberately include clutter near the jaws.
    if index == 3:  # Unreachable: no transfer. All three windows are negatives.
        return [[(300, 415), (756, 846), (892, 922)], [(351, 455), (660, 751), (802, 906)]]
    if index == 14:  # Transfer to the right failed. Stop contact before the drop.
        return [[(530, 555), (804, 935), (1072, 1176)], [(814, 920), (1029, 1050), (1068, 1122)]]

    def last_segment(a):
        edges = np.diff(np.r_[False, a < 65, False])
        return tuple(map(int, np.flatnonzero(edges).reshape(-1, 2)[-1]))

    left, handoff = last_segment(arms[:, 0])
    right, release = last_segment(arms[:, 1])
    return [
        [
            (left - 240, left - 135),
            (left + 86, min(handoff - 44, left + 181)),
            (handoff + 89, len(arms) - 1),
        ],
        [
            (max(right - 238, left + 15), right - 130),
            (handoff + 18, release - 19),
            (release + 16, len(arms) - 1),
        ],
    ]


def sample(root, index, file):
    import pyarrow.parquet as pq

    state = pq.read_table(file, columns=["observation.state"])["observation.state"]
    arms = np.asarray(state.to_pylist())[:, [7, 15]] * 84
    rows = []
    for side, parts in zip(("left", "right"), windows(index, arms)):
        path = (
            root
            / "videos"
            / ("observation.images.camera_" + side)
            / "chunk-000"
            / f"file-{index:03}.mp4"
        )
        labels = {
            int(frame): int(index != 3 and k == 1)
            for k, (a, b) in enumerate(parts)
            for frame in np.linspace(a, b, 8).round()
        }
        if len(labels) != 24 or min(labels) < 0 or max(labels) >= len(arms):
            raise ValueError("Invalid wrist windows")
        cap = cv2.VideoCapture(str(path))
        try:
            if not cap.isOpened() or int(cap.get(7)) != len(arms):
                raise ValueError("Wrist video does not match data rows")
            cap.set(cv2.CAP_PROP_POS_FRAMES, min(labels))
            for i in range(min(labels), max(labels) + 1):
                if not cap.grab():
                    raise ValueError("Short wrist stream")
                if i in labels:
                    rows.append(
                        (index, side, i, labels[i], descriptor(aperture(cap.retrieve()[1])))
                    )
        finally:
            cap.release()
    return rows


def scores(truth, predicted):
    table = np.zeros((2, 2), dtype=int)
    np.add.at(table, (truth, predicted.astype(int)), 1)
    return {
        "confusion": table.tolist(),
        "n": len(truth),
        "correct": int(table.trace()),
        "balancedAccuracy": round(float(np.mean(table.diagonal() / table.sum(axis=1))), 6),
    }


def reference(records, root):
    """Post-hoc checks kept separate from both estimators, in 30 Hz rows."""
    import pyarrow.parquet as pq

    def spans(mask):
        return np.flatnonzero(np.diff(np.r_[False, mask, False])).reshape(-1, 2)

    trials = {}
    for sidecar in (root / "meta/paddy/episodes").glob("*.json"):
        data = json.loads(sidecar.read_text())
        i = data["link"]["episode_index"]
        uuid, file, length = records[i]
        if data["link"]["episode_uuid"] != uuid or i in trials:
            raise ValueError("Ambiguous timing record")
        state = pq.read_table(file, columns=["observation.state"])["observation.state"]
        gap = np.asarray(state.to_pylist())[:, [7, 15]] * 84
        if gap.shape != (length, 2) or not np.isfinite(gap).all():
            raise ValueError("Missing jaw data")
        left, right = gap.round(2).T
        closures = [round(float(left[a:b].min()), 2) for a, b in spans(left <= 42)]
        overlaps = [int(b - a) for a, b in spans((left <= 42) & (right <= 60))]
        outcomes = [item["outcome"] for item in data["conversion"]["subtasks"]]
        trials[i] = {
            "id": i,
            "closes": closures,
            "overlap": overlaps[-1] if overlaps else 0,
            "picked": outcomes[0] == "success",
            "passed": (outcomes[1] == "success") if len(outcomes) > 1 else None,
        }
    return [trials[i] for i in range(25)]


def handoff_window(file):
    """Return 0.5 s of compensated readings starting at left-jaw opening.

    At 30 Hz, require five prior samples of overlapping closures. Use only
    present and earlier jaw measurements to mark the first rise of 5 mm.
    Retain the readings, not a binary diagnosis or an estimated grip force.
    """
    import pyarrow.parquet as pq

    names = ["observation.state", "observation.force_torque.right", "paddy.force_torque_valid"]
    table = pq.read_table(file, columns=names)
    gap = (np.asarray(table[names[0]].to_pylist())[:, [7, 15]] * 84).round(2)
    both = (gap[:, 0] <= 42) & (gap[:, 1] <= 60)
    for j in range(5, len(gap)):
        if both[j - 5 : j].all() and gap[j, 0] - gap[j - 5, 0] >= 5:
            samples = np.array(table[names[1]].to_pylist())[j : j + 15]
            mask = np.array(table[names[2]].to_pylist())[j : j + 15].reshape(-1)
            if samples.shape != (15, 6) or not np.isfinite(samples).all() or not mask.all():
                return None
            return {"start": j, "readings": samples.round(6).tolist()}
    return None


def transfer_reference(records, full, train, trials):
    # Exclude the four RGB-D recordings by session UUID. Keep the 30 Hz data
    # in the full release's own timebase: sample 14 and full 2 start differently.
    examples = []
    for i in train:
        if trials[i]["passed"] is not True:
            continue
        span = handoff_window(records[i][1])
        if span:
            examples.append(dict(id=i, **span))
    return {"success": examples, "held": [handoff_window(full[i][1]) for i in sorted(full)]}


def read_appearance(root, index, side, frames, age):
    """Return a small set of fresh camera crops keyed by observation row."""
    if not frames:
        return {}
    path = (
        root
        / "videos"
        / ("observation.images.camera_" + side)
        / "chunk-000"
        / f"file-{index:03}.mp4"
    )
    cap = cv2.VideoCapture(str(path))
    features = {}
    try:
        if not cap.isOpened() or int(cap.get(7)) != len(age):
            raise ValueError("Unexpected wrist stream length")
        cap.set(cv2.CAP_PROP_POS_FRAMES, min(frames))
        for j in range(min(frames), max(frames) + 1):
            if not cap.grab():
                raise ValueError("Missing wrist frame")
            if j in frames and abs(age[j]) <= 0.025:
                features[j] = descriptor(aperture(cap.retrieve()[1]))
    finally:
        cap.release()
    return features


def review_windows(root, index, file, vertical):
    """Candidate decisions without subtask labels, class names or clip boundaries.

    RGB-only release: 90 mm rise in the calibrated front view. Sample over the
    final part of the next half-second, while still closed.
    On the right, inspect five samples ending 0.5 s after the left starts
    opening. The RGB-D player tests additional independent camera evidence.
    """
    import pyarrow.parquet as pq

    names = [
        "observation.state",
        "observation.eef_pose.left",
        "paddy.frame_age.camera_left",
        "paddy.frame_age.camera_right",
    ]
    table = pq.read_table(file, columns=names)
    state, pose, left_age, right_age = (np.asarray(table[key].to_pylist()) for key in names)
    z = pose[:, :3] @ vertical * 1000
    closed = (state[:, 7] * 84).round(2) <= 42
    if not np.isfinite(z).all():
        raise ValueError("Invalid tool trajectory")
    candidates = []
    for a, b in np.flatnonzero(np.diff(np.r_[False, closed, False])).reshape(-1, 2):
        rise = z[a:b] - z[a]
        above = np.flatnonzero(rise >= 90)
        frames = []
        if above.size:
            first = int(a + above[0])
            frames = [k for k in range(first + 6, first + 15, 2) if k < b and z[k] - z[a] >= 90]
        candidates.append({"rise": round(float(max(rise)), 1), "frames": frames})
    left = read_appearance(
        root, index, "left", {k for c in candidates for k in c["frames"]}, left_age
    )
    span = handoff_window(file)
    release = None
    if span:
        first = span["start"]
        frames = list(range(first + 6, first + 15, 2))
        right = read_appearance(root, index, "right", set(frames), right_age)
        m = np.linalg.norm(np.array(span["readings"])[:, 3:], axis=1)
        release = ({"torque": round(float(np.median(m)), 6), "frames": frames}, right)
    return [(c, left) for c in candidates], release


def apply_probe(model, views):
    """Record out-of-group scores, keeping stale or unavailable frames absent."""

    def inspect(data):
        candidate, features = data
        frames = [k for k in candidate["frames"] if k in features]
        x = [features[k] for k in frames]
        values = model.predict_proba(x)[:, 1] if x else []
        return {**candidate, "frames": frames, "scores": np.round(values, 6).tolist()}

    attempts, handoff = views
    return {
        "pick": [inspect(x) for x in attempts],
        "handoff": inspect(handoff) if handoff else None,
    }


def front_vertical(sample_root, full_root):
    # The arm bases are mounted sideways. Use the same camera-up convention
    # as the four RGB-D excerpts. Check the common fixed camera calibration.
    def matrix(path, camera):
        meta = json.loads((path / "meta/cameras.json").read_text())["cameras"]
        return np.asarray(meta[camera]["extrinsics"]["Left_link_base"]["base_T_cam"])

    if not np.allclose(matrix(sample_root, "camera_top"), matrix(full_root, "camera_top")):
        raise ValueError("Unmatched workcell calibration")
    return -np.linalg.inv(matrix(full_root, "camera_bottom"))[1, :3]


def build(sample_root, full_root):
    recordings = metadata(sample_root)
    full = metadata(full_root)
    train, held = split(recordings, full)
    timing = reference(recordings, sample_root)

    def examples(index):
        return sample(sample_root, index, recordings[index][1])

    with ThreadPoolExecutor(max_workers=3) as pool:
        rows = [row for part in pool.map(examples, train + held) for row in part]
    groups, _, _, label, vectors = zip(*rows)
    groups, label, vectors = map(np.asarray, (groups, label, vectors))
    fit = np.isin(groups, train)
    vertical = front_vertical(sample_root, full_root)

    def windows_for(i):
        return review_windows(sample_root, i, recordings[i][1], vertical)

    with ThreadPoolExecutor(max_workers=3) as pool:
        views = list(pool.map(windows_for, range(len(recordings))))
    reviews = {}
    preds = np.zeros(len(rows), dtype=int)
    for group in [*train, -1]:
        a = fit & (groups != group)
        b = groups == group if group >= 0 else ~fit
        model = LogisticRegression(
            alpha=0.2, class_weight="balanced", max_iter=300, random_state=42
        )
        model.fit(vectors[a], label[a])
        preds[b] = model.predict(vectors[b])
        for i in [group] if group >= 0 else held:
            reviews[i] = apply_probe(model, views[i])
    for i, trial in enumerate(timing):
        if len(trial["closes"]) != len(reviews[i]["pick"]):
            raise ValueError("Inconsistent event boundaries")
        trial["review"] = reviews[i]
    return {
        "credit": "Paddy Data · CC BY 4.0",
        "data": "PaddyDataCollection/cable_sorting_sample",
        "method": "RGB-only cable proximity score. Matched episodes excluded by UUID.",
        "limitations": "Weak temporal labels, correlated frames, one operator. No grasp-force or failure labels.",
        "timing": timing,
        "torque": transfer_reference(recordings, full, train, timing),
        "sklearn": sklearn.__version__,
        "training": train,
        "held": held,
        "cv": scores(label[fit], preds[fit]),
        "evaluation": scores(label[~fit], preds[~fit]),
        "examples": [
            [ep, view, row, state, int(p)] for (ep, view, row, state, _), p in zip(rows, preds)
        ],
        "offset": float(model.intercept_[0]),
        "weights": model.coef_[0].tolist(),
    }


if __name__ == "__main__":
    parser = argparse.ArgumentParser(description=__doc__)
    for key in ("sample", "full", "out"):
        parser.add_argument(key, type=Path)
    args = parser.parse_args()
    result = build(args.sample, args.full)
    args.out.write_text(json.dumps(result, separators=(",", ":")) + "\n", encoding="utf-8")
    print(result["cv"], result["evaluation"])
