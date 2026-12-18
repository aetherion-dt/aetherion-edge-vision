"""Stage the exact public monitor inputs for the clock, turn or worker study.

Writes to a new subdirectory of work/. No network requests, Git or camera.
Only public inputs are staged. Model preparation is a separate command.
"""
import argparse
from pathlib import Path
import re
import shutil
import sys
from tempfile import TemporaryDirectory

if __package__:
    from . import package_demo, verify_viewport as view
else:
    import package_demo
    import verify_viewport as view

clock = view.clock
ROOT = clock.ROOT


def sources():
    pilot, followup = clock.read(clock.TRACES), clock.read(view.TRACES)
    clock.require(pilot["revision"] == clock.PILOT_REVISION, "Unexpected pilot revision")
    clock.require(clock.derive(clock.TRACES) == clock.REPORT.read_bytes(), "Check the pilot")
    clock.require(view.derive(view.TRACES) == view.REPORT.read_bytes(), "Check the follow-up")
    inventory = package_demo.inventory()
    routes = set(clock.read(clock.local_source(pilot, "public-files.json")))
    clock.require(routes <= package_demo.PUBLIC, "Historical routes include a nonpublic file")
    required = routes | clock.SOFTWARE | view.SOURCES | {
        "research/frame-clock-runs.json", "research/viewport-runs.json",
        "research/verify_frame_clock.py", "research/verify_viewport.py",
        "outputs/frame-clock.json",
        "outputs/viewport-study.json", "LICENSE", "media/SOURCES.md",
        "media/SOURCES.ko.md", "media/SOURCES.ja.md",
    }
    files = {key: inventory[key] for key in required}
    for key in clock.PILOT_INPUTS:
        files[key] = clock.local_source(pilot, key)
        files["research/clock-v1/" + key + ".txt"] = files[key]
    return files, {**pilot["sourceSHA256"], **followup["sourceSHA256"]}


def slot_sources():
    if __package__:
        from . import verify_slots as slots
    else:
        import verify_slots as slots
    trace = clock.read(slots.TRACES)
    clock.require(trace["revision"] == slots.MEASURED, "Unexpected channel experiment")
    clock.require(slots.derive(slots.TRACES) == slots.REPORT.read_bytes(), "Check scheduling report")
    inventory = package_demo.inventory()
    required = set(package_demo.PUBLIC) | slots.SOFTWARE | {
        "LICENSE", "media/SOURCES.md", "media/SOURCES.ko.md", "media/SOURCES.ja.md",
        "research/verify_frame_clock.py", "research/verify_slots.py",
        "research/slot-runs.json", "public-files.json",
    }
    files = {key: inventory[key] for key in required}
    for key in slots.PANEL:
        files[key] = slots.local_source(trace, key)
        files["research/slot-v1/"+key+".txt"] = files[key]
    return shared_ui(files, trace, slots.MEASURED)


def shared_ui(files, trace, revision):
    for key in clock.SHARED_UI:
        files[key] = clock.measured_ui(trace, key, revision)
        files["research/clock-v1/" + key + ".txt"] = files[key]
    return files, trace["sourceSHA256"]


def worker_sources():
    if __package__:
        from . import verify_workers as study
    else:
        import verify_workers as study
    trace = clock.read(study.TRACES)
    clock.require(trace["revision"] == study.MEASURED, "Unexpected worker experiment")
    clock.require(study.derive(study.TRACES) == study.REPORT.read_bytes(), "Check worker report")
    inventory = package_demo.inventory()
    required = set(package_demo.PUBLIC) | study.SOFTWARE | {
        "LICENSE", "media/SOURCES.md", "media/SOURCES.ko.md", "media/SOURCES.ja.md",
        "research/verify_frame_clock.py", "research/verify_slots.py",
        "research/verify_workers.py", "research/worker-runs.json",
        "research/check-workers.cjs", "research/check-worker-results.cjs",
        "outputs/worker-study.json", "public-files.json",
    }
    files = {key: inventory[key] for key in required}
    for key in (study.RUNNER, "dispatch.html", "dispatch.js"):
        files[key] = study.measured_source(trace, key)
        files[files[key].relative_to(ROOT).as_posix()] = files[key]
    return shared_ui(files, trace, study.MEASURED)


def stage(name="clock-v1", root=ROOT, *, slots=False, workers=False):
    if not re.fullmatch(r"[a-z][a-z0-9-]{0,39}", name):
        raise ValueError("Use a short folder name, for example clock-v1")
    work = root / "work"
    dest = work / name
    if work.resolve() != work or dest.is_symlink() or dest.exists():
        raise ValueError("Choose a new directory inside work/ with no symbolic links")
    clock.require(not (slots and workers), "Choose one comparison")
    if workers:
        inputs, expected = worker_sources()
    else:
        inputs, expected = slot_sources() if slots else sources()
    work.mkdir(exist_ok=True)
    with TemporaryDirectory(dir=work) as temp:
        folder = Path(temp) / "replay"
        for key, src in sorted(inputs.items()):
            target = folder / key
            target.parent.mkdir(parents=True, exist_ok=True)
            shutil.copyfile(src, target)
        for key, digest in expected.items():
            clock.require(clock.sha(folder/key) == digest, "Changed input during staging")
        if dest.exists() or dest.is_symlink():
            raise FileExistsError(dest)
        folder.rename(dest)
    return dest, len(expected)


if __name__ == "__main__":
    cli = argparse.ArgumentParser(description=__doc__)
    cli.add_argument("name", nargs="?")
    mode = cli.add_mutually_exclusive_group()
    mode.add_argument("--slots", action="store_true", help="Restore the panel for the 16-run scheduling study")
    mode.add_argument("--workers", action="store_true", help="Restore the panel for the 56-run worker study")
    args = cli.parse_args()
    try:
        default = "worker-v1" if args.workers else "slot-v1" if args.slots else "clock-v1"
        directory, count = stage(args.name or default, slots=args.slots, workers=args.workers)
    except (OSError, ValueError, KeyError) as e:
        sys.exit(str(e))
    print("Historical reproduction only. Use the four bundled public clips.")
    print(count, "source hashes checked. Switch to", directory)
