"""Acquire just the nine fixed construction stills for local research.

Read credits and terms in research/site-labels.md first. The --prepare option
uses a fixed public record only. No pixel data or label coordinates are exported.
"""
import argparse
from collections import defaultdict
from decimal import Decimal
from io import BytesIO
import json
from pathlib import Path
import re
import struct
import sys
import time
from urllib.request import Request, build_opener
from zipfile import ZipFile, BadZipFile
import zlib

if __package__:
    from . import site_labels as source, aerial_inputs as local
else:
    import site_labels as source
    import aerial_inputs as local

check, sha, ROOT = source.check, source.sha, local.ROOT
PLAN = Path(__file__).with_name("site-trial-plan.json")
PLAN_SHA = "71a4af689319c036d5cf12c377da0b3e01f7e6b0cf76d543dcb78657013ea49e"
CHOICE = PLAN.with_name("site-trial-selection.json")
PINS = PLAN.with_name("site-trial-inputs.json")
LIMIT = 4*1024*1024
LABEL_FILE = "labels-tail.dat"
WORKBOOK = "scene-table.xlsx"


def decide(groups):
    """Select the lower median after sorting *numeric* image suffixes."""
    picks = []
    for key in sorted(groups, key=lambda k: int(k[5:])):
        options = sorted(groups[key], key=lambda value: value[0])
        check(len(set(x[0] for x in options)) == len(options), "Ambiguous numeric frame label")
        picks.append((key, options[(len(options)-1)//2], len(options)))
    return picks


def references(data):
    boxes = []
    for row in data.splitlines():
        if not row.strip():
            continue
        status, tiny = source.label(row)
        if status != "inside":
            return None
        x, y, w, h = map(Decimal, row.split()[1:])
        boxes.append((tiny, list(map(float, (x-w/2, y-h/2, x+w/2, y+h/2)))))
    return boxes


def select(book, buf):
    check(sha(PLAN.read_bytes()) == PLAN_SHA, "Selection plan changed")
    meta = source.settings(book)
    report = source.validate(source.collect(book, buf))
    groups = defaultdict(list)
    with ZipFile(BytesIO(buf)) as z:
        for entry in z.infolist():
            if not entry.filename.startswith("labels/") or entry.is_dir():
                continue
            label = Path(entry.filename).stem
            scene, suffix = label.rsplit("_", 1)
            refs = references(z.read(entry).decode("ascii"))
            if refs and sum(s for s, _ in refs) >= 2:
                groups[scene].append((int(suffix), label, refs))
        check(len(groups) == report["rows"][0]["groups"] == 9 and
              sum(len(v) for v in groups.values()) == report["rows"][0]["smallPair"] == 178,
              "Source sample changed")
        records, targets = [], []
        for scene, (number, label, refs), count in decide(groups):
            img = z.getinfo("images/"+label+".jpeg")
            check(img.flag_bits == 8 and img.compress_type == 8 and
                  0 < img.compress_size < LIMIT and 0 < img.file_size < LIMIT and
                  0 < img.header_offset+source.BEGIN < source.BEGIN-img.compress_size,
                  "Unexpected JPEG member")
            records.append(dict(scene=scene, place=meta[scene][0], frame=number, candidates=count,
                                name=img.filename, header=img.header_offset+source.BEGIN,
                                packed=img.compress_size, size=img.file_size, crc32=img.CRC,
                                references=len(refs), small=sum(s for s, _ in refs)))
            targets.append(refs)
    return dict(schema=1, planSHA256=PLAN_SHA, directorySHA256=source.INDEX_SHA,
                labelsSHA256=source.LABELS_SHA, workbookSHA256=source.BOOK["sha256"],
                record="10.5281/zenodo.14884208", version="v2", license="CC BY-SA 4.0",
                examples=records), targets


def frozen():
    result = json.loads(CHOICE.read_bytes())
    check(sha(PLAN.read_bytes()) == result["planSHA256"] == PLAN_SHA and
          result["directorySHA256"] == source.INDEX_SHA and result["labelsSHA256"] == source.LABELS_SHA
          and result["workbookSHA256"] == source.BOOK["sha256"] and len(result["examples"]) == 9,
          "Source selection changed")
    return result


def partial(pos, n):
    check(0 <= pos < pos+n <= source.BEGIN and n <= LIMIT, "Invalid image read")
    headers = {"User-Agent": "Aetherion-Edge-Vision/selected-stills", "Accept-Encoding": "identity",
               "Range": f"bytes={pos}-{pos+n-1}"}
    req = Request(source.URL, headers=headers)
    with build_opener(source.SameSource()).open(req, timeout=90) as r:
        check(r.status == 206 and r.geturl() == source.URL and
              r.headers.get("Content-Range") == f"bytes {pos}-{pos+n-1}/{source.LENGTH}" and
              r.headers.get("Content-Encoding", "identity") == "identity",
              "Bounded image reads are unavailable")
        data = r.read(n+1)
        check(len(data) == n, "Truncated record")
    time.sleep(1)
    return data


def unpack(spec, read=partial):
    name = spec["name"].encode("ascii")
    at = spec["header"]
    header = read(at, 30)
    sig, _, flags, method, _, _, _, _, _, n, extra = struct.unpack("<4s5H3I2H", header)
    check(sig == b"PK\x03\x04" and flags == 8 and method == 8 and n == len(name)
          and extra < 8192 and 0 < spec["packed"] < LIMIT and 0 < spec["size"] < LIMIT,
          "Invalid image header")
    payload = read(at+30, n+extra+spec["packed"])
    check(payload[:n] == name, "Different image member")
    stream = zlib.decompressobj(-15)
    raw = stream.decompress(payload[n+extra:], spec["size"]+1)
    check(stream.eof and not stream.unused_data and not stream.unconsumed_tail,
          "Incomplete or extra compressed data")
    return raw


def describe(spec, raw):
    check(len(raw) == spec["size"] and zlib.crc32(raw) == spec["crc32"], "JPEG checksum mismatch")
    width, height = local.jpeg_size(raw)
    check(100 <= width <= 8192 and 100 <= height <= 8192 and width*height <= 20_000_000,
          "Unexpected dimensions")
    return dict(sha256=sha(raw), width=width, height=height)


def snapshot(folder):
    book = local.raw_file(folder/WORKBOOK, 280000)
    buf = local.raw_file(folder/LABEL_FILE, source.LENGTH-source.BEGIN)
    chosen, refs = select(book, buf)
    check(frozen() == chosen, "Chosen samples changed")
    views = []
    for j, spec in enumerate(chosen["examples"], 1):
        picture = local.raw_file(folder/f"scene-{j}.jpeg", LIMIT)
        views.append(describe(spec, picture))
    check(len({r["sha256"] for r in views}) == 9, "Repeated image bytes")
    return dict(schema=1, planSHA256=PLAN_SHA, selectionSHA256=sha(CHOICE.read_bytes()),
                images=views), refs


def prepare(name, expected):
    folder = local.workspace(name, create=True)
    book, buf = source.remote()
    selected, _ = select(book, buf)
    check(frozen() == selected, "Image list differs from the frozen register")
    local.save(folder/WORKBOOK, book)
    local.save(folder/LABEL_FILE, buf)
    for j, spec in enumerate(selected["examples"], 1):
        path = folder / f"scene-{j}.jpeg"
        if not path.exists():
            raw = unpack(spec)
            meta = describe(spec, raw)
            if expected is not None:
                check(expected["images"][j-1] == meta, "Unexpected frame digest")
            local.save(path, raw)
        print("Checked scene", j, flush=True)
    pins, _ = snapshot(folder)
    if expected is not None:
        check(pins == expected, "Input manifest changed")
    local.save(folder/"inputs.json", (json.dumps(pins, indent=2)+"\n").encode())
    return pins


def verified(name):
    folder = local.workspace(name)
    pins, refs = snapshot(folder)
    check(local.raw_file(folder/"inputs.json", 100000) == PINS.read_bytes() and
          pins == json.loads(PINS.read_bytes()), "Expected the pinned sample")
    return pins, refs


if __name__ == "__main__":
    cli = argparse.ArgumentParser(description=__doc__)
    group = cli.add_mutually_exclusive_group(required=True)
    group.add_argument("--prepare", metavar="NAME")
    group.add_argument("--check", metavar="NAME")
    group.add_argument("--selection", action="store_true", help="Remote labels only, no images")
    args = cli.parse_args()
    try:
        if args.selection:
            check(select(*source.remote())[0] == frozen(), "Different selection")
        elif args.prepare:
            prepare(args.prepare, json.loads(PINS.read_bytes()))
        else:
            verified(args.check)
        print("Nine scenes checked")
    except (OSError, ValueError, KeyError, BadZipFile, zlib.error, struct.error) as error:
        sys.exit(str(error))
