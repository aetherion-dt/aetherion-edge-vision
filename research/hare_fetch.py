"""Read only the selected research clips from the pinned, uncompressed Zenodo ZIPs."""
from __future__ import annotations

import argparse
from binascii import crc32
import io
from pathlib import Path
import os
import struct
import time
from urllib.error import HTTPError, URLError
from urllib.request import Request, urlopen
from zipfile import ZipFile, ZIP_STORED

if __package__:
    from . import hare_sample as h
else:
    import hare_sample as h


def fetch(url, start, stop, size):
    """Half-open byte range. Reject a full response before consuming the body."""
    h.require(0 <= start < stop <= size and stop - start < 64 * 1024**2, "bad read size")
    for attempt in range(5):
        try:
            req = Request(url, headers={"Range": f"bytes={start}-{stop-1}",
                                         "Accept-Encoding": "identity",
                                         "User-Agent": "EdgeVision-Research/1.0"})
            with urlopen(req, timeout=90) as f:
                h.require(f.status == 206 and f.headers.get("Content-Range") ==
                          f"bytes {start}-{stop-1}/{size}", "range support unavailable")
                raw = f.read(stop - start + 1)
                if len(raw) < stop - start:
                    raise ConnectionError("truncated range")
                h.require(len(raw) == stop - start, "oversized range")
                return raw
        except HTTPError as e:
            if e.code not in (429, 500, 502, 503, 504) or attempt == 4:
                raise
            wait = e.headers.get("Retry-After", "")
            time.sleep(int(wait) if wait.isdigit() else 65 if e.code == 429 else 2**attempt)
        except (TimeoutError, URLError, ConnectionError):
            if attempt == 4:
                raise
            time.sleep(2**attempt)


def directory(side, read=fetch):
    name = f"HARE_{side}.zip"
    n = h.PLAN["source"]["files"][name]["size"]
    url = f"https://zenodo.org/api/records/{h.PLAN['source']['record']}/files/{name}/content"
    tail = read(url, n - 4096, n, n)
    # These pinned archives have a ZIP64 directory followed by a plain end record.
    h.require(tail[-22:-18] == b"PK\x05\x06", "unexpected ZIP trailer")
    off = tail.rfind(b"PK\x06\x06")
    h.require(0 <= off <= len(tail) - 56, "missing ZIP64 record")
    count, length, start = struct.unpack_from("<QQQ", tail, off + 32)
    h.require(count == h.DESIGN[side]["archives"] and start + length == n - len(tail) + off
              and n - start <= 2**20, "invalid ZIP directory")
    with ZipFile(io.BytesIO(read(url, start, n, n))) as index:
        entries = sorted(index.infolist(), key=lambda f: f.header_offset)
        h.require(len(entries) == count and entries[0].header_offset == -start,
                  "unexpected member offsets")
        offsets = [start + f.header_offset for f in entries] + [start]
        members = {f.filename: (offsets[i], offsets[i + 1], f)
                   for i, f in enumerate(entries)}
        h.require(len(members) == count, "ambiguous ZIP entry")
    return url, n, members


def member(row, source, read=fetch):
    url, size, entries = source
    start, stop, info = entries[row.path]
    h.require(info.compress_type == ZIP_STORED and info.flag_bits == 0 and
              info.compress_size == info.file_size and 30 <= stop - start - info.file_size <= 4096,
              "unexpected ZIP member")
    block = read(url, start, stop, size)
    names, extras = struct.unpack_from("<HH", block, 26)
    h.require(block[:4] == b"PK\x03\x04" and block[30:30+names] == row.path.encode("utf-8"),
              "header mismatch")
    raw = block[30 + names + extras:]
    h.require(len(raw) == info.file_size and crc32(raw) == info.CRC and
              h.digest(raw) == row.sha256, "clip hash mismatch")
    return raw


def private_target(folder, row):
    # Only a validated CSV path can become a local file name.
    loc = Path(row.path)
    h.require(len(loc.parts) == 4 and loc.parts[:3] == ("HARE", row.session, row.activity.upper())
              and loc.suffix.lower() in (".mov", ".mp4") and "\\" not in row.path
              and ":" not in row.path and ".." not in loc.parts, "untrusted destination")
    h.require(not folder.resolve().is_relative_to(h.ROOT), "choose a private folder outside the repo")
    folder.mkdir(parents=True, exist_ok=True, mode=0o700)
    parent = folder
    for part in loc.parts[:-1]:
        parent = parent / part
        h.require(not parent.is_symlink(), "linked directory")
        parent.mkdir(exist_ok=True, mode=0o700)
    path = parent / loc.name
    h.require(not path.is_symlink() and path.resolve().is_relative_to(folder.resolve()),
              "linked file")
    return path


def collect(metadata, folder):
    rows, _ = h.prepare(metadata)
    total = 0
    for side in h.SESSIONS:
        src = None
        for row in rows:
            if row.session != side:
                continue
            path = private_target(folder, row)
            if path.exists():
                h.require(h.digest(path.read_bytes()) == row.sha256,
                          "existing file differs, refusing overwrite")
            else:
                if src is None:
                    src = directory(side)
                raw = member(row, src)
                with os.fdopen(os.open(path, os.O_CREAT | os.O_WRONLY | os.O_EXCL |
                                       getattr(os, "O_BINARY", 0), 0o600), "wb") as f:
                    f.write(raw)
                time.sleep(0.8)
            total += 1
            if total % 10 == 0 or total == len(rows):
                print(f"{total}/{len(rows)} selected research clips checked", flush=True)
    h.prepare(metadata, folder)


def get_resource(url, path, digest, limit):
    h.require(not path.is_symlink(), "linked input file")
    if path.exists():
        h.require(h.digest(path.read_bytes()) == digest, "existing input differs")
        return
    h.require(not path.resolve().is_relative_to(h.ROOT), "use a private folder outside the repo")
    path.parent.mkdir(mode=0o700, parents=True, exist_ok=True)
    request = Request(url, headers={"User-Agent": "EdgeVision-Research/1.0",
                                    "Accept-Encoding": "identity"})
    for attempt in range(4):
        try:
            with urlopen(request, timeout=90) as f:
                blob = f.read(limit + 1)
            if len(blob) <= limit and h.digest(blob) == digest:
                break
            if attempt == 3:
                raise ValueError("unexpected input hash: " + path.name)
        except HTTPError as e:
            if e.code not in (500, 502, 503, 504) or attempt == 3:
                raise
        except (TimeoutError, URLError, ConnectionError):
            if attempt == 3:
                raise
        time.sleep(2**attempt)
    with os.fdopen(os.open(path, os.O_CREAT | os.O_WRONLY | os.O_EXCL |
                           getattr(os, "O_BINARY", 0), 0o600), "wb") as f:
        f.write(blob)


def tables(folder):
    base = f"https://zenodo.org/api/records/{h.PLAN['source']['record']}/files/"
    for filename, pin in h.PLAN["source"]["files"].items():
        if filename.endswith((".md", ".txt", ".csv")):
            get_resource(base + filename + "/content", folder / filename, pin["sha256"], pin["size"])


def pose_weights(folder):
    for key, pin in h.PLAN["models"].items():
        get_resource("https://huggingface.co/" + pin["path"], folder / (key + ".onnx"),
                     pin["sha256"], 32 * 1024**2)


if __name__ == "__main__":
    parser = argparse.ArgumentParser(description=__doc__)
    parser.add_argument("--metadata", required=True, type=Path)
    parser.add_argument("--fetch-tables", action="store_true",
                        help="Download and pin only the README, split tables and checksums")
    parser.add_argument("--pose-weights", type=Path,
                        help="Also get the two AGPL-3.0 pose exports into this directory")
    parser.add_argument("--clips", type=Path,
                        help="Optional private folder outside the repository. Research only.")
    args = parser.parse_args()
    if args.fetch_tables:
        tables(args.metadata)
    h.prepare(args.metadata)
    if args.pose_weights is not None:
        pose_weights(args.pose_weights)
    if args.clips is not None:
        collect(args.metadata, args.clips)
    print("Verified requested inputs")
