"""Rebuild a small COCO photo slice from the original annotation release.

Default is a local check. Only --fetch contacts the official dataset bucket.
Keep the cache private. Never copy photos or embedded Flickr metadata to a build.
"""
from __future__ import annotations

import argparse
from collections import defaultdict
from concurrent.futures import ThreadPoolExecutor
from hashlib import sha256
from io import BytesIO
import json
import os
from pathlib import Path
import stat
import tempfile
import time
from urllib.error import HTTPError, URLError
from urllib.request import Request, urlopen
from zipfile import ZipFile
from zlib import crc32

ROOT = Path(__file__).resolve().parents[1]
DESIGN = ROOT / "research/torso-plan.json"
BUCKET = "https://s3.amazonaws.com/images.cocodataset.org/"
JOINTS = (5, 6, 11, 12)
ANNOTATIONS = "788e2dae83c86bd547be7fab269d6399df5671063d29a61360cdb2cc370d2b14"
DIRECTORY = "09cc31ac775e066f58d76ca7c455732525657ae7deae6d47872ea2b5d5a117a2"
ZIP_BYTES = 815585330
TAIL = 1000000


def require(ok, message):
    if not ok:
        raise ValueError(message)


def digest(b):
    return sha256(b).hexdigest()


def complete(a):
    return a["num_keypoints"] > 0 and all(a["keypoints"][3 * j + 2] >= 1 for j in JOINTS)


def occluded(a):
    return any(a["keypoints"][3 * j + 2] == 1 for j in JOINTS)


def prior_indices(mask):
    # MSB first over the 5,000 image rows sorted by ascending COCO image ID.
    raw = bytes.fromhex(mask)
    require(len(raw) == 625 and sum(x.bit_count() for x in raw) == 900, "Bad prior mask")
    return {i for i in range(5000) if raw[i // 8] & (128 >> (i % 8))}


def select(raw, mask):
    require(digest(raw) == ANNOTATIONS, "Different COCO keypoint file")
    source = json.loads(raw)
    licenses = {x["id"]: x["url"] for x in source["licenses"]}
    require(licenses[4] == "http://creativecommons.org/licenses/by/2.0/", "Check license")
    prior = prior_indices(mask)
    all_images = sorted(source["images"], key=lambda r: r["id"])
    by_image = defaultdict(list)
    for a in source["annotations"]:
        require(a["category_id"] == 1, "Unexpected annotation")
        by_image[a["image_id"]].append(a)
    pool = [(im, sorted(by_image[im["id"]], key=lambda a: a["id"]))
            for i, im in enumerate(all_images) if i not in prior and im["license"] == 4]
    clean = [(im, g) for im, g in pool if not any(a["iscrowd"] for a in g)]
    positive = [(im, g) for im, g in clean if any(complete(a) for a in g)]
    rank = lambda pair: digest(f'ev-pose-controls-v1/{pair[0]["id"]}'.encode())
    controls = sorted((p for p in clean if not p[1]), key=rank)[:50]
    rows = sorted(positive + controls, key=lambda p: p[0]["id"])
    target = [a for _, g in rows for a in g if complete(a)]
    info = dict(licensed=sum(x["license"] == 4 for x in all_images),
                eligibleLicenseAfterExclusion=len(pool), nonCrowd=len(clean),
                photosWithTargets=len(positive), noPersonAnnotation=len(controls),
                severalTargets=sum(sum(map(complete, g)) >= 2 for _, g in rows),
                targets=len(target), incomplete=sum(not complete(a) for _, g in rows for a in g),
                hidden=sum(map(occluded, target)), under120=sum(a["bbox"][3] < 120 for a in target),
                under120Hidden=sum(a["bbox"][3] < 120 and occluded(a) for a in target),
                orderSHA256=digest("".join(f'{r["id"]}\n' for r, _ in rows).encode()))
    return rows, info


def request(path, size, tail=False):
    headers = {"Accept-Encoding": "identity", "User-Agent": "AetherionEdgeVision/1.0"}
    if tail:
        headers["Range"] = f"bytes=-{TAIL}"
    url = BUCKET + path
    for attempt in range(4):
        try:
            with urlopen(Request(url, headers=headers), timeout=55) as r:
                require(r.geturl() == url and r.status == (206 if tail else 200), "Check source")
                if tail:
                    require(r.getheader("Content-Range") == f"bytes {ZIP_BYTES-TAIL}-{ZIP_BYTES-1}/{ZIP_BYTES}",
                            "Different image archive")
                data = r.read(size + 1)
                if len(data) == size:
                    return data
                raise OSError("Unexpected length")
        except (URLError, OSError) as e:
            if attempt == 3 or isinstance(e, HTTPError) and e.code in (401, 403, 404):
                raise
            time.sleep(2 ** attempt)
    raise ValueError("Download failed")


def local_file(path, get, validate, fetch):
    if not path.exists():
        require(fetch, f"Missing local input {path.name}")
        data = get()
        validate(data)
        path.parent.mkdir(mode=0o700, exist_ok=True, parents=True)
        with tempfile.NamedTemporaryFile(dir=path.parent, delete=False) as tmp:
            tmp.write(data)
        os.replace(tmp.name, path)
    require(stat.S_ISREG(path.lstat().st_mode), "Regular files required")
    data = path.read_bytes()
    validate(data)
    return data


def prepare(cache, fetch=False):
    plan = json.loads(DESIGN.read_bytes())
    data = plan["data"]
    cache = Path(cache)
    require(not fetch or ROOT not in cache.resolve().parents and ROOT != cache.resolve()
            or ROOT / "work" in cache.resolve().parents, "Use a private directory outside the checkout or work/")
    def annotations():
        raw = request("annotations/annotations_trainval2017.zip", data["annotationsBytes"])
        require(digest(raw) == data["annotationsSHA256"], "Different annotation archive")
        with ZipFile(BytesIO(raw)) as z:
            name = "annotations/person_keypoints_val2017.json"
            require(z.getinfo(name).file_size == 10020657, "Different annotation size")
            return z.read(name)
    anns = local_file(cache / "val-pose.json", annotations,
                      lambda x: require(digest(x) == ANNOTATIONS, "Bad labels"), fetch)
    end = local_file(cache / "val-end.bin", lambda: request("zips/val2017.zip", TAIL, True),
                     lambda x: require(digest(x) == DIRECTORY, "Bad archive directory"), fetch)
    rows, info = select(anns, data["excludedMSB"])
    require(info == data["selection"], "Different cohort")
    with ZipFile(BytesIO(end)) as archive:
        directory = {i.filename: (i.file_size, i.CRC) for i in archive.infolist()}

    def one(row):
        im, _ = row
        name = f'{im["id"]:012d}.jpg'
        require(im["file_name"] == name, "Unexpected filename")
        key = "val2017/" + name
        size, crc = directory[key]
        def verify(photo):
            require(len(photo) == size and photo.startswith(b"\xff\xd8") and crc32(photo) == crc,
                    "Photo differs from archive")
        return digest(local_file(cache / key, lambda: request(key, size), verify, fetch))

    with ThreadPoolExecutor(max_workers=4) as pool:
        hashes = list(pool.map(one, rows))
    require(len(hashes) == len(set(hashes)), "Duplicate photo")
    seen = set(json.loads((ROOT / "research/field-exposure.json").read_bytes())["groups"]["coco"])
    require(len(seen) == 900 and not set(hashes) & seen, "Previously used photo")
    require(digest("".join(h + "\n" for h in hashes).encode()) == data["orderedPhotoSHA256"],
            "Photo fingerprints changed")
    return rows, hashes


if __name__ == "__main__":
    parser = argparse.ArgumentParser(description=__doc__)
    parser.add_argument("--cache", type=Path, default=ROOT / "work/torso")
    parser.add_argument("--fetch", action="store_true", help="Read the source terms before downloading")
    opts = parser.parse_args()
    cohort, _hashes = prepare(opts.cache, opts.fetch)
    print(len(cohort), "distinct photos verified against the archive and prior use")
