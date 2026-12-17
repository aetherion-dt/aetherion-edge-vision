"""Pinned warehouse archive, split and weight checks. Offline unless --fetch is specified.

Do not extract the archive. Read only split metadata plus the original
authors' warehouse test JPEGs. This is a small transfer diagnostic.
"""
import argparse
from collections import Counter
from hashlib import sha256
import json
import math
import os
from pathlib import Path
import re
import tempfile
from urllib.parse import urlsplit
from urllib.request import Request, urlopen
from zipfile import ZipFile

ROOT = Path(__file__).resolve().parents[1]
WORK = ROOT / "work/ceiling"
WEIGHTS = ROOT / "work/offline"
DATA = WORK / "inputs/helmet_dataset_v1.zip"
PLAN = ROOT / "research/ceiling-plan.json"
PIN = "4bbe6a1e40477f24ca74b02268755201362e5bdb70c721710757d7117139228d"
CLASSES = ("helmet", "noHelmet")
SPLITS = ("train", "valid", "test")


def check(ok, reason):
    if not ok:
        raise ValueError(reason)


def digest(p):
    h = sha256()
    with p.open("rb") as stream:
        for block in iter(lambda: stream.read(2**20), b""):
            h.update(block)
    return h.hexdigest()


def encode(data):
    return (json.dumps(data, sort_keys=True, separators=(",", ":"), allow_nan=False)+"\n").encode()


def local(path):
    check(path.resolve() == path and ROOT/"work" in path.parents, "Use the local work folder only")
    return path


def unique(items):
    check(len(dict(items)) == len(items), "Duplicate keys")
    return dict(items)


def plan():
    check(digest(PLAN) == PIN, "Check the warehouse protocol")
    spec = json.loads(PLAN.read_bytes())
    for filename, expected in spec["frozen"].items():
        check(digest(ROOT/filename) == expected, "Source file differs from the protocol")
    check(digest(ROOT/spec["models"]["fixed"]) == spec["models"]["sha256"], "Crop protocol changed")
    return spec


def assets(spec):
    p = spec["models"]
    prior = json.loads((ROOT / p["fixed"]).read_bytes())
    hub = "https://huggingface.co/"
    items = {}
    for key in ("scale", "ppe", "newppe"):
        url, h = prior["models"][key]
        items[WEIGHTS/(key+".onnx")] = (hub+url, h)
    items[WEIGHTS/"multi.onnx"] = (hub+p["pose"]["revision"], p["pose"]["sha256"])
    rf = prior["rf"]
    for filename, h in rf["files"].items():
        items[WEIGHTS/filename] = (rf["source"]+"/resolve/"+rf["commit"]+"/"+filename, h)
    return items


def verify(path, expected, limit, size=None):
    check(local(path).is_file() and 0 < path.stat().st_size <= limit
          and (size is None or size == path.stat().st_size) and digest(path) == expected,
          "Missing or changed local input. See docs/ceiling.md")


def obtain(path, url, expected, size=None, download=False):
    """Optional one-file transfer. Verify before publishing the local filename."""
    limit = size or 200*2**20
    if not download or local(path).exists():
        return verify(path, expected, limit, size)
    check(urlsplit(url).scheme == "https" and urlsplit(url).hostname in
          ("data.mendeley.com", "huggingface.co"), "Unexpected publisher")
    local(path.parent).mkdir(mode=0o700, parents=True, exist_ok=True)
    req = Request(url, headers={"User-Agent": "EdgeVisionResearch/1.0",
                                "Accept-Encoding": "identity"})
    temporary = None
    try:
        with tempfile.NamedTemporaryFile(dir=path.parent, delete=False) as out:
            temporary = Path(out.name)
            with urlopen(req, timeout=90) as source:
                check(source.status == 200 and urlsplit(source.geturl()).scheme == "https",
                      "Expected the full HTTPS response")
                for block in iter(lambda: source.read(1 << 20), b""):
                    check(out.tell()+len(block) <= limit, "Download exceeds expected limit")
                    out.write(block)
        verify(temporary, expected, limit, size)
        os.link(temporary, local(path))
    finally:
        if temporary:
            temporary.unlink(missing_ok=True)


def read_meta(z, member):
    info = z.getinfo(member)
    check(0 < info.file_size <= 8*2**20 and info.compress_type == 8, "Check metadata size")
    return json.loads(z.read(member), object_pairs_hook=unique)


def assignment(spec, record):
    """The Roboflow field survives as historical metadata, never as a selector."""
    cfg = spec["partition"]
    a, = record["temporal"]
    check(a["source"] == cfg["warehouse"] and a["frames_unique"] == cfg["frames"]
          and a["duplicated_frames"] == 0 and a["gap"] == cfg["gap"] and
          a["dropped_boundary_frames"] == 2*cfg["gap"], "Inconsistent temporal split")
    wanted = {}
    for name in SPLITS:
        start, end = cfg["blocks"][name]
        check(a["blocks"][name] == {"first": start, "last": end, "frames": end-start+1},
              "Unexpected boundary")
        wanted.update({str(i): name for i in range(start, end+1)})
    check(a["assignment"] == wanted and len(wanted) == 795, "Unexpected source assignment")
    return {int(k): v for k, v in wanted.items()}


def truth(annotations, valid):
    """COCO xywh -> continuous corners. Internal index 0 always means helmet."""
    refs = {i: [[], []] for i in valid}
    seen = set()
    for row in annotations:
        idx = row["image_id"]
        if idx not in valid:
            continue
        cls = row["category_id"]
        x, y, w, h = row["bbox"]
        check(row["id"] not in seen and row["iscrowd"] == 0 and type(cls) is int and cls in (0, 1)
              and all(type(n) in (float, int) and math.isfinite(n) for n in (x, y, w, h))
              and 0 <= x < x+w <= 640 and 0 <= y < y+h <= 640, "Check test annotation")
        seen.add(row["id"])
        refs[idx][1-cls].append((x, y, x+w, y+h))
    return refs


def index(z, spec):
    names = z.namelist()
    check(len(names) == 7841 and len(set(names)) == len(names), "Unexpected archive listing")
    for key, h in spec["source"]["members"].items():
        check(z.getinfo(key).file_size <= 2**20 and sha256(z.read(key)).hexdigest() == h,
              "Metadata does not match the v1 archive")
    table = assignment(spec, read_meta(z, "dataset/split_manifest.json"))
    cfg = spec["partition"]
    membership, chosen, old = {}, {}, Counter()
    signatures = {}
    matches = 0
    for split in SPLITS:
        prefix = "dataset/"+split+"/"
        data = read_meta(z, prefix+"_annotations.coco.json")
        check([(r["id"], r["name"]) for r in data["categories"]] == [(0, "head"), (1, "helmet")],
              "Changed category order")
        ids = [v["id"] for v in data["images"]]
        check(len(ids) == len(set(ids)), "Duplicate COCO image")
        for item in data["images"]:
            if item["source_dataset"] != cfg["warehouse"]:
                continue
            f = item["frame"]
            check(type(f) is int and f not in membership and table.get(f) == split,
                  "Frame identity crosses a boundary")
            name = item["file_name"]
            check(re.fullmatch(f"frame_{f:06}" + r"_png\.rf\.[a-f0-9]{32}\.jpg", name),
                  "Unexpected warehouse member")
            k = prefix+name
            entry = z.getinfo(k)
            check(0 < entry.file_size < 2**20, "Image exceeds limit")
            code = (entry.file_size, entry.CRC)
            if code in signatures and signatures[code] != split:
                matches += 1
            signatures.setdefault(code, split)
            membership[f] = split
            if split == "test":
                check(item["height"] == item["width"] == cfg["side"], "Test grid changed")
                chosen[f] = k, item["id"]
                old[item["roboflow_split"]] += 1
    check(membership == table and len(chosen) == cfg["images"] and old == cfg["oldNames"],
          "Check delivered split and historical partition")
    check(matches == 0, "Investigate repeated CRC and size across partitions")
    refs = truth(data["annotations"], {k for _, k in chosen.values()})
    labels = [sum(len(r[i]) for r in refs.values()) for i in (0, 1)]
    check(labels == [cfg["labels"][k] for k in ("helmet", "head")], "Unexpected class totals")
    return [(f, chosen[f][0], refs[chosen[f][1]]) for f in sorted(chosen)]


def checked_archive(spec):
    item = spec["source"]
    verify(DATA, item["sha256"], item["bytes"], item["bytes"])
    return ZipFile(DATA)


def main():
    parser = argparse.ArgumentParser(description=__doc__)
    parser.add_argument("--fetch", choices=("dataset", "graphs"),
                        help="Download one selected input group under work/ after checking the terms")
    arg = parser.parse_args()
    os.umask(0o077)
    spec = plan()
    if arg.fetch != "graphs":
        source = spec["source"]
        if arg.fetch == "dataset":
            obtain(DATA, source["download"], source["sha256"], source["bytes"], True)
        with checked_archive(spec) as z:
            print("Warehouse test frames", len(index(z, spec)))
    if arg.fetch != "dataset":
        graphs = assets(spec)
        for path, (src, h) in graphs.items():
            obtain(path, src, h, download=arg.fetch == "graphs")
        print("Verified graphs", len(graphs))


if __name__ == "__main__":
    main()
