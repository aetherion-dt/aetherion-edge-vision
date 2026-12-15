"""Causal descriptors computed from a common sequence of joint samples."""

from dataclasses import dataclass
import math
import numpy as np

if __package__:
    from .action_inputs import PLAN
else:
    from action_inputs import PLAN


@dataclass(frozen=True)
class Posture:
    shape: np.ndarray
    position: tuple
    torso: float


SHAPE = ("tilt", "vertical", "shoulder_span", "hip_span", "knee_height",
         "ankle_height", "knee_offset", "ankle_offset", "knee_flexion",
         "low_wrist", "wrist_to_ankle", "knees_visible", "ankles_visible",
         "wrists_visible", "flexion_available")


def posture(frame, bottom):
    if frame is None:
        return None
    points = [(x*16/9, y) if p >= PLAN["jointCutoff"] and (not bottom or y < 1-bottom)
               else None for x, y, p in frame]
    if any(points[k] is None for k in (0, 1, 6, 7)):
        return None

    def center(a, b):
        return ((a[0]+b[0])/2, (a[1]+b[1])/2)

    shoulders = center(points[0], points[1])
    hips = center(points[6], points[7])
    size = math.dist(shoulders, hips)
    if size < PLAN["minTorso"]:
        return None

    def visible(indices):
        return [points[i] for i in indices if points[i] is not None]

    def avg(seq):
        return sum(seq) / len(seq) if seq else 0.0

    def relative(values):
        return avg(values) / size

    knees, ankles, wrists = (visible(k) for k in ((8, 9), (10, 11), (4, 5)))
    flexion = []
    for i in (0, 1):
        h, k, a = points[6+i], points[8+i], points[10+i]
        if k is None or a is None:
            continue
        den = math.dist(h, k)*math.dist(a, k)
        if den > 1e-8:
            # Straight leg = 0. More flexion increases this value.
            dot = (h[0]-k[0])*(a[0]-k[0]) + (h[1]-k[1])*(a[1]-k[1])
            flexion.append((1+dot/den)/2)
    d = [
        abs(shoulders[0]-hips[0])/size,
        (hips[1]-shoulders[1])/size,
        math.dist(points[0], points[1])/size,
        math.dist(points[6], points[7])/size,
        relative([p[1]-hips[1] for p in knees]),
        relative([p[1]-hips[1] for p in ankles]),
        relative([abs(p[0]-hips[0]) for p in knees]),
        relative([abs(p[0]-hips[0]) for p in ankles]),
        avg(flexion),
        max(((p[1]-hips[1])/size for p in wrists), default=0.0),
        min((math.dist(a, p)/size for p in wrists for a in ankles), default=0.0),
        len(knees)/2, len(ankles)/2, len(wrists)/2, len(flexion)/2,
    ]
    return Posture(np.array(d, dtype=np.float64), (shoulders[1], hips[1]), size)


def describe(history):
    # Center the local height coordinates before any normalization. A head
    # never sees absolute position, a sample index or the length of the clip.
    now = history[-1][1].shape
    time = np.array([i for i, _ in history], dtype=np.float64) / PLAN["rate"]
    time -= time.mean()
    shape = np.stack([pose.shape for _, pose in history])
    y = np.array([pose.position for _, pose in history])
    y -= y.mean(0)
    y /= sum(pose.torso for _, pose in history)/len(history)
    mean = shape.mean(0)
    centered = np.column_stack((shape-mean, y))
    std = np.sqrt((centered**2).mean(0))
    context = np.concatenate((now, mean, std))
    slope = np.zeros(centered.shape[1])
    if len(time) > 1:
        slope = np.clip(np.sum(time[:, None]*centered, axis=0)/np.sum(time*time), -5, 5)
    return np.concatenate((context, slope))


DIMS = {"instant": len(SHAPE), "context": 3*len(SHAPE)+2, "trend": 4*len(SHAPE)+4}


def describe_clip(poses, treatment):
    history, rows = [], []
    kept = restarts = 0
    for i, point in enumerate(poses):
        if i % treatment["stride"] != treatment["phase"]:
            continue
        kept += 1
        if point is None:
            continue
        if history and i-history[-1][0] > PLAN["rate"]*PLAN["resetSeconds"]:
            history = []
            restarts += 1
        history = [(j, p) for j, p in history if i-j <= PLAN["rate"]*PLAN["historySeconds"]]
        history.append((i, point))
        rows.append(describe(history))
    x = np.stack(rows) if rows else np.empty((0, DIMS["trend"]))
    return x, kept, restarts


def build(clips):
    datasets, stats = {}, {}
    for bottom in sorted(set(t["bottom"] for t in PLAN["conditions"])):
        poses = [[posture(frame, bottom) for frame in c.samples] for c in clips]
        for t in PLAN["conditions"]:
            if t["bottom"] != bottom:
                continue
            parts = [describe_clip(seq, t) for seq in poses]
            datasets[t["name"]] = [p[0] for p in parts]
            stats[t["name"]] = dict(sampled=sum(p[1] for p in parts),
                                    usable=sum(len(p[0]) for p in parts),
                                    underMinimum=sum(len(p[0]) < PLAN["pool"] for p in parts),
                                    restarts=sum(p[2] for p in parts))
    return datasets, stats
