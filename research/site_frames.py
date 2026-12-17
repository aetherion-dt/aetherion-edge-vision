"""Check eight fixed-view stills and their transcribed time displays.

Running this file without a source uses the checked-in JPEG bytes. With the
pinned originals it verifies FFmpeg presentation times and the exact crops.
The local step cannot verify what the in-picture clock was synchronized to.
"""

import argparse
from hashlib import sha256
import json
import os
from pathlib import Path
import re
import subprocess
import tempfile

if __package__:
    from . import site_clock as timing
else:
    import site_clock as timing

ROOT = timing.ROOT
FILE = ROOT / "outputs/site-stills.json"
PIN = "046b459f0dc9302c1c7afc06130f66c0cfb5df7bca408ecdbdfd21d63ffaea89"
check = timing.check
INDICES = [0, 410, 661, 820]
# Manual transcription at whole-second resolution. No date or timezone.
READS = {
    "S04": ["18:07:02", "18:07:40", "18:09:22", "18:09:52"],
    "S09": ["11:58:44", "11:59:01", "11:59:11", "11:59:17"],
}
CROP = [392, 8, 1440, 864]
SIZE = [960, 576]


def seconds(time):
    check(re.fullmatch(r"(?:[01][0-9]|2[0-3]):[0-5][0-9]:[0-5][0-9]", time), "Invalid display")
    h, m, s = map(int, time.split(":"))
    return 3600*h + 60*m + s


def name(key, n):
    return f"media/clock-{key.lower()}-{n}.jpg"


def manifest(frames):
    clock = timing.stored()
    receipts = {v["key"]: v for v in timing.spec()["samples"]}
    crops = {}
    for row in clock["samples"]:
        key = row["key"]
        if key not in READS:
            continue
        shots = []
        pts = timing.recover(row["packetMS"], row["missingRuns"])
        for n, (index, read) in enumerate(zip(INDICES, READS[key], strict=True)):
            path = name(key, n)
            b = frames[path]
            check(b[:2] == b"\xff\xd8" and b[-2:] == b"\xff\xd9"
                  and b"Exif\x00\x00" not in b and b"GPSLatitude" not in b, "Unexpected JPEG")
            shots.append(dict(index=index, ptsMS=pts[index], display=read,
                              displayElapsed=seconds(read) - seconds(READS[key][0]),
                              file=path, bytes=len(b), sha256=sha256(b).hexdigest()))
        crops[key] = dict(source=receipts[key]["sha256"], shots=shots)
    check(set(crops) == set(READS) and len(frames) == 8, "Incomplete comparison")
    return dict(schema=1, clock=timing.OUTPUT_PIN, crop=CROP, size=SIZE, samples=crops,
                source="https://data.mendeley.com/datasets/ww7rt2rnk6/1",
                license="https://creativecommons.org/licenses/by/4.0/",
                credit="Arman Keresh, IITU Multi-Temporal Building Floor-Count Dataset, v1",
                changes="Cropped and resized stills. Displayed times transcribed by inspection.")


def extract(items):
    out = {}
    for row, data in items:
        key = row["key"]
        if key not in READS:
            continue
        with tempfile.TemporaryDirectory(prefix="clock-stills-") as tmp:
            source = Path(tmp) / "in.mp4"
            source.write_bytes(data)
            select = "+".join(f"eq(n,{n})" for n in INDICES)
            x, y, w, h = CROP
            vf = (f"select='{select}',showinfo,crop={w}:{h}:{x}:{y},"
                  f"scale={SIZE[0]}:{SIZE[1]}:flags=area,setsar=1")
            cmd = ["ffmpeg", "-nostdin", "-v", "info", "-protocol_whitelist", "file",
                   "-format_whitelist", "mov", "-threads", "1", "-i", str(source),
                   "-map", "0:v:0", "-an", "-sn", "-dn", "-map_metadata", "-1",
                   "-filter_threads", "1", "-vf", vf, "-fps_mode", "passthrough",
                   "-q:v", "2", "-threads:v", "1", "-bitexact", str(Path(tmp)/"%d.jpg")]
            result = subprocess.run(cmd, timeout=180, capture_output=True, check=True)
            times = [int(v) for v in re.findall(rb"\bn:\s*\d+\s+pts:\s*(\d+)\s+pts_time:", result.stderr)]
            check(b"time_base: 1/1000" in result.stderr and len(times) == 4, "Unknown extraction clock")
            c = next(v for v in timing.stored()["samples"] if v["key"] == key)
            pts = timing.recover(c["packetMS"], c["missingRuns"])
            check(times == [pts[i] for i in INDICES], "Decoder selected different pictures")
            for i in range(4):
                out[name(key, i)] = (Path(tmp) / f"{i+1}.jpg").read_bytes()
    return out


def audit(frames=None):
    raw = FILE.read_bytes()
    check(sha256(raw).hexdigest() == PIN, "Still manifest checksum changed")
    if frames is None:
        frames = {name(k, n): (ROOT / name(k, n)).read_bytes() for k in READS for n in range(4)}
    check(timing.encode(manifest(frames)) == raw, "Different public stills or clocks")
    return json.loads(raw)


def main():
    cli = argparse.ArgumentParser(description=__doc__)
    src = cli.add_mutually_exclusive_group()
    src.add_argument("--archive", type=Path)
    src.add_argument("--members", type=Path)
    args = cli.parse_args()
    os.umask(0o077)
    audit()
    if args.archive or args.members:
        spec = timing.spec()
        items = timing.archived(args.archive, spec) if args.archive else timing.members(args.members, spec)
        audit(extract(items))
    print("Verified eight stills and presentation times")


if __name__ == "__main__":
    main()
