"""Verify four pinned RAR5 listings using small HTTPS ranges. No extraction.

Entry counts come from archive headers. This range-only path skips payloads,
names are not published, and a filename extension is not a playable recording.
Only collect() contacts the publisher. This is not a general archive reader.
"""
import json
import time
from pathlib import Path
from urllib.parse import urlsplit
from urllib.request import Request, urlopen
import zlib

if __package__:
    from . import field_candidates as candidates
else:
    import field_candidates as candidates

check = candidates.require
BASE = "https://data.mendeley.com/"
API = BASE+"public-api/datasets/xjm2czccx9/files?folder_id=root&version=2"
HEADERS = {"User-Agent": "AetherionEdgeVision/1.0 (https://github.com/aetherion-dt/aetherion-edge-vision)"}


def read_range(url, size, start, end):
    check(url.startswith(BASE+"public-files/datasets/xjm2czccx9/files/") and
          url.endswith("/file_downloaded") and 0 <= start < end <= size and end-start <= 2048,
          "Archive outside release")
    headers = {**HEADERS, "Cache-Control": "no-cache", "Range": f"bytes={start}-{end-1}"}
    for attempt in range(3):
        try:
            with urlopen(Request(url, headers=headers), timeout=35) as result:
                check(result.status == 206 and urlsplit(result.geturl()).scheme == "https" and
                      result.headers.get("Content-Range") == f"bytes {start}-{end-1}/{size}",
                      "Server did not honour byte range")
                buf = result.read(end-start+1)
                check(len(buf) == end-start, "Short range")
                time.sleep(1.6)
                return buf
        except (OSError, ValueError):
            if attempt == 2:
                raise
            time.sleep(5*(attempt+1))


def header(buf, pos, with_crc=False):
    """Read only metadata for one ordinary file or structural block."""
    check(pos+5 <= len(buf), "Short archive header")
    crc = int.from_bytes(buf[pos:pos+4], "little")
    begin = j = pos+4

    def word():
        nonlocal j
        number = 0
        for k in range(10):
            check(j < len(buf), "Truncated integer")
            v = buf[j]
            j += 1
            number |= (v & 127) << (7*k)
            if v < 128:
                return number
        raise ValueError("Oversized integer")

    length = word()
    stop = j+length
    check(0 < length <= 1024 and stop <= len(buf) and zlib.crc32(buf[begin:stop]) == crc,
          "Unexpected header size or CRC")
    kind, flags = word(), word()
    check(kind in (1, 2, 3, 5) and not flags & 24, "Unsupported archive block")
    if flags & 1:
        word()
    packed = word() if flags & 2 else 0
    item = None
    if kind == 2:
        mode, raw, _attrs = word(), word(), word()
        j += 4*int(bool(mode & 2))
        checksum = None
        if mode & 4:
            check(j+4 <= stop, "Truncated CRC")
            checksum = int.from_bytes(buf[j:j+4], "little")
            j += 4
        method, _system, n = word(), word(), word()
        check(j+n <= stop, "Invalid archive name length")
        if not mode & 1:
            check(buf[j:j+n].lower().endswith(b".mp4") and packed and raw,
                  "Unexpected file extension or empty entry")
            item = ("mp4", packed, raw, (method >> 7) & 7)
            if with_crc:
                check(checksum is not None, "Missing member CRC")
                item += (checksum,)
        j += n
    check(j <= stop, "Header length mismatch")
    return kind, stop+packed-pos, item


def entries(size, get, with_crc=False):
    start = end = pos = requests = 0
    data, items = b"", []
    for _ in range(64):
        if not (start <= pos and pos+1038 <= end):
            check(requests < 25 and pos < size, "Missing end block or too many requests")
            start, end = pos, min(pos+2048, size)
            data = get(start, end)
            check(len(data) == end-start, "Range mismatch")
            requests += 1
        if pos == 0:
            check(data.startswith(b"Rar!\x1a\x07\x01\x00"), "Expected RAR5")
            pos = 8
        kind, step, row = header(data, pos-start, with_crc)
        check(0 < step <= size-pos, "Block outside archive")
        if row is not None:
            items.append(row)
        pos += step
        if kind == 5:
            check(pos == size and items, "Wrong end or empty file list")
            return items
    raise ValueError("Unexpected header count")


def summary(groups):
    check([len(g) for g in groups] == [12, 22, 6, 2], "Changed file list")
    return dict(archiveCount=4, namedMP4=[len(g) for g in groups],
                headerFieldsSHA256=candidates.intake.digest(groups), extracted=0)


def collect():
    listing = json.loads(candidates.intake.media_audit.fetch(API))
    def listing_row(r):
        meta = r["content_details"]
        return ([], r["id"], Path(r["filename"]).suffix.lower(),
                meta["sha256_hash"], meta["size"])
    actual = candidates.summarize(map(listing_row, listing), False, set())
    expected = json.loads(candidates.REPORT.read_bytes())["candidates"]["excavation"]
    check(actual["listingSHA256"] == expected["listingSHA256"], "Publisher listing changed")
    groups = []
    for i in range(1, 5):
        item, = [r for r in listing if r["filename"] == f"Engineering_video{i}.rar"]
        meta = item["content_details"]
        url = BASE+f'public-files/datasets/xjm2czccx9/files/{item["id"]}/file_downloaded'
        check(meta["download_url"] == url, "Unexpected publisher URL")
        size = meta["size"]
        groups.append(entries(size, lambda a, b: read_range(url, size, a, b)))
    return summary(groups)
