"""Causal box-only adapters. Do not carry state outside a single pair window."""
from contextlib import contextmanager
from importlib.metadata import version
import inspect
import json
import subprocess

if __package__:
    from . import bands_inputs as data, tracker_rules
else:
    import bands_inputs as data, tracker_rules

check = data.check
SCRIPT = data.ROOT / "research/bands-native.cjs"
VERSIONS = dict(numpy="2.2.6", supervision="0.33.4", scipy="1.18.1", arcsort="0.1.1",
                lap="0.5.14", loguru="0.8.0", trackers="2.7.1", onnxruntime="1.32.0",
                **{"opencv-python": "4.12.0.88", "pyyaml": "6.0.5"})


def validate(links, a, b):
    ok = all(type(i) is int and type(j) is int and 0 <= i < len(a) and -1 <= j < len(b)
             for i, j in links.items())
    dest = [v for v in links.values() if v != -1]
    check(ok and len(dest) == len(set(dest)), "Invalid transient association")
    return links


def connect(first, last):
    for frame in (first, last):
        check(all(type(v) is int and v >= 0 for v in frame.values()) and
              len(frame) == len(set(frame.values())), "Invalid or repeated number")
    final = {v: k for k, v in last.items()}
    return {i: final.get(n, -1) for i, n in first.items()}


def classify(orig, dest, linked, known):
    if orig is None or dest is None:
        return 0
    if orig not in linked:
        return 1
    received = linked[orig]
    if received == -1:
        return 2
    if received == dest:
        return 5
    return 3 if received in known else 4


@contextmanager
def native():
    with subprocess.Popen(["node", str(SCRIPT)], stdin=subprocess.PIPE,
                          stdout=subprocess.PIPE, text=True) as task:
        def ask(sequence):
            ticks = [k for k, _, idle in sequence if not idle]
            frames = [rows for _, rows, idle in sequence if not idle]
            task.stdin.write(json.dumps(dict(ticks=ticks, frames=frames),
                                        allow_nan=False, separators=(",", ":"))+"\n")
            task.stdin.flush()
            answer = json.loads(task.stdout.readline())
            check(type(answer) is list and len(dict(answer)) == len(answer), "Node output")
            return dict(answer)
        try:
            yield ask
        finally:
            task.stdin.close()
            check(task.wait(15) == 0, "Local adapter failed")


def factory():
    check(all(version(k) == v for k, v in VERSIONS.items()), "Check locked wheels")
    import numpy as np
    import supervision as sv
    import trackers
    from arcsort import ARCTracker
    classes = {"byte": trackers.ByteTrackTracker, "oc": trackers.OCSORTTracker}

    def library(model, fps):
        cls = classes[model]
        args = dict(tracker_rules.OPTIONS, frame_rate=fps)
        opts = {k: v for k, v in args.items() if k in inspect.signature(cls).parameters}
        check(set(opts) == ({"frame_rate", "lost_track_buffer", "minimum_consecutive_frames",
                             "high_conf_det_threshold"} | ({"track_activation_threshold"}
                                                           if model == "byte" else {"enable_cmc"})),
              "Tracker API changed")
        tracker = cls(**opts)

        def step(boxes):
            if boxes:
                a = np.asarray(boxes, dtype=np.float64)
                batch = sv.Detections(xyxy=a[:, 1:].copy(), confidence=a[:, 0].copy(),
                                      class_id=np.zeros(len(a), dtype=np.int32),
                                      data={"entry": np.arange(len(a))})
            else:
                batch = sv.Detections.empty()
            out = tracker.update(batch)
            if not len(out):
                return {}
            idx = out.data.get("entry")
            ids = out.tracker_id
            check(boxes and idx is not None and ids is not None and
                  idx.shape == ids.shape == (len(out),) and
                  np.issubdtype(ids.dtype, np.integer) and np.issubdtype(idx.dtype, np.integer)
                  and min(idx) >= 0 and max(idx) < len(a) and len(set(idx.tolist())) == len(out)
                  and min(ids) >= -1 and np.array_equal(a[idx, 1:], out.xyxy)
                  and np.array_equal(a[idx, 0], out.confidence), "Lost detection index")
            return {i: n for i, n in zip(idx.tolist(), ids.tolist()) if n >= 0}

        return step

    def motion(model):
        enabled = model == "arc"
        tracker = ARCTracker(dict(track_high_thresh=.25, track_low_thresh=.15, new_track_thresh=.25,
                                  track_buffer=30, match_thresh=.25, min_hits=1, use_byte=True,
                                  use_imm=enabled, use_eiou=enabled,
                                  eiou=dict(mode="adaptive" if enabled else "fixed"),
                                  use_cmc=False, use_reid=False, use_gated_reid=False,
                                  output_box="detection"))
        check(not tracker.use_reid and not tracker.use_gated_reid and not tracker.use_cmc and
              tracker.use_imm == enabled and tracker.use_eiou == enabled and
              tracker.output_box == "detection", "Unexpected motion options")

        def step(boxes):
            a = np.array([[x, y, r, d, p, 0] for p, x, y, r, d in boxes],
                         dtype=np.float64).reshape(-1, 6)
            out = tracker.update(a.copy())
            check(out.shape == (len(out), 5) and np.isfinite(out).all(), "Invalid motion output")
            ids = {}
            for row in out:
                n = int(row[-1])
                exact = np.flatnonzero(np.all(a[:, :4] == row[:4], axis=1))
                check(len(exact) == 1 and int(exact[0]) not in ids and n == row[-1] and n >= 0,
                      "Ambiguous motion correspondence")
                ids[int(exact[0])] = n
            return ids

        return step

    def run(name, sequence):
        check(name in data.METHODS[1:], "Unexpected rule")
        fps = (len(sequence) - 1) // 2
        update = library(name, fps) if name in classes else motion(name)
        for tick, boxes, _ in sequence:
            m = update(boxes)
            if tick == 0:
                first = m
            if tick == 6:
                return connect(first, m)
        raise ValueError("Missing endpoint")

    return run


def compare(memory, start, js, run):
    left = memory[(6*start, False)]
    right = memory[(6*start+6, False)]
    for condition in data.RULES:
        seq = [(tick, [] if idle else memory[(start*6+tick, covered)], idle)
               for tick, covered, idle in data.schedule(condition)]
        check(next(rows for tick, rows, _ in seq if tick == 0) is left and seq[-1][1] is right,
              "Changed observations")
        for method in data.METHODS:
            links = js(seq) if method == "local" else run(method, seq)
            yield condition, method, validate(links, left, right)


def synthetic():
    """Do not read a single video frame until the public adapters agree on toy inputs."""
    run = factory()
    with native() as js:
        for empty in (False, True):
            memory = {(k, flag): [] if empty else [
                [.875, 16.125+k, 74.625, 52.875+k, 159.875],
                [.92, 416.875-k, 220.125, 476.25-k, 307.375],
            ] for k in range(13) for flag in (False, True)}
            responses = list(compare(memory, 1, js, run))
            check(len(responses) == 45, "Adapter count")
            for key, method, table in responses:
                if empty:
                    check(not table, "Empty frames must not generate links")
                elif key == "clear6":
                    check(table == {0: 0, 1: 1}, "Simple translation should be recoverable")
                elif key == "clear1" and method == "local":
                    check(table == {0: -1, 1: -1}, "Local timeout missing")
            for key in ("3", "Mask3"):
                target = "mask3" if key == "Mask3" else "clear3"
                both = [x for c, m, x in responses if c in ("clock"+key, target) and m == "local"]
                check(len(both) == 2 and both[0] == both[1], "Local clock control")
    return run


if __name__ == "__main__":
    synthetic()
    print("Two synthetic windows passed for nine schedules and five methods.")
