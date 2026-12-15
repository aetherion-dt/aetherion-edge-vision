"""Read one public JPEG per recording from the pinned parking release.

The only network command is --prepare NAME. Files stay in work/NAME.
The loader uses the pinned public source without credentials. No member
paths are extracted. The source annotation archives remain local and
their tracking attributes are ignored when scoring each still image.
The individual frame files are never part of the demo or its ZIP.
"""
import argparse
from contextlib import contextmanager
import hashlib
from io import BytesIO
import json
import math
from pathlib import Path
import re
import struct
import sys
from urllib.error import HTTPError, URLError
from urllib.request import Request, urlopen
from xml.etree import ElementTree as xml
from zipfile import ZipFile
import zlib

ROOT = Path(__file__).resolve().parents[1]
PLAN = json.loads((ROOT / "research/aerial-plan.json").read_bytes())
SOURCE = PLAN["source"]
SPECS = PLAN["acquisition"]
ARCHIVES = SPECS["groups"]
LABELS = SPECS["annotations"]
API = "https://zenodo.org/api/records/21216709"
MAX_PREFIX = 2 * 1024 * 1024
LIMIT = 3 * 1024 * 1024


class Incomplete(ValueError):
    """Need more prefix bytes to check a header, payload or descriptor."""


def check(condition, message):
    if not condition:
        raise ValueError(message)


def digest(raw):
    return hashlib.sha256(raw).hexdigest()


def workspace(name, create=False):
    check(re.fullmatch(r"[a-z][a-z0-9-]{0,39}", name), "Choose a short local study name")
    folder = ROOT / "work" / name
    check(folder.resolve() == folder, "Redirected work directory")
    if create:
        folder.mkdir(mode=0o700, parents=True, exist_ok=True)
    check(folder.is_dir(), "Prepare the dataset first")
    if sys.platform != "win32":
        check(folder.stat().st_mode & 0o077 == 0, "Use a private work directory (mode 0700)")
    return folder


def save(path, data):
    check(path.resolve() == path, "Redirected result")
    if path.exists():
        check(path.is_file() and path.read_bytes() == data, "Local file conflicts with verified input")
        return
    with path.open("xb") as f:
        path.chmod(0o600)
        f.write(data)


def raw_file(path, limit):
    check(path.resolve() == path and path.is_file() and 0 < path.stat().st_size <= limit,
          "Missing, redirected or oversized input")
    return path.read_bytes()


@contextmanager
def remote(spec=None, bounds=None):
    url = API
    headers = {"Accept-Encoding": "identity", "User-Agent": "Aetherion-Edge-Vision/field-study"}
    if spec:
        check(spec in ARCHIVES + LABELS and re.fullmatch(r"[a-zA-Z0-9-]+\.zip", spec["name"]),
              "Unknown archive")
        check(spec not in ARCHIVES or bounds is not None, "Image archives require bounded reads")
        url += "/files/" + spec["name"] + "/content"
    if bounds:
        lo, hi = bounds
        check(spec in ARCHIVES and 0 <= lo <= hi < spec["bytes"] and hi-lo < MAX_PREFIX,
              "Out-of-bounds request")
        headers["Range"] = f"bytes={lo}-{hi}"
    with urlopen(Request(url, headers=headers), timeout=120) as response:
        check(response.geturl() == url, "The source redirected to another address")
        if bounds:
            expected = f"bytes {lo}-{hi}/{spec['bytes']}"
            check(response.status == 206 and response.headers.get("Content-Range") == expected,
                  "Partial reads unavailable. No full image archive will be downloaded.")
        else:
            check(response.status == 200 and (spec is None or spec in LABELS),
                  "Only complete annotation packages may be read")
        yield response


def check_metadata(record):
    info = record["metadata"]
    check(record["id"] == SOURCE["record"] and record["doi"] == SOURCE["doi"] and
          info["title"] == SOURCE["name"] and info["publication_date"] == SOURCE["date"],
          "Dataset version changed")
    check(info["access_right"] == "open" and info["license"]["id"] == "cc-by-4.0",
          "Check the current distribution terms")
    names = [" ".join(reversed(c["name"].split(", "))) for c in info["creators"]]
    check(names == SOURCE["authors"], "Source attribution changed")
    expected = {s["name"]: (s["bytes"], "md5:" + s["md5"]) for s in ARCHIVES + LABELS}
    actual = {row["key"]: (row["size"], row["checksum"]) for row in record["files"]}
    check(len(record["files"]) == len(actual) and expected == actual, "Release contents changed")


def partial(spec, offset, size):
    with remote(spec, (offset, offset+size-1)) as response:
        buf = response.read(size+1)
        check(len(buf) == size, "Short range response")
        return buf


def members(spec, read=partial):
    """Read the small central directory only. No archive member paths are written."""
    n = spec["bytes"]
    tail = read(spec, n-22, 22)
    sig, disk, where, k, count, size, offset, comment = struct.unpack("<4s4H2IH", tail)
    check(sig == b"PK\x05\x06" and disk == where == comment == 0 and k == count
          and count == 1+len(spec["series"]) and offset+size == n-22 and 0 < size < 4096,
          "Unexpected outer ZIP layout")
    central = read(spec, offset, size)
    prefix = spec["name"][:-4] + "/"
    found = {}
    # ZipFile offsets refer to the beginning of this short in-memory buffer.
    with ZipFile(BytesIO(central + tail)) as z:
        check(len(z.infolist()) == count, "Unexpected image archive membership")
        for entry in z.infolist():
            if entry.is_dir():
                check(entry.filename == prefix, "Unexpected directory")
                continue
            match = re.fullmatch(re.escape(prefix) + r"DJI_\d+_(\d{4})_D\.zip", entry.filename)
            check(match and entry.compress_type == 8 and entry.flag_bits == 8,
                  "Unexpected recording container")
            i = int(match[1])
            start = offset + entry.header_offset
            check(i in spec["series"] and i not in found and entry.compress_size > MAX_PREFIX
                  and 0 <= start < offset and start+entry.compress_size <= offset,
                  "Bad recording index")
            found[i] = (start, entry.filename)
    check(sorted(found) == spec["series"], "Missing recording")
    return found


def local_header(data, start=0):
    if len(data)-start < 30:
        raise Incomplete("Short ZIP header")
    magic, _, flags, method, _, _, crc, packed, size, length, extra = struct.unpack_from(
        "<4s5H3I2H", data, start)
    check(magic == b"PK\x03\x04" and 0 < length < 256 and extra <= 256, "Bad ZIP header")
    pos = start + 30
    if len(data) < pos + length + extra:
        raise Incomplete("Short ZIP member name")
    name = data[pos:pos+length].decode("ascii")
    return name, pos+length+extra, method, flags, packed, size, crc


def jpeg_size(data):
    """Read only SOF dimensions. Full pixel decoding belongs to local inference."""
    check(data[:2] == b"\xff\xd8" and data[-2:] == b"\xff\xd9", "Not a complete JPEG")
    at = 2
    while at + 9 < len(data):
        check(data[at] == 255, "Invalid JPEG segment")
        code = data[at+1]
        length = int.from_bytes(data[at+2:at+4], "big")
        check(length >= 2 and at+2+length <= len(data), "Invalid JPEG length")
        if code in (192, 193, 194):
            h, w = struct.unpack_from(">HH", data, at+5)
            return w, h
        at += 2+length
    raise ValueError("No supported JPEG size")


def first_image(compressed, name):
    """Decode at most one inner DEFLATE stream and verify its data descriptor."""
    parent, start, method, flags, *_ = local_header(compressed)
    check(parent == name and method == flags == 8, "Mismatched recording header")
    archive = zlib.decompressobj(-15).decompress(compressed[start:], LIMIT+1)
    check(len(archive) <= LIMIT, "Unexpected recording expansion")
    sub = Path(name).stem
    key, position, method, flags, packed, size, _ = local_header(archive)
    if key.endswith("/"):
        check(key == sub + "/" and size == packed == 0, "Unexpected sequence directory")
        key, position, method, flags, *_ = local_header(archive, position)
    match = re.fullmatch(re.escape(sub)+r"/frame_(\d{6})\.jpg", key)
    check(match and flags == method == 8, "The first entry is no longer the expected image")
    raw = archive[position:]
    stream = zlib.decompressobj(-15)
    data = stream.decompress(raw, LIMIT+1)
    check(len(data) <= LIMIT, "Unexpected JPEG expansion")
    if not stream.eof or len(stream.unused_data) < 16:
        raise Incomplete("Need more bytes to verify the selected JPEG")
    sig, crc, packed, original = struct.unpack_from("<4sIII", stream.unused_data)
    check(sig == b"PK\x07\x08" and crc == zlib.crc32(data) and len(data) == original
          and packed == len(raw)-len(stream.unused_data), "Image integrity check failed")
    check(jpeg_size(data) == (SPECS["width"], SPECS["height"]), "Unexpected image geometry")
    return int(match[1]), data


def fetch_image(spec, offset, name):
    buf = bytearray()
    with remote(spec, (offset, offset + MAX_PREFIX-1)) as response:
        while len(buf) < MAX_PREFIX:
            block = response.read(65536)
            if not block:
                break
            buf.extend(block)
            try:
                return first_image(buf, name)
            except Incomplete:
                continue
    raise ValueError("The selected image exceeds the range budget")


def annotation_files(folder):
    """Verify both original text releases before reading an XML or TXT member."""
    for spec in LABELS:
        buf = raw_file(folder / spec["name"], spec["bytes"])
        check(len(buf) == spec["bytes"] and digest(buf) == spec["sha256"] and
              hashlib.md5(buf, usedforsecurity=False).hexdigest() == spec["md5"],
              "Annotation hash mismatch")


def box(coords):
    check(len(coords) == 4 and all(math.isfinite(n) for n in coords), "Invalid annotation")
    l, t, r, b = (min(max(0, x), lim) for x, lim in zip(coords, (1920, 1080)*2))
    check(l < r and t < b, "Empty annotation after clipping")
    return (l, t, r, b)


def match_labels(voc, yolo, frame):
    check(b"<!" not in voc, "Unexpected XML directive")
    tree = xml.fromstring(voc)
    check(tree.tag == "annotation" and tree.findtext("size/width") == "1920"
          and tree.findtext("size/height") == "1080", "Unknown annotation geometry")
    # The XML says .PNG, the released frame is .jpg. Compare numeric stems,
    # declared size and annotations, without treating them as the same encoding.
    expected = f"frame_{frame:06d}"
    check(tree.findtext("filename") == expected + ".PNG", "Frame number mismatch")
    pascal, normalized = [[], []], [[], []]
    for obj in tree.findall("object"):
        name = obj.findtext("name")
        check(name in PLAN["labels"], "Unexpected category")
        rotation = obj.findtext("attributes/attribute[name='rotation']/value", "0")
        check(float(rotation) == 0, "Rotated boxes require a different protocol")
        coords = [float(obj.findtext("bndbox/" + k)) for k in ("xmin", "ymin", "xmax", "ymax")]
        pascal[PLAN["labels"].index(name)].append(box(coords))
    for row in yolo.decode("ascii").splitlines():
        if not row.strip():
            continue
        values = row.split()
        check(len(values) == 5 and values[0] in ("0", "1"), "Unexpected YOLO label")
        x, y, w, h = map(float, values[1:])
        normalized[int(values[0])].append(box([
            (x-w/2)*1920, (y-h/2)*1080, (x+w/2)*1920, (y+h/2)*1080]))
    largest = 0
    for targets, candidates in zip(pascal, normalized):
        check(len(targets) == len(candidates), "Disagreeing class counts")
        for target in targets:
            worst, index = min((max(abs(a-b) for a, b in zip(target, other)), i)
                               for i, other in enumerate(candidates))
            check(worst <= 1, "Annotation formats differ by more than one pixel")
            candidates.pop(index)
            largest = max(worst, largest)
    return pascal, largest


def read_samples(folder):
    """Return boxes for local scoring only. Never serialize these objects."""
    annotation_files(folder)
    samples = []
    with ZipFile(folder/"PASCAL.zip") as voc, ZipFile(folder/"YOLO.zip") as yolo:
        for z, prefix, ext in [(voc, "PASCAL", ".xml"), (yolo, "YOLO", ".txt")]:
            members = [m.filename for m in z.infolist() if m.filename.endswith(ext)]
            expected = {f"{prefix}/{i:02d}D/frame_{j:06d}{ext}"
                        for i, n in enumerate(SPECS["frameCounts"], 1) for j in range(n)}
            check(len(members) == len(expected) and set(members) == expected,
                  "Frame inventory changed")
        check(yolo.read("YOLO/obj.names").decode().splitlines() == PLAN["labels"],
              "Unexpected class order")
        for i in range(1, 12):
            files = list(folder.glob(f"{i:02d}-*.jpg"))
            check(len(files) == 1, "Expected one selected frame per sequence")
            path = files[0]
            suffix = re.fullmatch(r"\d{2}-(\d{6})\.jpg", path.name)
            check(suffix, "Unexpected local name")
            frame = int(suffix[1])
            check(frame < SPECS["frameCounts"][i-1], "Frame is outside the label inventory")
            raw = raw_file(path, LIMIT)
            check(jpeg_size(raw) == (1920, 1080), "Wrong frame size")
            stem = f"{i:02d}D/frame_{frame:06d}"
            objects, delta = match_labels(voc.read("PASCAL/"+stem+".xml"),
                                          yolo.read("YOLO/"+stem+".txt"), frame)
            samples.append((i, frame, path, digest(raw), objects, delta))
    return samples


def index(samples):
    """The public input manifest contains no pixels or individual annotations."""
    entries = []
    for i, frame, _, sha, targets, delta in samples:
        entries.append({
            "series": i, "frame": frame, "sha256": sha,
            "boxes": [len(a) for a in targets],
            "acrossCenter": [sum(l < 960 < r for l, _, r, _ in a) for a in targets],
            "maxEdgeDifferencePX": round(delta, 6),
        })
    check(len({r["sha256"] for r in entries}) == 11, "Repeated selected frames")
    return dict(schema=1, doi=SOURCE["doi"],
                planSHA256=digest((ROOT / "research/aerial-plan.json").read_bytes()),
                annotationFrames=sum(SPECS["frameCounts"]),
                classes=PLAN["targets"], frames=entries)


PINS = ROOT / "outputs/aerial-inputs.json"


def load(name):
    records = read_samples(workspace(name))
    check(index(records) == json.loads(PINS.read_bytes()), "Selected frames or labels changed")
    return records


def prepare(name):
    folder = workspace(name, create=True)
    pins = json.loads(PINS.read_bytes())
    with remote() as response:
        check_metadata(json.loads(response.read(512_000)))
    for spec in LABELS:
        target = folder / spec["name"]
        if not target.exists():
            with remote(spec) as response:
                payload = response.read(spec["bytes"]+1)
                check(digest(payload) == spec["sha256"], "Changed annotation package")
                save(target, payload)
    annotation_files(folder)
    for spec in ARCHIVES:
        entries = members(spec)
        for i, (offset, member) in sorted(entries.items()):
            ref = pins["frames"][i-1]
            frame = ref["frame"]
            target = folder / f"{i:02d}-{frame:06d}.jpg"
            if not target.exists():
                index_number, data = fetch_image(spec, offset, member)
                check(index_number == frame and digest(data) == ref["sha256"], "Wrong selected image")
                save(target, data)
            check(digest(raw_file(target, LIMIT)) == ref["sha256"], "Cached image differs")
            print("Verified series", i, flush=True)
    return load(name)


def main():
    cli = argparse.ArgumentParser(description=__doc__)
    op = cli.add_mutually_exclusive_group(required=True)
    op.add_argument("--prepare", metavar="NAME", help="Read two annotation packages and 11 images")
    op.add_argument("--check", metavar="NAME", help="Recheck an existing local copy without networking")
    args = cli.parse_args()
    records = prepare(args.prepare) if args.prepare else load(args.check)
    print(len(records), "selected frames checked against both annotation formats")
    print("Reference boxes", [sum(len(s[4][i]) for s in records) for i in (0, 1)])


if __name__ == "__main__":
    try:
        main()
    except (HTTPError, URLError, OSError, ValueError, KeyError, zlib.error) as error:
        sys.exit(str(error))
