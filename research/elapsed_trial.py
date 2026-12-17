"""Compare measured and equal time steps on the same anonymous inputs.

Run one camera/detector pair. The optional external implementation is launched
in its own Python interpreter and returns only transient row associations.
No raw observations, reference keys, serial numbers or image paths are saved.
"""
from argparse import ArgumentParser
from contextlib import contextmanager
import json
import os
from pathlib import Path
import platform
import subprocess
import sys
import warnings

if __package__:
    from . import bands_trial as base, bands_inputs as data, bands_score as score
    from . import bands_methods as methods, elapsed_peer as bridge
else:
    import bands_trial as base, bands_inputs as data, bands_score as score
    import bands_methods as methods, elapsed_peer as bridge

check = data.check
HERE = Path(__file__).resolve().parent
PLAN = HERE / "elapsed-plan.json"
PIN = bridge.PIN
RULES = ("local", "byte", "oc", "arc", "mean", "timed")
SHIFTED = ("early", "late", "edges")
REGULAR = dict(dense="6", even="3", two="2", one="1")
CASES = ("dense", "even", *SHIFTED, "two", "one")
PRIMARY = "earlyMask"
RUNS = ("elapsed_peer.py", "elapsed_trial.py")


def encoded(item):
    return (json.dumps(item, allow_nan=False, separators=(",", ":"), sort_keys=True) + "\n").encode()


def program():
    return {name: data.sha((HERE / name).read_bytes()) for name in RUNS}


def protocol():
    raw = PLAN.read_bytes()
    check(data.sha(raw) == PIN, "Unexpected time plan")
    design = json.loads(raw)
    data.protocol()
    for name, fingerprint in design["pins"].items():
        check(data.sha((data.ROOT / name).read_bytes()) == fingerprint, "Changed input: " + name)
    check(tuple(design["methods"]) == RULES and tuple(design["schedules"]) == CASES
          and tuple(design["outcomes"]) == data.OUTCOMES and
          design["primary"]["schedule"] + "Mask" == PRIMARY, "Check clock design")
    for name, ticks in design["schedules"].items():
        actual = bridge.elapsed(ticks, True)
        fixed = bridge.elapsed(ticks, False)
        check((actual != fixed) == (name in SHIFTED), "Unexpected timing contrast")
        if name in SHIFTED:
            check(ticks[:4] == [-6, -4, -2, 0] and len(ticks) == 7, "Different history")
        else:
            old = data.schedule("clear" + REGULAR[name])
            check(ticks == [k for k, _, _ in old], "Unexpected uniform schedule")
    return design


def reference(camera, model):
    rows = json.loads((HERE / "bands-runs.json").read_bytes())
    old, = [r for r in rows if r["camera"] == camera and r["model"] == model]
    return old


def scenarios(design):
    for name, ticks in design["schedules"].items():
        for masked in (False, True):
            if masked and name == "one":
                continue
            yield name + ("Mask" if masked else ""), ticks, masked


def setup(camera, model):
    spec = protocol()
    check(camera in data.CAMERAS and model in spec["selection"]["models"], "Trial scope")
    return spec, reference(camera, model), program()


@contextmanager
def companion(interpreter):
    """No network, shell, input files or direct tracker dependency for the scorer."""
    app = Path(interpreter).absolute()
    check(app.is_file() and os.access(app, os.X_OK), "Supply the extra environment's Python")
    env = {k: os.environ[k] for k in ("PATH", "TMPDIR", "TEMP", "TMP", "SYSTEMROOT",
                                      "LANG", "LC_ALL") if k in os.environ}
    with subprocess.Popen([str(app), "-I", str(HERE / "elapsed_peer.py"), "--stdio"],
                          stdin=subprocess.PIPE, stdout=subprocess.PIPE, env=env) as child:
        def read(limit):
            row = child.stdout.readline(limit)
            check(row.endswith(b"\n"), "Incomplete response from the local package")
            return json.loads(row)

        def associate(seq):
            line = encoded([[tick for tick, _, _ in seq], [rows for _, rows, _ in seq]])
            child.stdin.write(line)
            child.stdin.flush()
            entries = read(1 << 18)
            check(type(entries) is list and len(entries) == 2, "Paired decisions required")
            result = []
            for arm in entries:
                check(type(arm) is list and all(type(pair) is list and len(pair) == 2 and
                      all(type(x) is int for x in pair) for pair in arm) and
                      len(arm) == len(dict(arm)), "Invalid row assignment")
                result.append(dict(arm))
            return result
        try:
            check(read(512) == {"plan": PIN, "package": "8.4.244"}, "Companion version")
            yield associate
        finally:
            child.stdin.close()
            check(child.wait(30) == 0, "Local tracker exited abnormally")


def compare(memory, start, design, run, local, extra):
    left, right = (memory[6 * t, False] for t in (start, start + 1))
    histories = {}
    results = {}
    for case, ticks, masked in scenarios(design):
        sequence = [(k, memory[6 * start + k, masked and 0 < k < 6], False) for k in ticks]
        check(sequence[len(ticks) // 2][1] is left and sequence[-1][1] is right, "Endpoint drift")
        mean, timed = extra(sequence)
        if bridge.elapsed(ticks, False) == bridge.elapsed(ticks, True):
            check(mean == timed, "Equal clock gave different assignments")
        out = dict(local=local(sequence), byte=run("byte", sequence), oc=run("oc", sequence),
                   arc=run("arc", sequence), mean=mean, timed=timed)
        for method, answer in out.items():
            methods.validate(answer, left, right)
            key = tuple(k for k in ticks if k <= 0), method
            check(set(answer) == histories.setdefault(key, set(answer)), "Future altered start set")
        check(set(mean) == set(timed), "Start set depended on future intervals")
        results[case] = out
    return results


def grid():
    return [[0] * 6 for _ in range(6)]


def empty(design):
    def tables():
        return {method: grid() for method in RULES}

    return dict(comparisons={name: tables() for name, _, _ in scenarios(design)},
                phase={k + suffix: tables() for k in SHIFTED for suffix in ("", "Mask")},
                blocks={}, windows=0)


def add(total, start, scores):
    """Each table is [before][after]. Both indices use the same six outcome types."""
    for case, values in scores.items():
        right = values["timed"]
        for method, before in values.items():
            check((before == 0) == (right == 0), "Availability changed")
            total["comparisons"][case][method][before][right] += 1
            if case in total["phase"]:
                baseline = "evenMask" if case.endswith("Mask") else "even"
                earlier = scores[baseline][method]
                check((earlier < 2) == (before < 2), "Irregular future changed admission")
                total["phase"][case][method][earlier][before] += 1
    before, after = (scores[PRIMARY][k] for k in ("mean", "timed"))
    block = total["blocks"].setdefault(str(start // 30), [0, 0, 0, 0])
    block[0] += 1
    block[1] += int(before == 5 and after == 5)
    block[2] += int(before != 5 and after == 5)
    block[3] += int(before == 5 and after != 5)


def evaluate(memory, windows, design, run, local, extra):
    total = empty(design)
    for start, (pairs, labels) in windows.items():
        first, last = (data.bind(refs, memory[6 * t, False]) for refs, t in
                       zip(labels, (start, start + 1)))
        known = set(last.values())
        results = compare(memory, start, design, run, local, extra)
        for left, right, _ in pairs:
            a, b = first.get(left), last.get(right)
            scores = {case: {method: methods.classify(a, b, answer, known)
                             for method, answer in out.items()} for case, out in results.items()}
            add(total, start, scores)
        total["windows"] += 1
        if total["windows"] % 40 == 0:
            print("Windows", total["windows"], "/", len(windows), flush=True)
    return total


def synthetic(design, run, local, extra):
    """Only hand-written boxes. Include an empty frame and a complete blank sequence."""
    sample = {}
    for k in range(-6, 7):
        for m in (False, True):
            sample[k, m] = [] if k == 3 or (m and k > 1) else [
                [.89, 31 + k, 25, 65 + k, 98], [.82, 460, 140, 490, 204]]
    result = compare(sample, 0, design, run, local, extra)
    check(len(result) == 13 and result["even"]["timed"] == {0: 0, 1: 1}, "Synthetic control")
    empty_result = compare(dict.fromkeys(sample, []), 0, design, run, local, extra)
    check(all(not a for c in empty_result.values() for a in c.values()), "Unexpected empty link")


def validate_old(total, old):
    check(total["windows"] == old["counts"]["windows"], "Window count")
    counts = old["counts"]["groups"]["all"]
    for series, values in total["comparisons"].items():
        name = series.removesuffix("Mask")
        if name in REGULAR:
            previous = ("mask" if series.endswith("Mask") else "clear") + REGULAR[name]
            for rule in RULES[:4]:
                check([sum(row) for row in values[rule]] == counts[previous][rule],
                      f"Uniform reference changed for {series}/{rule}")


def trial(dataset, work, camera, model, peer, smoke):
    sys.addaudithook(base.reject)
    warnings.simplefilter("error", RuntimeWarning)
    design, previous, code = setup(camera, model)
    run = methods.synthetic()
    import cv2
    cv2.setNumThreads(0)
    cv2.ocl.setUseOpenCL(False)
    check(cv2.getNumThreads() == 1 and not cv2.ocl.useOpenCL(), "Use one CPU thread")
    with methods.native() as local, companion(peer) as extra:
        synthetic(design, run, local, extra)
        if smoke:
            print("Synthetic controls and optional package verified")
            return
        src = data.local.workspace(dataset)
        check(not (data.ROOT / "work" / work).exists(), "Choose a new private directory")
        dst = data.local.workspace(work, create=True)
        data.source.load(dataset, data.source.pinned())
        archive = data.source.annotations(src)
        windows, ticks, masks = data.geometry(archive, camera)
        check(len(ticks) == previous["frames"] and len(masks) == previous["masks"],
              "Unexpected observation count")
        memory, pixels, weights = base.inputs(src, camera, model, ticks, masks)

        def digest():
            return score.digest(sorted(memory.items()))

        before = digest()
        check(before == previous["boxesSHA256"] and pixels == previous["imagesSHA256"]
              and weights == previous["weights"], "Unmatched detector or frame fingerprints")
        print("Exact observations verified", camera, model, flush=True)
        totals = evaluate(memory, windows, design, run, local, extra)
        check(before == digest(), "Input changed during association")
    validate_old(totals, previous)
    check((design, previous, code) == setup(camera, model), "Files changed during the trial")
    raw = encoded(dict(schema=1, plan=PIN, source=code, camera=camera, model=model,
                       weights=weights, boxesSHA256=before, imagesSHA256=pixels,
                       platform=platform.system(), machine=platform.machine(),
                       python=platform.python_version(), totals=totals))
    data.local.save(dst / "counts.json", raw)
    print("Finished", camera, model, data.sha(raw), flush=True)


if __name__ == "__main__":
    parser = ArgumentParser(description=__doc__)
    parser.add_argument("--source", default="campus-v2")
    parser.add_argument("--run", metavar="NEW_DIR")
    parser.add_argument("--camera", type=int, choices=data.CAMERAS, default=17)
    parser.add_argument("--model", choices=("scale", "vehicle"), default="scale")
    parser.add_argument("--peer", required=True, metavar="EXTERNAL_PYTHON")
    parser.add_argument("--smoke", action="store_true", help="Use invented boxes only")
    args = parser.parse_args()
    if not args.smoke and not args.run:
        parser.error("Use --smoke or --run")
    trial(args.source, args.run, args.camera, args.model, args.peer, args.smoke)
