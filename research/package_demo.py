"""Build a portable demo ZIP from a reviewed list, without raw research caches."""

from hashlib import sha256
from pathlib import Path
from zipfile import ZipFile, ZIP_DEFLATED
import json
import sys

ROOT = Path(__file__).resolve().parents[1]
sys.path.insert(0, str(ROOT))
from quickstart import PUBLIC, public_path


def build():
    out = ROOT / "work" / "release"
    out.mkdir(parents=True, exist_ok=True)
    archive = out / (ROOT.name + "-demo.zip")
    files = {k: public_path("/" + k) for k in PUBLIC}
    for extra in [
        "quickstart.py",
        "public-files.json",
        "research/smoke-probe.json",
        "research/recovery.json",
        "research/synthetic80.json",
        "research/visual24.json",
        "research/causal-results.json",
        "research/industrial-scores.json",
        "research/industrial-truth.json",
        "research/external-four.json",
        "research/cauca5.json",
        "research/action-plan.json",
        "research/alert-plan.json",
        "research/paired-alert-plan.json",
        "research/alert-playback-plan.json",
        "research/field-intake-plan.json",
        "research/ort-web.json",
        "research/cadence-plan.json",
        "research/opportunity-plan.json",
        "research/gap_results.json",
        "research/runtime-results.json",
        "research/scene_truth.json",
        "research/scene_results.json",
        "LICENSE",
        "README.md",
        "README.ko.md",
        "README.ja.md",
        "media/SOURCES.md",
        "media/SOURCES.ko.md",
        "media/SOURCES.ja.md",
    ]:
        files[extra] = ROOT / extra
    import subprocess
    if (ROOT / ".git").exists():
        tracked=subprocess.check_output(["git","ls-files","-z","docs","research","*.py"],cwd=ROOT)
        for item in tracked.decode().split("\0"):
            if item and Path(item).suffix in {".py",".cjs",".md",".png",".jpg",".svg",".txt"}:
                files[item]=ROOT/item
    hashes = {}
    with ZipFile(archive, "w", compression=ZIP_DEFLATED) as z:
        for name, file in sorted(files.items()):
            if file is None or not file.is_file() or file.is_symlink():
                raise ValueError(name)
            blob = file.read_bytes()
            hashes[name] = sha256(blob).hexdigest()
            z.writestr(name, blob)
        z.writestr("sha256.json", json.dumps(hashes, indent=2))
    with ZipFile(archive) as z:
        for name, digest in hashes.items():
            if sha256(z.read(name)).hexdigest() != digest:
                raise ValueError(name)
    print(archive, len(hashes), sha256(archive.read_bytes()).hexdigest())


if __name__ == "__main__":
    build()
