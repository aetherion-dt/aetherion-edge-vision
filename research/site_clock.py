"""Verify a fixed-view video sample and compare the container and decoded clocks.

No downloads, local paths or frame images in the report. Use --archive only
with the publisher's exact ZIP. --members accepts the pinned range extracts.
"""

import argparse
from collections import Counter, defaultdict
from hashlib import sha256
import json
import os
from pathlib import Path, PurePosixPath
import re
import subprocess
import tempfile
from zipfile import ZipFile
from zlib import crc32

ROOT = Path(__file__).resolve().parents[1]
INPUT = ROOT / "research/site-clock-inputs.json"
OUTPUT = ROOT / "outputs/site-clock.json"
PIN = "dba573fed6328b124a9a3fe993b3bb98c13cf0e25e70e7b24c8957796e4b8499"
OUTPUT_PIN = "d63d116ef6bf7a4fec4ec05b9ede69bbf3a7b9cefe299a850729a63d82593b1d"


def check(condition, message):
    if not condition:
        raise ValueError(message)


def digest(path):
    with path.open("rb") as source:
        h = sha256()
        for b in iter(lambda: source.read(1 << 20), b""):
            h.update(b)
    return h.hexdigest()


def spec():
    raw = INPUT.read_bytes()
    check(sha256(raw).hexdigest() == PIN, "Changed input receipt")
    return json.loads(raw)


def select(entries):
    """Directory order is not a proxy for the order of the local file headers."""
    by_prefix = defaultdict(list)
    seen = set()
    count = 0
    for entry in sorted(entries, key=lambda v: v.header_offset):
        file = PurePosixPath(entry.filename)
        if entry.is_dir() or "__MACOSX" in file.parts or file.suffix.lower() not in (".mp4", ".mov"):
            continue
        prefix = file.name[:6]
        check(re.fullmatch(r"[0-9]{6}", prefix) and entry.header_offset not in seen
              and entry.header_offset >= 0 and 0 < entry.file_size <= 256 << 20,
              "Invalid camera entry")
        seen.add(entry.header_offset)
        count += 1
        by_prefix[prefix].append((entry.file_size, count, entry))
    for prefix, rows in sorted(by_prefix.items()):
        yield prefix, len(rows), *min(rows, key=lambda x: x[:2])


def verify(data, row):
    check(len(data) == row["bytes"] and f"{crc32(data):08x}" == row["crc32"]
          and sha256(data).hexdigest() == row["sha256"], "Camera member changed")
    return data


def archived(path, receipt):
    source = receipt["source"]
    check(path.stat().st_size == source["archiveBytes"]
          and digest(path) == source["publisherSHA256"], "Wrong archive or incomplete download")
    with ZipFile(path) as z:
        chosen = select(z.infolist())
        for (prefix, count, size, pos, entry), row in zip(chosen, receipt["samples"], strict=True):
            check((prefix, count, size, pos) ==
                  (row["prefix"], row["listed"], row["bytes"], row["ordinal"])
                  and f"{entry.CRC:08x}" == row["crc32"], "Camera selection changed")
            yield row, verify(z.read(entry), row)


def members(folder, receipt):
    for i, row in enumerate(receipt["samples"], 1):
        path = folder / f"sample-{i:03}.mp4"
        check(path.is_file() and not path.is_symlink() and path.stat().st_size == row["bytes"],
              "Expected the original member bytes in sample-001.mp4 through sample-011.mp4")
        yield row, verify(path.read_bytes(), row)


def probe(path, threads):
    opts = ["ffprobe", "-v", "error", "-protocol_whitelist", "file", "-format_whitelist", "mov",
            "-threads", str(threads), "-select_streams", "v:0", "-show_entries",
            "stream=codec_name,width,height,time_base,duration_ts,start_pts,nb_frames:"
            "packet=pts,flags:frame=pts", "-of", "json", str(path)]
    result = subprocess.run(opts, timeout=180, check=True, capture_output=True)
    meta = json.loads(result.stdout)
    check(len(meta["streams"]) == 1, "Expected a video stream")
    stream = meta["streams"][0]
    check(stream["time_base"] == "1/1000" and stream["start_pts"] == 0
          and stream["codec_name"] in ("hevc", "h264"), "Video clock or codec changed")
    records = meta["packets_and_frames"]
    check(all(x["type"] in ("packet", "frame") for x in records), "Unrecognized stream item")
    packets = [r for r in records if r["type"] == "packet"]
    check(all(r["flags"] in ("K__", "___") for r in packets)
          and len(packets) == int(stream["nb_frames"]), "Container packet inventory changed")
    pts = [r["pts"] for r in packets]
    decoded = [r["pts"] for r in records if r["type"] == "frame"]
    return stream, pts, decoded, bool(result.stderr.strip())


def ordered(times):
    return (type(times) is list and len(times) >= 2 and all(type(x) is int and x >= 0 for x in times)
            and all(a < b for a, b in zip(times, times[1:])))


def ranges(pts, decoded):
    present = set(decoded)
    check(ordered(pts) and pts[0] == 0 and ordered(decoded) and present <= set(pts),
          "This sample requires unique, ordered timestamps from the same clock")
    runs = []
    for i, value in enumerate(pts):
        if value in present:
            continue
        if runs and runs[-1][1] == i:
            runs[-1][1] += 1
        else:
            runs.append([i, i + 1])
    return runs


def recover(pts, runs):
    omitted = set()
    last = -1
    for a, b in runs:
        check(type(a) is int and type(b) is int and last < a < b <= len(pts),
              "Missing runs must be nonempty, maximal, ordered and disjoint")
        omitted.update(range(a, b))
        last = b
    return [t for i, t in enumerate(pts) if i not in omitted]


def metrics(pts, decoded, duration):
    missing = ranges(pts, decoded)
    n = len(pts)
    check(type(duration) is int and pts[-1] < duration, "Bad stream duration")
    # Keep the denominator until display. A drop can leave the last decoded
    # timestamp much earlier than stream duration.
    errors = [abs(t * n - i * duration) for i, t in enumerate(decoded)]
    first_peak = errors.index(max(errors))
    boundaries = [*pts, duration]
    return dict(packets=n, decoded=len(decoded), missing=n - len(decoded),
                unavailableMS=sum(boundaries[b] - boundaries[a] for a, b in missing),
                maxPacketStepMS=max(b - a for a, b in zip(pts, pts[1:])),
                maxFrameStepMS=max(b - a for a, b in zip(decoded, decoded[1:])),
                peakIndex=first_peak, peakNumerator=errors[first_peak],
                over250MS=sum(e > 250*n for e in errors))


def entry(key, stream, pts, decoded, errors):
    size = [stream["width"], stream["height"]]
    check((size, stream["codec_name"]) in (([1920, 1080], "hevc"), ([704, 576], "h264")) and type(errors) is bool, "Changed stream properties")
    ms = stream["duration_ts"]
    return dict(key=key, codec=stream["codec_name"], size=size, durationMS=ms, probeErrors=errors, packetMS=pts,
                missingRuns=ranges(pts, decoded), summary=metrics(pts, decoded, ms))


def report(rows):
    totals = Counter()
    for x in rows:
        m = x["summary"]
        totals.update({k: m[k] for k in ("packets", "decoded", "missing", "over250MS", "unavailableMS")})
        totals["filesWithGaps"] += int(m["missing"] > 0)
        totals["filesWithErrors"] += int(x["probeErrors"])
        totals["listed"] += 1
    return dict(schema=1, input=PIN, samples=rows, totals=dict(totals))


def run(items, threads):
    rows = []
    with tempfile.TemporaryDirectory(prefix="site-clock-") as tmp:
        path = Path(tmp) / "member.mp4"
        for row, data in items:
            path.write_bytes(data)
            try:
                rows.append(entry(row["key"], *probe(path, threads)))
            finally:
                path.unlink()
    return report(rows)


def encode(data):
    return (json.dumps(data, sort_keys=True, separators=(",", ":"), allow_nan=False) + "\n").encode()


def audit(doc, receipt):
    verified = []
    for pin, row in zip(receipt["samples"], doc["samples"], strict=True):
        pts = row["packetMS"]
        frames = recover(pts, row["missingRuns"])
        stream = dict(codec_name=row["codec"], width=row["size"][0], height=row["size"][1], duration_ts=row["durationMS"])
        verified.append(entry(pin["key"], stream, pts, frames, row["probeErrors"]))
    check(encode(doc) == encode(report(verified)), "Clock report failed replay")
    return doc["totals"]


def stored():
    raw = OUTPUT.read_bytes()
    check(sha256(raw).hexdigest() == OUTPUT_PIN, "Clock output checksum mismatch")
    data = json.loads(raw)
    audit(data, spec())
    return data


def main():
    cli = argparse.ArgumentParser(description=__doc__)
    src = cli.add_mutually_exclusive_group()
    src.add_argument("--archive", type=Path, help="Publisher ZIP, verified before reading any member")
    src.add_argument("--members", type=Path, help="Directory of eleven original pinned range extracts")
    cli.add_argument("--threads", type=int, choices=(1, 2), default=1)
    args = cli.parse_args()
    os.umask(0o077)
    try:
        expected = stored()
        if args.archive or args.members:
            receipt = spec()
            items = archived(args.archive, receipt) if args.archive else members(args.members, receipt)
            data = run(items, args.threads)
            audit(data, receipt)
            check(encode(data) == encode(expected), "Decoder results differ from the pinned run")
        print(json.dumps(expected["totals"], sort_keys=True))
    except (OSError, ValueError, LookupError, TypeError, subprocess.SubprocessError) as e:
        cli.exit(1, "Clock check failed. Use the exact archive, members and decoder. "
                 f"({type(e).__name__})\n")


if __name__ == "__main__":
    main()
