"""Evaluate previous observations and initialization controls on common one-second windows.

The only material retained in the output is counts and reproducibility metadata.
The prior full detector replay provides six ticks per window at 5 Hz. A buffer
keeps only the preceding window, and drops it at each series boundary.
"""
import argparse
from contextlib import contextmanager
from importlib.metadata import version
import inspect
import json
import platform
import subprocess
import sys
import warnings

if __package__:
    from . import association_trial as base, verify_association as previous
else:
    import association_trial as base
    import verify_association as previous

check, sha, ROOT, local = base.check, base.sha, base.ROOT, base.local
rules = base.rules
EXTERNAL, OPTIONS = rules.EXTERNAL, rules.OPTIONS
PLAN = ROOT / "research/prefix-plan.json"
DIGEST = "6048a2d63cdcb0fd4a21c6db2ca5436e15882109282c24d52c1182e98c0dfbab"
NODE = ROOT / "research/prefix-native.cjs"
CONDITIONS = ("direct", "repeat", "empty", "previous", "second")
MAIN = (17, 24)
STARTS = tuple(range(181, 194))


def protocol():
    payload = PLAN.read_bytes()
    check(sha(payload) == DIGEST, "Unknown prefix protocol")
    spec = json.loads(payload)
    for name, expected in spec["pins"].items():
        check(sha((ROOT / name).read_bytes()) == expected, "Changed comparison inputs")
    check(spec["conditions"] == list(CONDITIONS) and spec["metrics"] == list(rules.FIELDS) and
          spec["methods"] == list(rules.POLICIES) and spec["sample"]["cameras"] == list(MAIN)
          and spec["sample"]["starts"] == [STARTS[0], STARTS[-1]], "Protocol mismatch")
    return spec


def reference():
    protocol()
    data = previous.derive()
    check(previous.encoded(data) == previous.REPORT.read_bytes(), "Startup controls changed")
    return data


def pins():
    files = [PLAN, NODE, ROOT / "research/prefix_trial.py", previous.SOURCE, previous.REPORT]
    return dict(base.pins(), **{p.relative_to(ROOT).as_posix(): sha(p.read_bytes()) for p in files})


def histories(before, frames):
    check(type(before) is list and len(before) == 5, "Expected five preceding ticks")
    # Validate the earlier samples with the same schema as the reference inputs.
    rules.verify_window({"frames": before + [frames[0]], "verified": [], "checks": []})
    return ([], [frames[0]], [[]], [before[-1]], before)


def external_factory():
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

    def endpoints(frames, method, omitted, lead):
        check(method in builds and type(lead) is list and len(lead) in (0, 1, 5) and type(omitted) is int and
              0 <= omitted <= 4 and len(frames) == 6, "Invalid condition")
        cls, options = builds[method]
        engine = cls(**options)
        for boxes in lead:
            engine.update(detect(boxes))
        first = identifiers(frames[0], engine.update(detect(frames[0])))
        for j in (1, 2, 3, 4):
            engine.update(detect(frames[j] if j <= 4-omitted else []))
        last = identifiers(frames[5], engine.update(detect(frames[5])))
        return first, last

    return endpoints


@contextmanager
def native():
    with subprocess.Popen(["node", str(NODE)], stdin=subprocess.PIPE, stdout=subprocess.PIPE,
                          text=True, encoding="utf-8") as node:
        def measure(window):
            node.stdin.write(json.dumps(window, separators=(",", ":"), allow_nan=False)+"\n")
            node.stdin.flush()
            reply = node.stdout.readline(4096)
            check(reply.endswith("\n"), "Missing local counts")
            return json.loads(reply)
        try:
            yield measure
            node.stdin.close()
            check(not node.stdout.read(1) and node.wait(timeout=15) == 0, "Local run failed")
        finally:
            if node.poll() is None:
                node.kill()


def score(before, window, browser, endpoints):
    rules.verify_window(window)
    frames = window["frames"]
    leads = histories(before, frames)
    local_counts = browser(dict(window, before=before))
    check(len(local_counts) == len(CONDITIONS), "Missing local history")
    result = []
    for j, history in enumerate(leads):
        by_gap = []
        for omitted in range(5):
            methods = [local_counts[j][omitted]]
            for name in EXTERNAL:
                first, last = endpoints(frames, name, omitted, history)
                methods.append(rules.count(window, first, last))
            by_gap.append(methods)
        result.append(by_gap)
    return result


def paired_windows(name, evaluator):
    """Neighboring windows share one boundary tick. Never carry state across series."""
    buffer = None
    pos = 0

    def visit(window):
        nonlocal buffer, pos
        rules.verify_window(window)
        frames = window["frames"]
        check(pos < 14, "Unexpected window count")
        if pos == 0:
            result = None
        else:
            check(buffer is not None and frames[0] == buffer[-1], "Camera or time mismatch")
            result = evaluator(buffer[:-1], window)
        buffer = frames
        pos += 1
        return result

    for seq in base.source_windows(name, visit):
        items = seq["windows"]
        check(pos == len(items) == 14 and items[0] is None and
              all(v is not None for v in items[1:]), "Incomplete timeline")
        buffer = None
        pos = 0
        yield dict(seq, windows=items[1:])


def trial(name):
    warnings.simplefilter("error", RuntimeWarning)
    sys.addaudithook(base.reject_network)
    reference()
    path = local.workspace(name) / "prefix-runs.json"
    check(not path.exists(), "Use a new run directory")
    versions = {k: version("opencv-python" if k == "opencv" else k) for k in base.VERSIONS}
    check(versions == base.VERSIONS, "Version mismatch")
    import numpy
    versions.update(python=platform.python_version(), system=platform.system(), arch=platform.machine(),
                    blas=numpy.__config__.CONFIG["Build Dependencies"]["blas"]["name"],
                    node=subprocess.check_output(["node", "-v"], timeout=25).decode().strip())
    signatures = pins()
    external = external_factory()
    with native() as browser:
        sequences = list(paired_windows(name, lambda a, b: score(a, b, browser, external)))
    check(pins() == signatures, "Source changed during measurement")
    payload = dict(schema=1, sourceSHA256=signatures, planSHA256=DIGEST, versions=versions,
                   fields=rules.FIELDS, policies=rules.POLICIES, conditions=CONDITIONS, runs=sequences)
    local.save(path, (json.dumps(payload, separators=(",", ":"), allow_nan=False)+"\n").encode())
    print("Saved counts for 234 common windows without coordinates, routes or individual identifiers")


if __name__ == "__main__":
    parser = argparse.ArgumentParser(description=__doc__)
    parser.add_argument("--run", metavar="NAME", required=True)
    try:
        trial(parser.parse_args().run)
    except (RuntimeWarning, AssertionError, ValueError, OSError, TypeError,
            LookupError, ImportError, subprocess.SubprocessError) as error:
        sys.exit(str(error))
