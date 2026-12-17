"""Regenerate two short, silent parking views and a precomputed pixel-change chart.

The excerpts illustrate a clock ambiguity spotted during exploration. They are
not inputs to the 80-pair comparison. The full camera recordings stay private.
"""
import argparse
from hashlib import sha256
import json
import os
from pathlib import Path
import subprocess
from urllib.request import Request, urlopen

if __package__:
    from . import offsets_inputs as source
else:
    import offsets_inputs as source


check = source.check
DEST = source.ROOT/"outputs"/"offsets-media.json"
BASE = "https://mevadata-public-01.s3.amazonaws.com/drops-123-r13/2018-03-07/17/"
VIEWS = {
    "a": {
        "name": "2018-03-07.16-55-00.17-00-00.bus.G340.r13.avi",
        "size": 136971392,
        "sourceHash": "d6b2eb3b13f4de4ae6f30a9e5709b0f8bcd97fecb57c5626f2e7450b25dc6a95",
        "sourceFrames": 9000,
        "start": 930, "frames": 480, "crop": [256, 0, 896, 384],
    },
    "b": {
        "name": "2018-03-07.16-55-06.17-00-06.school.G424.r13.avi",
        "size": 115078230,
        "sourceHash": "25f4b020999c2deec38f322157e9c1a7baea0f9d5ecfb4ee3a71985808b1292c",
        "sourceFrames": 9008,
        "start": 690, "frames": 960, "crop": [648, 140, 560, 240],
    },
}
FFMPEG = ["ffmpeg", "-nostdin", "-v", "error", "-xerror", "-protocol_whitelist", "file,pipe",
          "-threads", "1", "-filter_threads", "1"]


def get_original(key, fetch):
    rec = VIEWS[key]
    name = source.WORK/("camera-"+key+".avi")
    check(name.parent.resolve() == source.WORK and not name.is_symlink(), "Unexpected input folder")
    if fetch and not name.exists():
        source.valid(source.WORK/"download", True)
        req = Request(BASE+rec["name"], headers={"Accept-Encoding": "identity"})
        with urlopen(req, timeout=60) as response:
            check(response.geturl() == req.full_url and response.status == 200 and
                  int(response.headers["Content-Length"]) == rec["size"], "Check the release")
            data = response.read(rec["size"]+1)
        check(len(data) == rec["size"] and sha256(data).hexdigest() == rec["sourceHash"],
              "Wrong original")
        with open(name, "xb", opener=lambda p, f: os.open(p, f, 0o600)) as fp:
            fp.write(data)
    check(name.is_file() and name.stat().st_size == rec["size"] and
          sha256(name.read_bytes()).hexdigest() == rec["sourceHash"], "Check the private original")
    probe(name, 1920, 1080, rec["sourceFrames"], "avi")
    return name


def probe(name, w, h, frames, fmt):
    args = ["ffprobe", "-v", "error", "-protocol_whitelist", "file", "-f", fmt, "-show_streams",
            "-show_chapters", "-show_format", "-of", "json", str(name)]
    info = json.loads(subprocess.check_output(args))
    stream, = info["streams"]
    check(stream["codec_name"] == "h264" and stream["width"] == w and stream["height"] == h
          and stream["r_frame_rate"] == "30/1" and stream["avg_frame_rate"] == "30/1"
          and stream["pix_fmt"] == "yuv420p" and int(stream["nb_frames"]) == frames
          and abs(float(stream["duration"])-frames/30) < 1e-5
          and float(stream["start_time"]) == 0 and not info["chapters"], "Verify frame clock")
    if fmt == "mov":
        check(not (set(info["format"].get("tags", {}))-{"major_brand", "minor_version",
                                                         "compatible_brands", "encoder"}),
              "Unexpected file metadata")


def export(name, rec, out):
    x, y, w, h = rec["crop"]
    a, b = rec["start"], rec["start"]+rec["frames"]
    transform = f"trim=start_frame={a}:end_frame={b},setpts=N/(30*TB),crop={w}:{h}:{x}:{y},setsar=1"
    args = FFMPEG+["-n", "-fflags", "+bitexact", "-f", "avi", "-i", str(name), "-map", "0:v:0",
                   "-map_metadata", "-1", "-map_chapters", "-1", "-an", "-sn", "-dn", "-vf", transform,
                   "-fps_mode", "passthrough", "-c:v", "libx264", "-pix_fmt", "yuv420p", "-crf", "20",
                   "-preset", "slow", "-bf", "0", "-g", "30", "-threads", "1", "-flags:v", "+bitexact",
                   "-bsf:v", "filter_units=remove_types=6", "-movflags", "+faststart", str(out)]
    subprocess.run(args, check=True)
    probe(out, w, h, rec["frames"], "mov")


def signal(path, rec):
    """Basis points of changed luma samples since the previous displayed frame."""
    w, h = rec["crop"][2:]
    area = w*h
    probe(path, w, h, rec["frames"], "mov")
    # Decode every third frame. Keep native Y values, excluding chroma.
    raw = subprocess.check_output(FFMPEG+["-f", "mov", "-i", str(path), "-an", "-sn", "-dn",
                                         "-vf", r"select=not(mod(n\,3)),extractplanes=y",
                                         "-fps_mode", "passthrough", "-f", "rawvideo", "-pix_fmt",
                                         "gray", "pipe:1"])
    check(len(raw) == area*(rec["frames"]//3), "Truncated frames")
    res = [None]
    prev = raw[:area]
    for j in range(area, len(raw), area):
        cur = raw[j:j+area]
        n = sum(abs(a-b) >= 20 for a, b in zip(prev, cur))
        res.append((10000*n+area//2)//area)
        prev = cur
    return res


def build(rebuild=False, write=False):
    spec = source.plan()
    data = {}
    for key, rec in VIEWS.items():
        name = "media/offsets/"+key+".mp4"
        path = source.ROOT/name
        check(path.parent.resolve() == path.parent, "Do not redirect the media directory")
        if write:
            path.parent.mkdir(exist_ok=True)
        if rebuild or write:
            original = get_original(key, False)
            if write:
                check(not path.exists() and not path.is_symlink(), "Do not replace an excerpt")
                export(original, rec, path)
            else:
                from tempfile import TemporaryDirectory
                with TemporaryDirectory(dir=source.WORK) as tmp:
                    test = Path(tmp)/"copy.mp4"
                    export(original, rec, test)
                    check(path.read_bytes() == test.read_bytes(), "Check encoder build")
        check(not path.is_symlink() and 10000 < path.stat().st_size < 5000000, "Unexpected media")
        data[key] = {**rec, "path": name, "url": BASE+rec["name"], "bytes": path.stat().st_size,
                     "sha256": source.digest(path.read_bytes()), "change": signal(path, rec)}
    return dict(schema=1, plan=source.PIN, credit=spec["source"]["dataset"],
                terms=spec["source"]["terms"], license=spec["source"]["license"], fps=30, rate=10,
                source="MEVA KF1 drops-123-r13", views=data,
                change="Precomputed. Fraction of crop samples whose Y byte changed by at least 20 "
                       "over 100 ms, rounded to basis points. The first sample has no predecessor.")


def main():
    p = argparse.ArgumentParser(description=__doc__)
    g = p.add_mutually_exclusive_group()
    g.add_argument("--fetch", action="store_true", help="Fetch just two public originals")
    g.add_argument("--write", action="store_true", help="Create new excerpts and a manifest")
    g.add_argument("--rebuild", action="store_true", help="Check the lossily encoded release")
    args = p.parse_args()
    if args.fetch:
        for key in VIEWS:
            get_original(key, True)
        return
    new = source.encode(build(rebuild=args.rebuild, write=args.write))
    if args.write:
        with DEST.open("xb") as fp:
            fp.write(new)
    check(DEST.read_bytes() == new, "Different change trace or video")
    print("Two silent excerpts and 480 chart positions", source.digest(new))


if __name__ == "__main__":
    main()
