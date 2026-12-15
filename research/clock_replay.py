"""Stage the exact four-video monitor for both published timing studies.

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
    return files, trace["sourceSHA256"]


def stage(name="clock-v1", root=ROOT, *, slots=False):
    if not re.fullmatch(r"[a-z][a-z0-9-]{0,39}", name):
        raise ValueError("Use a short folder name, for example clock-v1")
    work = root / "work"
    dest = work / name
    if work.resolve() != work or dest.is_symlink() or dest.exists():
        raise ValueError("Choose a new directory inside work/ with no symbolic links")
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
    cli.add_argument("--slots", action="store_true", help="Restore the panel used in the 16-run scheduling study")
    args = cli.parse_args()
    try:
        directory, count = stage(args.name or ("slot-v1" if args.slots else "clock-v1"), slots=args.slots)
    except (OSError, ValueError, KeyError) as e:
        sys.exit(str(e))
    print("Historical reproduction only. Use the four bundled public clips.")
    print(count, "source hashes checked. Switch to", directory)
