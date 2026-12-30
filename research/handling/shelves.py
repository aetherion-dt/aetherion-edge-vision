"""Motion review for HSR book placement. The head camera moves with the torso.

Run on extracted Zenodo split folders. Keep frame IDs paired by stem.
Annotations are only read for reporting and the source reference track.
"""

import argparse
import json
from collections import deque
from concurrent.futures import ThreadPoolExecutor
from pathlib import Path

import cv2
import numpy as np
from frames import pack, thin
from sklearn.ensemble import ExtraTreesRegressor
from sklearn.model_selection import KFold

K = [538.1205015340275, 538.8161350919124, 320.1907083355671, 230.9865792229119]
LAG = 5


def paths(trial):
    rgb = sorted((trial / "rgb").glob("frame_*.jpg"))
    depth = sorted((trial / "depth").glob("frame_*.npy"))
    if not depth:
        # Optional lossless uint16 PNG cache of the original depth arrays.
        depth = sorted((trial / "depth").glob("frame_*.png"))
    count = len(np.load(trial / "wrench.npy", allow_pickle=False))
    assert count == len(rgb) == len(depth) > LAG
    assert [p.stem for p in rgb] == [p.stem for p in depth]
    ids = [int(p.stem.split("_")[-1]) for p in rgb]
    assert np.all(np.diff(ids) == 1)
    return rgb, depth, ids[0]


def depth_at(path):
    if path.suffix == ".npy":
        z = np.load(path, allow_pickle=False)
    else:
        z = cv2.imread(str(path), cv2.IMREAD_UNCHANGED)
    assert z.shape == (480, 640) and z.dtype == np.uint16
    return thin(z)


def previous(x, lag=LAG):
    return x[np.maximum(0, np.arange(len(x)) - lag)]


def observe(now, before, engine):
    """Count textured, independently moving pixels outside the rendered arm.

    A common change in exposure is not a moving object. Work on local
    contrast and subtract median camera flow before aggregating the residuals.
    Pixels without depth cannot provide separate depth evidence.
    """
    image, depth, mask, local, edges = now
    _old, prev_depth, prev_mask, old_local, _ = before
    visible = mask & prev_mask
    texture = edges & visible
    flow = engine.calc(local, old_local, None)
    field = flow[texture]
    if len(field):
        flow -= np.median(field, axis=0)
    moving = cv2.magnitude(flow[:, :, 0], flow[:, :, 1]) > 2.0
    a = moving & texture
    measured = (depth > 0) & (prev_depth > 0) & visible
    b = (cv2.absdiff(depth, prev_depth) >= 35) & measured
    change = a | b
    cells = change.reshape(6, 20, 8, 20).mean(axis=(1, 3))
    yy, xx = np.unravel_index(cells.argmax(), cells.shape)
    return [
        100 * change.mean(),
        100 * a.mean(),
        100 * b.mean(),
        100 * (depth > 0).mean(),
        image.std(),
        xx * 80,
        yy * 80,
        100 * cells.max(),
    ]


def extract(trial):
    rgb, depth, _ = paths(trial)
    body = sorted((trial / "rendered_body").glob("frame_*.png"))
    assert [p.stem for p in rgb] == [p.stem for p in body]
    engine = cv2.DISOpticalFlow_create(cv2.DISOPTICAL_FLOW_PRESET_FAST)
    tail = deque(maxlen=LAG)
    table = []
    for photo, z, robot in zip(rgb, depth, body):
        grey = cv2.imread(str(photo), cv2.IMREAD_REDUCED_GRAYSCALE_4)
        assert grey.shape == (120, 160)
        rendered = cv2.imread(str(robot), cv2.IMREAD_REDUCED_GRAYSCALE_4)
        mask = cv2.erode(rendered, np.ones((5, 5), np.uint8)) > 246
        denoised = cv2.GaussianBlur(grey, (3, 3), 0)
        envelope = cv2.GaussianBlur(denoised, (13, 13), 0)
        local = cv2.addWeighted(denoised, 2, envelope, -2, 128)
        edges = (
            cv2.morphologyEx(denoised, cv2.MORPH_GRADIENT, np.ones((3, 3), np.uint8))
            > 13
        )
        now = (denoised, depth_at(z), mask, local, edges)
        table.append(observe(now, tail[0] if tail else now, engine))
        tail.append(now)
    return np.array(table, dtype=np.float64)


def measurements(trial, cache):
    path = cache / (trial.name + ".flow.npy") if cache else None
    if path and path.is_file():
        result = np.load(path, allow_pickle=False)
        assert len(result) == len(paths(trial)[0])
        return result
    result = extract(trial)
    if path:
        np.save(path, result, allow_pickle=False)
    return result


def sample(trial, cache):
    m = measurements(trial, cache)
    # No future frames, trial numbers, shelf IDs or outcome labels in features.
    position = np.load(trial / "joint_state_positions.npy", allow_pickle=False)
    names = np.load(trial / "joint_names.npy", allow_pickle=False)
    keep = [
        list(names).index(j.encode())
        for j in (
            "torso_lift_joint",
            "arm_lift_joint",
            "arm_flex_joint",
            "wrist_flex_joint",
            "wrist_roll_joint",
            "hand_motor_joint",
        )
    ]
    p = position[:, keep]
    d = p - previous(p)
    f = np.load(trial / "wrench.npy", allow_pickle=False)
    assert len(f) == len(m) == len(p)
    # Robot kinematics and camera pose give a reference for camera shake.
    extrinsic = np.load(trial / "camera_matrix.npy", allow_pickle=False)
    assert extrinsic.shape == (len(p), 4, 4)
    camera = extrinsic[:, :3, 3]
    step = camera - previous(camera)
    features = np.column_stack(
        (
            p,
            d,
            np.abs(d),
            p - previous(p, 2),
            step,
            np.abs(step),
            np.full(len(p), m[0, 3]),
            previous(m[:, 3:5]),
        )
    )
    assert np.isfinite(features).all() and np.isfinite(f).all()
    # Pixel changes beyond the arm motion can also arise from illumination.
    valid = (m[:, 3] >= 2) & (m[:, 4] >= 6)
    ready = (np.arange(len(p)) >= LAG) & np.logical_and.reduce(
        [previous(valid, k) for k in range(LAG + 1)]
    )
    return {
        "path": trial,
        "x": features,
        "motion": m[:, 0],
        "z": m,
        "ready": ready,
        "grip": p[:, -1],
        "force": np.linalg.norm((f - previous(f))[:, :3], axis=1),
    }


def fit(train):
    rows = [r["x"][r["ready"]] for r in train]
    targets = [r["motion"][r["ready"]] for r in train]
    model = ExtraTreesRegressor(
        n_estimators=64, max_depth=12, min_samples_leaf=10, random_state=101, n_jobs=1
    )
    return model.fit(np.vstack(rows), np.concatenate(targets))


def models(training):
    """Estimate normal movement and the size of the usual prediction error.

    Training samples for the scale model come from trials not seen when
    fitting each movement model. Test annotations never enter either fit.
    """
    fold_residuals = []
    for tr, valid in KFold(5, shuffle=True, random_state=17).split(training):
        predictor = fit([training[i] for i in tr])
        for i in valid:
            s = training[i]
            error = np.abs(s["motion"] - predictor.predict(s["x"]))
            fold_residuals.append({"x": s["x"], "ready": s["ready"], "motion": error})
    return fit(training), fit(fold_residuals)


def estimate(model, scale, sample):
    sample["expected"] = model.predict(sample["x"])
    residual = sample["motion"] - sample["expected"]
    # Avoid dividing by zero when the scene is still. Units are percentage points.
    sample["noise"] = scale.predict(sample["x"]) + 0.35
    sample["extra"] = np.maximum(0, residual) / sample["noise"]
    # Suppress single-frame spikes. Two of the last three frames must agree.
    value = np.where(sample["ready"], sample["extra"], 0)
    sample["score"] = np.median(
        np.array([value, previous(value, 1), previous(value, 2)]), axis=0
    )


def evaluate(samples, limit):
    stats = {
        "events": 0,
        "hits": 0,
        "normal": 0,
        "false_alarms": 0,
        "anomalous": 0,
        "overlap": 0,
        "frames": 0,
        "flagged": 0,
        "flagged_in_event": 0,
        "marked": 0,
        "invalid": 0,
    }
    for s in samples:
        truth = np.zeros(len(s["x"]), bool)
        spans = json.loads((s["path"] / "annotation.json").read_text()).get(
            "Anomalies", []
        )
        detected = s["ready"] & (s["score"] > limit)
        for a, b in spans:
            truth[a : b + 1] = True
            stats["hits"] += int(detected[a : b + 1].any())
            stats["events"] += 1
        stats["frames"] += len(truth)
        stats["flagged"] += int(detected.sum())
        stats["flagged_in_event"] += int((detected & truth).sum())
        stats["invalid"] += int((~s["ready"]).sum())
        stats["marked"] += int(truth.sum())
        if spans:
            stats["anomalous"] += 1
            stats["overlap"] += int((truth & detected).any())
        else:
            stats["normal"] += 1
            stats["false_alarms"] += int(detected.any())

    print("Test", json.dumps(stats, sort_keys=True))
    return stats


def collect(root, cache, split):
    if cache:
        cache.mkdir(exist_ok=True, parents=True)
    with ThreadPoolExecutor(7) as pool:
        return list(
            pool.map(lambda p: sample(p, cache), sorted((root / split).glob("trial_*")))
        )


def build_model(root, cache):
    train, validation, test = [
        collect(root, cache, k) for k in ["train", "validation", "test"]
    ]
    assert (len(train), len(validation), len(test)) == (48, 6, 67)
    assert len({item["path"].name for item in train + validation + test}) == 121
    model, scale = models(train)
    for item in validation + test:
        estimate(model, scale, item)
    calibration = np.concatenate([s["score"][s["ready"]] for s in validation])
    levels = []
    for quantile in [0.95, 0.975, 1.0]:
        limit = float(np.quantile(calibration, quantile))
        print("Validation quantile", quantile, limit)
        counts = evaluate(test, limit)
        levels.append(dict(limit=limit, quantile=quantile, **counts))
    return levels, test


CASES = {
    "fall": (48, 260, 389),
    "neighbour": (51, 310, 424),
    "lean": (53, 158, 401),
    "blind": (113, 192, 406),
    "steady": (52, 267, 424),
}


def pack_case(output, name, sample, levels):
    trial, first, last = CASES[name]
    path = sample["path"]
    rgb, depth, offset = paths(path)
    assert path.name == f"trial_{trial:03d}" and last < len(rgb)
    spans = json.loads((path / "annotation.json").read_text()).get("Anomalies", [])
    meta = {
        "key": name,
        "source": "HSR",
        "trial": trial,
        "rawStart": offset,
        "hz": 24,
        "stride": 1,
        "illustrative": True,
        "spans": spans,
        "intrinsic": K,
        "pivot": 788,
        "zRange": [410, 1150],
        "levels": levels,
        "lag": LAG,
    }

    def frames():
        for i in range(first, last + 1):
            valid = bool(sample["ready"][i])
            a = sample["z"][i]
            point = [int(a[5]), int(a[6]), 80, 80] if valid and a[7] >= 9 else None
            row = {
                "f": i,
                "motion": round(float(sample["motion"][i]), 4) if valid else None,
                "expected": round(float(sample["expected"][i]), 4),
                "extra": float(sample["score"][i]) if valid else None,
                "spread": round(float(sample["noise"][i]), 4),
                "wrist": round(float(sample["force"][i]), 5),
                "grip": round(float(sample["grip"][i]), 4),
                "focus": point,
                "valid": valid,
            }
            yield row, cv2.imread(str(rgb[i])), None, depth_at(depth[i])

    pack(output / (name + ".bin"), meta, frames())


if __name__ == "__main__":
    parser = argparse.ArgumentParser(description=__doc__)
    parser.add_argument("root", type=Path)
    parser.add_argument("output", type=Path)
    args = parser.parse_args()
    cv2.setNumThreads(1)
    levels, tests = build_model(args.root, None)
    for key, (trial_id, *_) in CASES.items():
        pack_case(
            args.output,
            key,
            next(r for r in tests if r["path"].name == f"trial_{trial_id:03d}"),
            levels,
        )
