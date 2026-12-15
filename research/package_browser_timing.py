"""Build the standalone browser-timing-v1 release from an explicit file list."""
import argparse
from pathlib import Path
import zipfile

if __package__:
    from . import verify_browser_timing as audit
else:
    import verify_browser_timing as audit

STEM = "aetherion-browser-timing-v1"
TABLES = ("trace-index.csv", "all-channels.csv", "minute-totals.csv", "quality-checks.csv")
DATA = "data/browser-timing-v1"


def checksum_list(files):
    return "".join(f"{audit.digest(files[p])}  {p}\n" for p in sorted(files)).encode()


def release_files():
    audit.verify()
    names = [
        "LICENSE", "test_browser_timing_release.py", "research/verify_browser_timing.py",
        "research/package_browser_timing.py", "research/summarize_cadence.py",
        "research/cadence-plan.json", "research/crossover-plan.json",
        "research/opportunity-plan.json", "outputs/cadence.json", "outputs/crossover.json",
    ]
    names.extend(f"{DATA}/{name}" for name in TABLES)
    names.extend(f"{DATA}/README{suffix}.md" for suffix in ("", ".ko", ".ja"))
    for suites in audit.REPORTS.values():
        for suite in suites:
            names.append(f"{DATA}/{suite}/manifest.json")
            for job in audit.study.designed_jobs(suite):
                names.append(f"{DATA}/{suite}/{job['trial']:02d}.json.gz")
    files = {p: audit.read_file(audit.ROOT / p) for p in names}
    files["START-HERE.txt"] = (
        "Aetherion Edge Vision  /  Browser timing data v1\n\n"
        "English     data/browser-timing-v1/README.md\n"
        "한국어       data/browser-timing-v1/README.ko.md\n"
        "日本語       data/browser-timing-v1/README.ja.md\n\n"
        "Python 3.10+    python3 -B research/verify_browser_timing.py\n"
    ).encode()
    files["SHA256SUMS.txt"] = checksum_list(files)
    return files


def build(folder):
    files = release_files()
    folder.mkdir(parents=True, exist_ok=False)
    archive = folder / f"{STEM}.zip"
    # Store the original gzip members verbatim. Fix timestamps, order, platform
    # and permissions so unpacking and packaging again yields identical bytes.
    with zipfile.ZipFile(archive, "x", compression=zipfile.ZIP_STORED) as out:
        for name in sorted(files):
            info = zipfile.ZipInfo(f"{STEM}/{name}", date_time=(2026, 12, 15, 0, 0, 0))
            info.create_system = 3
            info.external_attr = 0o100644 << 16
            out.writestr(info, files[name])
    with zipfile.ZipFile(archive) as saved:
        audit.require(len(saved.infolist()) == len(files), "Unexpected file count")
        for name, data in files.items():
            audit.require(saved.read(f"{STEM}/{name}") == data, f"ZIP mismatch: {name}")
    assets = {archive.name: archive.read_bytes()}
    for name in TABLES:
        assets[name] = files[f"{DATA}/{name}"]
        (folder / name).write_bytes(assets[name])
    (folder / "SHA256SUMS.txt").write_bytes(checksum_list(assets))
    print(f"{archive.name}: {len(files)} files, {archive.stat().st_size:,} bytes")
    print(checksum_list(assets).decode(), end="")


if __name__ == "__main__":
    parser = argparse.ArgumentParser(description=__doc__)
    parser.add_argument("folder", type=Path, help="New directory for release assets")
    build(parser.parse_args().folder)
