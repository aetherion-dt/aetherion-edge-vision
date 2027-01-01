"""Build the public demo and the linked research material, even without Git.

The ZIP has its own list of reviewed files. The local HTTP server continues to
serve only public-files.json. Never discover input files by walking a checkout.
"""
import argparse
from hashlib import sha256
import json
from pathlib import Path, PurePosixPath
import posixpath
import re
import sys
from tempfile import TemporaryDirectory
from urllib.parse import unquote, urlsplit
from zipfile import ZipFile, ZipInfo, ZIP_DEFLATED

ROOT = Path(__file__).resolve().parents[1]
sys.path.insert(0, str(ROOT))
from quickstart import PUBLIC, public_path


def supplemental_path(name, root=ROOT):
    """Accept only reviewed source, documentation and public research file types."""
    item = PurePosixPath(name)
    parts = item.parts
    allowed = {
        "docs": {".jpg", ".png", ".svg", ".md", ".txt"},
        "research": {".py", ".cjs", ".json", ".md", ".txt"},
        "media": {".md"},
        "outputs": {".md", ".json", ".jsonl"},
    }
    fixed = {
        ".gitattributes", ".gitignore", "public-files.json", "LICENSE",
        "motion-stage.test.mjs",
        "handling.test.mjs", "retry.test.mjs", "research/signs/model.test.mjs",
        "industry-evidence.test.mjs", "industry-pick.test.mjs", "industry-aisle.test.mjs", "industry-trace.test.mjs",
        "crossings.test.mjs", "explore-search.test.mjs",
        "live.html", "journal.html", "README.md", "README.ko.md", "README.ja.md",
    }
    if name in fixed:
        return root / name
    if (not re.fullmatch(r"[A-Za-z0-9_.\-]+(?:/[A-Za-z0-9_.\-]+)*", name)
            or any(p.startswith(".") for p in name.split("/"))):
        raise ValueError("Invalid package path")
    if (len(parts) == 1 and item.suffix == ".py"
            or len(parts) > 1 and item.suffix in allowed.get(parts[0], set())
            or parts[:2] == ("data", "browser-timing-v1") and
            (item.suffix in {".csv", ".md", ".json"} or item.name.endswith(".json.gz"))):
        return root / name
    raise ValueError("Unexpected file type in portable inventory")


def checked_path(root, name, file):
    if (file is None or file != root / name or file.resolve() != file or
            not file.is_relative_to(root) or not file.is_file()):
        raise ValueError("Missing or redirected package input: " + name)
    return file


def inventory():
    manifest = "research/portable-files.txt"
    listing = checked_path(ROOT, manifest, ROOT / manifest).read_text(encoding="utf-8").splitlines()
    if listing != sorted(set(listing)) or manifest not in listing:
        raise ValueError("Keep the portable inventory sorted and unique")
    files = {k: checked_path(ROOT, k, public_path("/" + k)) for k in PUBLIC}
    for name in listing:
        files[name] = checked_path(ROOT, name, supplemental_path(name))
    if len({name.casefold() for name in files}) != len(PUBLIC) + len(listing):
        raise ValueError("Duplicate or ambiguous file in portable inventory")
    check_links(files)
    return files


def check_links(files):
    """Reject missing local links and images in the bundled Markdown guides."""
    for name, file in files.items():
        if not name.endswith(".md"):
            continue
        text = file.read_text(encoding="utf-8")
        links = re.findall(r"\]\(([^)\s]+)\)", text)
        links += re.findall(r'\b(?:src|srcset|href)="([^"]+)"', text)
        for link in links:
            url = urlsplit(link)
            if url.scheme or url.netloc or not url.path:
                continue
            path = posixpath.normpath(posixpath.join(posixpath.dirname(name), unquote(url.path)))
            if path not in files and not any(n.startswith(path + "/") for n in files):
                raise ValueError(f"{name} links to a file outside the bundle: {path}")


def write_archive(path, files):
    """Use fixed file metadata so a second build has no host time or owner changes."""
    def store(archive, name, value):
        info = ZipInfo(name, date_time=(1980, 1, 1, 0, 0, 0))
        info.create_system = 3
        info.external_attr = 0o100644 << 16
        archive.writestr(info, value, compress_type=ZIP_DEFLATED, compresslevel=6)

    hashes = {}
    with ZipFile(path, "x") as z:
        for name, file in sorted(files.items()):
            data = file.read_bytes()
            hashes[name] = sha256(data).hexdigest()
            store(z, name, data)
        store(z, "sha256.json", (json.dumps(hashes, indent=2) + "\n").encode())
    verify(path, hashes)
    return hashes


def verify(path, expected=None):
    with ZipFile(path) as z:
        hashes = json.loads(z.read("sha256.json"))
        if expected is not None and hashes != expected:
            raise ValueError("Unexpected ZIP checksums")
        if sorted(z.namelist()) != sorted([*hashes, "sha256.json"]):
            raise ValueError("Unexpected ZIP contents")
        for name, digest in hashes.items():
            if sha256(z.read(name)).hexdigest() != digest:
                raise ValueError("Changed ZIP member: " + name)
    return len(hashes)


def build(destination=None):
    files = inventory()
    archive = destination or ROOT / "work" / "release" / (ROOT.name + "-demo.zip")
    if archive.suffix != ".zip" or archive.resolve() != archive:
        raise ValueError("Use a direct, absolute ZIP path")
    archive.parent.mkdir(parents=True, exist_ok=True)
    with TemporaryDirectory(dir=archive.parent) as tmp:
        staged = Path(tmp) / "stage.zip"
        hashes = write_archive(staged, files)
        full = sha256()
        with staged.open("rb") as handle:
            for block in iter(lambda: handle.read(1 << 20), b""):
                full.update(block)
        staged.replace(archive)
    print(archive, len(hashes), full.hexdigest())
    return archive


if __name__ == "__main__":
    cli = argparse.ArgumentParser(description=__doc__)
    cli.add_argument("--check", action="store_true", help="Validate local files and documentation links")
    if cli.parse_args().check:
        print(len(inventory()), "files in the portable inventory")
    else:
        build()
