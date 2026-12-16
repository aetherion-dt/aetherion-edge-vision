"""Read two specific members and the manual annotations of ToCaDa 2.0.0.

Network access is explicit (--prepare). Files remain in a private work directory.
Downloads are bounded and resumable. Nothing extracts user-supplied member paths.
The archive MD5 is a listing check. The full 9.8 GB archive is never downloaded.
"""

import argparse
import hashlib
from io import BytesIO
import json
from pathlib import Path
import struct
import sys
import time
from urllib.error import HTTPError, URLError
from urllib.request import HTTPRedirectHandler, Request, build_opener
import zipfile
import zlib

if __package__:
    from . import aerial_inputs as local, scene_scan as scan
else:
    import aerial_inputs as local
    import scene_scan as scan

ROOT, check, sha = local.ROOT, local.check, local.digest
PLAN = Path(__file__).with_name("two-view-plan.json")
PINS = Path(__file__).with_name("two-view-inputs.json")
PLAN_SHA = "55584a08df9d8312a33f2654c18244158de4718ad414bc980aac72b0cc4693dc"
ARCHIVE = "Scenario2FullRes.zip"
ANN = "Scenario2VideoAnnotations.zip"
SIZE = 9803642675
ANN_SIZE = 253584
ANN_SHA = "09914f91155aaf2fc66f61291ecd8f0d083535587bd91d4f6219341ca567a726"
INDEX_SHA = "fe59e3e7234e32112b047fde898dc6689bb09c772b8ef4d9ad456726b280b2f6"
URL = "https://zenodo.org/api/records/3697806/files/" + ARCHIVE + "/content"
# (header offset, compressed size, uncompressed size, CRC32)
FILES = {
    17: (5808532063, 442208782, 444706150, 4255380160),
    24: (8845979689, 517771601, 524817689, 1927774482),
}
CHUNK = 16 * 1024 * 1024


def design():
    check(sha(PLAN.read_bytes()) == PLAN_SHA, "Selection plan has changed")
    scan.design()
    spec = scan.PLAN["sources"]["campus"]["supplements"][1]
    check((spec["name"], spec["bytes"], spec["sha256"]) == (ANN, ANN_SIZE, ANN_SHA),
          "Annotation source differs from the scene audit")


def filename(camera):
    check(type(camera) is int and camera in FILES, "Only the two selected views are allowed")
    return f"F2C{camera}.mp4"


class NoRedirect(HTTPRedirectHandler):
    def redirect_request(self, *args, **kwargs):
        raise ValueError("The source attempted to redirect the download")


def partial(start, length):
    check(0 <= start < start+length <= SIZE and length <= CHUNK, "Invalid byte range")
    stop = start+length-1
    headers = {"Range": f"bytes={start}-{stop}", "Accept-Encoding": "identity",
               "User-Agent": "Aetherion-Edge-Vision/paired-views"}
    client = build_opener(NoRedirect())
    for delay in (2, 6, 15, 0):
        try:
            with client.open(Request(URL, headers=headers), timeout=150) as response:
                check(response.status == 206 and response.geturl() == URL and
                      response.headers.get("Content-Range") == f"bytes {start}-{stop}/{SIZE}" and
                      response.headers.get("Content-Encoding", "identity") == "identity",
                      "Bounded reads unavailable. Stopping before any full download.")
                data = response.read(length+1)
                if len(data) != length:
                    raise OSError("Incomplete range")
                time.sleep(1)
                return data
        except HTTPError as error:
            if not delay or error.code not in (500, 502, 503, 504):
                raise
        except (OSError, URLError):
            if not delay:
                raise
        time.sleep(delay)


def directory(read=partial):
    """Validate the ZIP64 trailer and all central directory bytes first."""
    tail = read(SIZE-98, 98)
    sig, n, _, _, disk, start, count, total, length, pos = struct.unpack("<4sQ2H2I4Q", tail[:56])
    check(sig == b"PK\x06\x06" and n == 44 and disk == start == 0 and
          count == total == 24 and 0 < length < 131072 and pos+length == SIZE-98,
          "Unexpected archive index")
    sig, disk, point, n = struct.unpack("<4sIQI", tail[56:76])
    check(sig == b"PK\x06\x07" and not disk and point == SIZE-98 and n == 1,
          "Unexpected ZIP64 locator")
    data = read(pos, length)+tail
    check(sha(data) == INDEX_SHA, "Changed ZIP directory")
    with zipfile.ZipFile(BytesIO(data)) as z:
        check(len(z.infolist()) == total, "Unexpected number of camera files")
        for cam, expected in FILES.items():
            item = z.getinfo(filename(cam))
            check(item.flag_bits == 8 and item.compress_type == zipfile.ZIP_DEFLATED and
                  (item.header_offset+pos, item.compress_size, item.file_size, item.CRC) == expected,
                  "Selected entry has changed")


def payload(camera, read=partial):
    """The local header can have extra fields that differ from the central directory."""
    name = filename(camera).encode("ascii")
    offset, size, _, _ = FILES[camera]
    head = read(offset, 30)
    tag, _, flags, method, _, _, _, _, _, n, extra = struct.unpack("<4s5H3I2H", head)
    check(tag == b"PK\x03\x04" and flags == 8 and method == 8 and n == len(name) and
          extra <= 8192, "Unexpected local ZIP header")
    check(read(offset+30, n+extra)[:n] == name, "Wrong camera in local ZIP header")
    at = offset+30+n+extra
    check(at+size <= SIZE, "Member outside archive")
    return at


def path_check(path, length):
    check(path.resolve() == path and path.is_file() and path.stat().st_size == length and
          path.stat().st_nlink == 1, "Missing, redirected or truncated file " + path.name)
    if sys.platform != "win32":
        check(path.stat().st_mode & 0o077 == 0, "Use private file permissions")


def file_digest(path, length, crc):
    path_check(path, length)
    h, actual, count = hashlib.sha256(), 0, 0
    with path.open("rb") as f:
        while buf := f.read(1024*1024):
            h.update(buf)
            actual = zlib.crc32(buf, actual)
            count += len(buf)
    check(count == length and actual == crc, "Member size or CRC32 mismatch")
    return h.hexdigest()


def validate_sha(code, digest, pins):
    if pins is not None:
        check(digest == pins["videos"][str(code)]["sha256"], "Member SHA-256 mismatch")


def parts(folder, camera, read=partial):
    """Persist complete chunks only. Every input is checked at final assembly."""
    filename(camera)
    start = payload(camera, read)
    size = FILES[camera][1]
    paths = []
    for i in range(0, size, CHUNK):
        n = min(CHUNK, size-i)
        path = folder / f"part-{camera}-{i}.deflate"
        if not path.exists():
            data = read(start+i, n)
            check(len(data) == n, "Incomplete chunk")
            local.save(path, data)
        path_check(path, n)
        paths.append((path, n))
        print(camera, i+n, "/", size, flush=True)
    return paths


def inflate(paths, output, limit, crc):
    """Cap each decompressor output and verify the end of the raw DEFLATE stream."""
    check(not output.exists() and output.resolve() == output, "Conflicting temporary path")
    stream = zlib.decompressobj(-15)
    n = 0
    with output.open("xb") as dest:
        output.chmod(0o600)
        for path, required in paths:
            path_check(path, required)
            with path.open("rb") as f:
                while packet := f.read(256*1024):
                    while packet:
                        raw = stream.decompress(packet, min(1024*1024, limit+1-n))
                        n += len(raw)
                        check(n <= limit and not stream.unused_data, "Unexpected inflation length")
                        dest.write(raw)
                        packet = stream.unconsumed_tail
    check(n == limit and stream.eof and not stream.unused_data and not stream.unconsumed_tail,
          "Compressed member incomplete")
    return file_digest(output, limit, crc)


def receive(folder, cam, pins):
    path = folder/filename(cam)
    _, _, length, crc = FILES[cam]
    check(not path.is_symlink(), "Redirected camera path")
    if path.exists():
        validate_sha(cam, file_digest(path, length, crc), pins)
        return
    chunks = parts(folder, cam)
    temp = folder/(path.name+".part")
    check(not temp.exists() and not temp.is_symlink(), "Use a new private directory")
    try:
        h = inflate(chunks, temp, length, crc)
        validate_sha(cam, h, pins)
        check(not path.exists() and not path.is_symlink(), "Destination already exists")
        temp.rename(path)
    finally:
        if temp.is_file() and not temp.is_symlink():
            temp.unlink()
    for chunk, n in chunks:
        path_check(chunk, n)
        chunk.unlink()


def annotations(folder):
    raw = local.raw_file(folder/ANN, ANN_SIZE)
    check(len(raw) == ANN_SIZE and sha(raw) == ANN_SHA, "Annotation digest changed")
    return raw


def listing():
    rows = scan.record("campus", scan.remote("campus"))
    check(rows[ARCHIVE] == (SIZE, "md5:ae8e5cbc3ea022974b1ee43c8aa184fe") and
          rows[ANN] == (ANN_SIZE, "md5:737a5438c999d510ee466a33eac5bba9"),
          "Unexpected publisher checksums")
    directory()


def pinned():
    design()
    pins = json.loads(PINS.read_bytes())
    check(pins["planSHA256"] == PLAN_SHA and pins["annotationsSHA256"] == ANN_SHA
          and pins["directorySHA256"] == INDEX_SHA and
          set(pins["videos"]) == {str(c) for c in FILES}, "Review the published manifest")
    return pins


def load(name, pins):
    design()
    folder = local.workspace(name)
    annotations(folder)
    hashes = {}
    for cam, (_, _, n, crc) in FILES.items():
        h = file_digest(folder/filename(cam), n, crc)
        validate_sha(cam, h, pins)
        hashes[str(cam)] = h
    return hashes


def prepare(name, pins):
    design()
    folder = local.workspace(name, create=True)
    listing()
    if not (folder/ANN).exists():
        raw = scan.remote("campus", ANN)
        check(len(raw) == ANN_SIZE and sha(raw) == ANN_SHA, "Review annotation source")
        local.save(folder/ANN, raw)
    annotations(folder)
    for cam in FILES:
        receive(folder, cam, pins)
    return load(name, pins)


if __name__ == "__main__":
    parser = argparse.ArgumentParser(description=__doc__)
    choice = parser.add_mutually_exclusive_group(required=True)
    choice.add_argument("--prepare", metavar="NAME")
    choice.add_argument("--check", metavar="NAME")
    args = parser.parse_args()
    try:
        print((prepare if args.prepare else load)(args.prepare or args.check, pinned()))
    except (ValueError, OSError, KeyError, zipfile.BadZipFile, zlib.error, struct.error) as exc:
        sys.exit(str(exc))
