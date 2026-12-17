"""Read three specific ZIP members of ToCaDa 2.0.0, scenario 1.

Bounded and resumable. No data is fetched without --get. Check the original
terms and study plan before downloading. Never extract a supplied member path.
"""
import argparse
from decimal import Decimal
from io import BytesIO
import json
import os
from pathlib import Path
import struct
import time
from urllib.error import HTTPError, URLError
from urllib.request import build_opener, Request
from zipfile import ZipFile

if __package__:
    from . import campus_source as old, tiles_inputs as tiles
else:
    import campus_source as old, tiles_inputs as tiles

check = tiles.check
local = old.local
PIN = "ce176c61fe514d6ee56f9f419624a41f188b9457e2bbbfdcf74981bf7f05b2d5"
PLAN = Path(__file__).resolve().with_name("support-plan.json")
ROOT = tiles.ROOT
URL = "https://zenodo.org/api/records/3697806/files/Scenario1FullRes.zip/content"
GROUPS = ("meva", "campus2", "campus1")


def design():
    raw = PLAN.read_bytes()
    check(tiles.digest(raw) == PIN, "Study design differs")
    doc = json.loads(raw)
    src = doc["inputs"]
    check(src["tilePlan"] == tiles.PIN and src["instrumentedJS"] == tiles.digest(
        (ROOT/"tiles-fusion.js").read_bytes()), "Fusion implementation changed")
    check(old.sha(old.PINS.read_bytes()) == src["campusTwo"] and
          old.sha((ROOT/"research"/"scene-plan.json").read_bytes()) == src["trackingPlan"],
          "Source inventory changed")
    old.design()
    check(tuple(x["id"] for x in src["sources"]) == GROUPS and
          tuple(src["sources"][0]["views"]) == tiles.CAMERAS, "Different cohorts")
    return doc


def file(cam):
    check(type(cam) is int and cam in (1, 2, 12), "Unregistered camera")
    return f"F1C{cam}.mp4"


def read(start, size):
    total = design()["inputs"]["campus"]["archive1"]["bytes"]
    check(0 <= start < start+size <= total and size <= old.CHUNK, "Bad range")
    end = start+size-1
    req = Request(URL, headers={"Range": f"bytes={start}-{end}", "Accept-Encoding": "identity",
                               "User-Agent": "Aetherion-Edge-Vision/campus-score-check"})
    client = build_opener(old.NoRedirect())
    for delay in (4, 12, 24, 0):
        try:
            with client.open(req, timeout=150) as r:
                check(r.status == 206 and r.geturl() == URL and
                      r.headers.get("Content-Range") == f"bytes {start}-{end}/{total}" and
                      r.headers.get("Content-Encoding", "identity") == "identity",
                      "Only exact byte ranges accepted")
                buf = r.read(size+1)
                if len(buf) != size:
                    raise OSError("Incomplete chunk")
                time.sleep(1)
                return buf
        except HTTPError as e:
            if not delay or e.code not in (500, 502, 503, 504):
                raise
        except (OSError, URLError):
            if not delay:
                raise
        time.sleep(delay)


def verify_tail(raw, a):
    check(len(raw) == a["tailBytes"] and tiles.digest(raw) == a["tailSHA256"],
          "Different central directory")
    with ZipFile(BytesIO(raw)) as z:
        check(len(z.infolist()) == len(set(z.namelist())) == 25, "Unexpected member names")
        for name, row in a["members"].items():
            item = z.getinfo(name)
            check(item.flag_bits == 8 and item.compress_type == 8 and
                  [item.header_offset+a["bytes"]-len(raw), item.compress_size,
                   item.file_size, item.CRC] == row, "Changed ZIP descriptor")


def receive(folder, cam, a, source=read):
    name = file(cam)
    dest = folder/name
    start, length, decoded, crc = a["members"][name]
    check(dest.resolve() == dest and not dest.is_symlink(), "Unsafe destination")
    if dest.exists():
        return old.file_digest(dest, decoded, crc)
    header = source(start, 30)
    magic, _, flags, method, _, _, _, _, _, n, extra = struct.unpack("<4s5H3I2H", header)
    check(magic == b"PK\x03\x04" and flags == 8 and method == 8 and n == len(name) and
          extra <= 8192 and source(start+30, n+extra)[:n] == name.encode("ascii"), "Wrong member")
    pos = start+30+n+extra
    check(pos+length <= a["bytes"], "Member extends past file")
    paths = []
    for i in range(0, length, old.CHUNK):
        size = min(old.CHUNK, length-i)
        part = folder/f"member-{cam}-{i}.deflate"
        if not part.exists():
            chunk = source(pos+i, size)
            check(len(chunk) == size, "Incomplete member")
            local.save(part, chunk)
        old.path_check(part, size)
        paths.append((part, size))
        print(name, i+size, "/", length, flush=True)
    tmp = folder/(name+".tmp")
    check(not tmp.exists() and not tmp.is_symlink(), "Use a fresh temporary output")
    try:
        digest = old.inflate(paths, tmp, decoded, crc)
        check(not dest.exists() and not dest.is_symlink(), "Conflicting local file")
        os.link(tmp, dest)
    finally:
        if tmp.is_file() and not tmp.is_symlink():
            tmp.unlink()
    check(old.file_digest(dest, decoded, crc) == digest, "Saved content differs")
    for part, size in paths:
        old.path_check(part, size)
        part.unlink()
    return digest


def labels(kind, cam):
    spec = design()["inputs"]["campus"]
    if kind == "campus1":
        source = spec["labels1"]
        b = local.raw_file(local.workspace("campus-1")/source["name"], source["bytes"])
        check(tiles.digest(b) == source["sha256"], "Check scenario 1 annotations")
        key = f"bboxF1C{cam}.json"
    else:
        check(kind == "campus2" and cam in (17, 24), "Unexpected scenario")
        b = old.annotations(local.workspace("campus-v2"))
        key = f"bboxF2C{cam}.json"
    subset, = [x for n, x in old.scan.safe_members(b).items() if n.split("/")[-1] == key]
    times = [[] for _ in range(300)]
    for origin in json.loads(subset, parse_float=Decimal)["visualObj"]:
        if origin["category"].strip().casefold() not in ("person", "human"):
            continue
        for item in origin["tbbox"]:
            t = item["time"]
            if t < 0 or t >= 300 or int(t) != t or item["fully_visible"] != 1:
                continue
            box = [2*item["bbox"][k] for k in ("left", "top", "right", "bot")]
            if not tiles.valid(box):
                continue
            rect = tuple(float(v) for v in tiles.clip(box, 1920, 1080))
            check(tiles.valid(rect), "Fully visible box lies outside picture")
            times[int(t)].append(rect)
    return times


def selection():
    omit = old.scan.PLAN["cameraNotes"]["1"]
    exceptions = set(omit["lower"]+omit["padding"])
    check(exceptions == {3, 4, 5, 8, 13, 15, 19, 20}, "Check publisher notes")
    rank = sorted((-sum(map(len, labels("campus1", n))), n)
                  for n in range(1, 26) if n not in exceptions)
    check(rank[:3] == [(-46, 2), (-35, 12), (-33, 1)], "Camera choices would change")
    return rank


def prepare():
    body = design()["inputs"]["campus"]
    a, ann = body["archive1"], body["labels1"]
    listing = old.scan.record("campus", old.scan.remote("campus"))
    check(listing[a["name"]] == (a["bytes"], a["listingOnly"]), "Changed archive listing")
    folder = local.workspace("campus-1", create=True)
    if not (folder/ann["name"]).exists():
        raw = old.scan.remote("campus", ann["name"])
        check(tiles.digest(raw) == ann["sha256"], "Annotation source changed")
        local.save(folder/ann["name"], raw)
    selection()
    tail = read(a["bytes"]-a["tailBytes"], a["tailBytes"])
    verify_tail(tail, a)
    for n in (1, 2, 12):
        print(file(n), receive(folder, n, a), flush=True)


def main():
    p = argparse.ArgumentParser(description=__doc__)
    p.add_argument("--get", action="store_true")
    args = p.parse_args()
    if args.get:
        prepare()
    selection()
    a = design()["inputs"]["campus"]["archive1"]
    for n in (1, 2, 12):
        name = file(n)
        _, _, size, crc = a["members"][name]
        print(name, old.file_digest(local.workspace("campus-1")/name, size, crc))


if __name__ == "__main__":
    main()
