"""Adapters for short, anonymous association trials.

Only in-memory detector lists go to a tracker. A new instance handles a single
second from one camera. The evaluator receives the two endpoint maps and discards
them immediately after aggregating the counts. Nothing here reads a video.
"""
import inspect
from math import isfinite
from importlib.metadata import version

EXTERNAL = ("SORTTracker", "ByteTrackTracker", "OCSORTTracker", "BoTSORTTracker", "CBIoUTracker")
POLICIES = ("recovery",) + EXTERNAL
STARTS = ("direct", "repeat")
FIELDS = ("reference", "paired", "start", "end", "ready", "retained", "elsewhere", "unverified", "ended")
OPTIONS = dict(frame_rate=5, lost_track_buffer=30, minimum_consecutive_frames=1,
               track_activation_threshold=.25, high_conf_det_threshold=.25, enable_cmc=False)


def check(ok, message):
    if not ok:
        raise ValueError(message)


def verify_window(window):
    """Position and reference identifiers are never included in error messages."""
    check(type(window) is dict and set(window) == {"frames", "checks", "verified"}, "Unexpected window")
    frames = window["frames"]
    check(type(frames) is list and len(frames) == 6, "Expected six ticks")
    for boxes in frames:
        check(type(boxes) is list and len(boxes) < 10000, "Invalid candidate list")
        for row in boxes:
            check(type(row) is list and len(row) == 5 and
                  all(type(x) in (float, int) and isfinite(x) for x in row), "Invalid prediction")
            p, x, y, r, b = row
            check(.15 <= p <= 1 and 0 <= x < r <= 1920 and 0 <= y < b <= 1080,
                  "Prediction outside the source or score range")

    def strong(t, idx):
        return type(idx) is int and 0 <= idx < len(frames[t]) and frames[t][idx][0] >= .35

    verified = window["verified"]
    check(type(verified) is list and all(strong(-1, i) for i in verified)
          and len(verified) == len(set(verified)), "Invalid endpoint assignment")
    pairs = window["checks"]
    check(type(pairs) is list and all(type(pair) is list and len(pair) == 2 and
          (pair[0] is None or strong(0, pair[0])) and
          (pair[1] is None or (strong(-1, pair[1]) and pair[1] in verified))
          for pair in pairs), "Invalid reference pair")
    for side in (0, 1):
        seen = [pair[side] for pair in pairs if pair[side] is not None]
        check(len(set(seen)) == len(seen), "Duplicate endpoint")


def count(window, first, last):
    """Missing observations and missing numbers are distinct from wrong endpoints."""
    for ids, entries in [(first, window["frames"][0]), (last, window["frames"][5])]:
        check(type(ids) is dict and all(
            type(i) is int and 0 <= i < len(entries) and type(t) is int and t >= 0
            for i, t in ids.items()), "Invalid endpoint map")
        check(len(ids) == len(set(ids.values())), "Duplicate track number")
    final = {value: idx for idx, value in last.items()}
    pairs = [(a, b) for a, b in window["checks"] if a is not None and b is not None]
    start = end = ready = retained = elsewhere = unverified = ended = 0
    for i, j in pairs:
        end += int(j in last)
        if i not in first:
            continue
        start += 1
        ready += int(j in last)
        where = final.get(first[i])
        if where is None:
            ended += 1
        elif where == j:
            retained += 1
        elif where in window["verified"]:
            elsewhere += 1
        else:
            unverified += 1
    return [len(window["checks"]), len(pairs), start, end, ready, retained,
            elsewhere, unverified, ended]


def factory():
    """Use a pinned external API. No optional appearance or camera model is configured."""
    import trackers
    import supervision as sv
    import numpy as np
    check(version("trackers") == "2.7.1" and version("supervision") == "0.33.4",
          "Expected trackers 2.7.1 and supervision 0.33.4")
    builds = {}
    for key in EXTERNAL:
        klass = getattr(trackers, key)
        offered = inspect.signature(klass).parameters
        selected = {k: v for k, v in OPTIONS.items() if k in offered}
        check({"frame_rate", "lost_track_buffer", "minimum_consecutive_frames"} <= selected.keys(),
              "Unexpected tracker signature")
        check(("enable_cmc" in selected) == (key in ("OCSORTTracker", "BoTSORTTracker")),
              "Unexpected camera options")
        builds[key] = (klass, selected)

    def detect(rows):
        if not rows:
            return sv.Detections.empty()
        a = np.array(rows, dtype=np.float64)
        return sv.Detections(xyxy=a[:, 1:].copy(), confidence=a[:, 0].copy(),
                             class_id=np.zeros(len(rows), dtype=np.int32),
                             data={"entry": np.arange(len(rows))})

    def identifiers(boxes, tracked):
        if not len(tracked):
            return {}
        check(tracked.tracker_id is not None and tracked.tracker_id.shape == (len(tracked),) and
              np.issubdtype(tracked.tracker_id.dtype, np.integer), "Invalid track numbers")
        ids = tracked.data.get("entry")
        check(ids is not None and ids.shape == (len(tracked),) and
              np.issubdtype(ids.dtype, np.integer) and len(ids) == len(set(ids.tolist())),
              "Lost or duplicate detection indices")
        check(all(0 <= i < len(boxes) for i in ids.tolist()), "Invalid detection index")
        a = np.array(boxes, dtype=np.float64)[ids]
        check(np.isfinite(tracked.xyxy).all() and np.isfinite(tracked.confidence).all()
              and np.array_equal(a[:, 1:], tracked.xyxy)
              and np.array_equal(a[:, 0], tracked.confidence), "Changed endpoint detections")
        check((tracked.tracker_id >= -1).all(), "Unknown placeholder number")
        result = {i: v for i, v in zip(ids.tolist(), tracked.tracker_id.tolist()) if v >= 0}
        check(len(result) == len(set(result.values())), "Duplicate track number")
        return result

    def endpoints(frames, method, omitted, start):
        check(method in builds and start in STARTS and type(omitted) is int and
              0 <= omitted <= 4 and len(frames) == 6, "Invalid condition")
        cls, options = builds[method]
        engine = cls(**options)
        if start == "repeat":
            engine.update(detect(frames[0]))
        first = identifiers(frames[0], engine.update(detect(frames[0])))
        for j in (1, 2, 3, 4):
            engine.update(detect(frames[j] if j <= 4-omitted else []))
        last = identifiers(frames[5], engine.update(detect(frames[5])))
        return first, last

    return endpoints
