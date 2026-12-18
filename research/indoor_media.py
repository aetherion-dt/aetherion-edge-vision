"""Create six silent teaching excerpts from a verified MmodalFire v1 cache.

These crops are for the browser. The quantitative study always uses the
full-size masked originals. Do not use these selected clips as a test set.
"""

from __future__ import annotations

from argparse import ArgumentParser
from hashlib import sha256
import json
from pathlib import Path
from tempfile import TemporaryDirectory

if __package__:
    from . import indoor_clock as clock, indoor_collect as collect
else:
    import indoor_clock as clock
    import indoor_collect as collect

check = clock.check
ROOT = clock.HERE.parent
META = "outputs/indoor-media.json"
FPS = 25
CROP = [1600, 900, 224, 78]
# Post-scoring illustrations. Center block counted from zero. The last pair
# gives the center of a detail view in the exported 1280 x 720 frame.
CUTS = (
    ("R22", 50, "flame", [704, 386]),
    ("R03", 22, "flame", [734, 260]),
    ("R15", 9, "smoke", [707, 225]),
    ("R28", 78, "smoke", [702, 365]),
    ("R23", 210, "smoke", [689, 297]),
    ("R33", 50, "smoke", [640, 360]),
)


def probe(dest, count):
    info = json.loads(clock.output([
        "ffprobe", "-v", "error", *clock.MEDIA, "-count_frames", "-show_format", "-show_streams",
        "-show_entries", "packet=pts", "-of", "json", str(dest)
    ]))
    v, = info["streams"]
    check((v["codec_name"], v["pix_fmt"], v["width"], v["height"], v["avg_frame_rate"]) ==
          ("h264", "yuv420p", 1280, 720, f"{FPS}/1"), "Unexpected clip stream")
    check(int(v["nb_read_frames"]) == count and int(v["nb_frames"]) == count, "Frame count")
    check(set(info["format"].get("tags", {})) <= {"major_brand", "minor_version", "compatible_brands"}
          and v.get("tags", {}) == {"language": "und", "handler_name": "VideoHandler",
                                    "encoder": "Lavc libx264"}, "Unexpected tags")
    scale = int(v["time_base"].removeprefix("1/"))
    check(all(n * scale == FPS * p["pts"] for n, p in enumerate(info["packets"]))
          and len(info["packets"]) == count and int(v["duration_ts"]) * FPS == count * scale,
          "Invalid media clock")


def transcode(path, dest, selected):
    begin, end = selected[0], selected[-1]
    filters = (f"select=between(pts\\,{begin}\\,{end}),crop=" + ":".join(map(str, CROP)) +
               ",scale=1280:720:flags=lanczos:in_range=full:out_range=tv"
               ":in_color_matrix=bt601:out_color_matrix=bt709,format=yuv420p,setsar=1,"
               f"settb=1/{FPS},setpts=N")
    with TemporaryDirectory() as tmp:
        stats = Path(tmp) / "points"
        clock.output(clock.ffmpeg(path) + [
            "-ss", f"{max(0, begin / clock.TICK - 3):.6f}", "-copyts",
            "-t", f"{(end - begin) / clock.TICK + 5:.6f}", "-i", str(path),
            "-map", "0:v:0", "-an", "-dn", "-sn", "-vf", filters, "-frames:v", str(len(selected)),
            "-fps_mode", "cfr", "-enc_time_base", f"1:{FPS}", "-r", str(FPS), "-c:v", "libx264",
            "-threads:v", "1", "-preset", "slow", "-crf", "20", "-color_range", "tv",
            "-colorspace", "bt709", "-color_primaries", "bt709", "-color_trc", "bt709",
            "-bf", "0", "-g", str(FPS), "-stats_enc_pre", str(stats),
            "-stats_enc_pre_fmt", "{ptsi} {tbi}", "-map_metadata", "-1", "-map_chapters", "-1",
            "-movflags", "+faststart", "-fflags", "+bitexact", "-flags:v", "+bitexact",
            "-n", str(dest),
        ])
        check(clock.origins(stats) == selected, "Source frames dropped, duplicated or displaced")
    probe(dest, len(selected))


def still(movie, dst, frame):
    clock.output(clock.ffmpeg(movie) + [
        "-i", str(movie), "-vf", f"select=eq(n\\,{frame}),scale=352:198:flags=lanczos"
        ":in_color_matrix=bt709:out_color_matrix=bt601:out_range=full,format=yuvj420p",
        "-frames:v", "1", "-threads:v", "1", "-q:v", "2", "-map_metadata", "-1",
        "-flags:v", "+bitexact", "-update", "1", "-n", str(dst),
    ])


def make(cache, dest, meta, row, center, target, detail):
    anchors = [z[2] for z in row["slots"][center - 1:center + 2]]
    check(len(anchors) == 3 and len({a[0] for a in anchors}) == 1, "Cuts must stay in one file")
    source = anchors[0][0]
    name = clock.videos(meta)[source]
    path = cache / name
    clock.verify(path, meta["members"][name])
    ticks, keys = clock.packet_clock(path)
    lo = int(ticks.searchsorted(anchors[0][1])) - FPS
    hi = int(ticks.searchsorted(anchors[-1][1])) + FPS + 1
    check(0 <= lo < hi <= len(ticks), "Clip outside source")
    window = ticks[lo:hi].tolist()
    drift = max(abs(pts - window[0] - k * clock.TICK // FPS) for k, pts in enumerate(window))
    check(drift < clock.TICK // FPS, "Re-timing exceeds one frame")
    samples = []
    for i, (_, pts, offset) in enumerate(anchors, center - 1):
        check(pts in keys, "Anchor must be a source keyframe")
        samples.append(dict(frame=window.index(pts), slot=i, pts=pts,
                            second=row["start"] + 5 * i + 2 + offset))
    stem = "media/indoor/" + row["id"].lower()
    movie, image = stem + ".mp4", stem + ".jpg"
    transcode(path, dest / movie, window)
    still(dest / movie, dest / image, samples[1]["frame"])
    clock.verify(path, meta["members"][name])
    video, poster = (dest / movie).read_bytes(), (dest / image).read_bytes()
    return dict(id=row["id"], path=movie, poster=image, bytes=len(video),
                sha256=sha256(video).hexdigest(), posterSHA256=sha256(poster).hexdigest(),
                frames=len(window), fps=FPS, source=source, rangePTS=[window[0], window[-1]],
                maxDriftTicks=drift, samples=samples, focus=1, target=target, detail=detail)


def build(cache, dest):
    clock.environment()
    check(not dest.exists() and not dest.is_symlink(), "Choose a fresh output folder")
    _, _, meta, grid = collect.pinned()
    (dest / "media/indoor").mkdir(parents=True)
    (dest / "outputs").mkdir()
    rows = {v["id"]: v for v in grid["series"]}
    clips = []
    for key, center, target, detail in CUTS:
        item = make(cache, dest, meta, rows[key], center, target, detail)
        print(key, item["frames"], item["maxDriftTicks"], item["bytes"], item["sha256"], flush=True)
        clips.append(item)
    data = dict(schema=1, plan=collect.PIN, crop=CROP, sourceHz=clock.TICK, clips=clips)
    (dest / META).write_bytes(clock.encode(data))


def main():
    p = ArgumentParser(description=__doc__)
    p.add_argument("--cache", required=True, type=Path, help="Verified input folder")
    p.add_argument("--write", type=Path, help="New private directory. Omit to check published bytes.")
    args = p.parse_args()
    if args.write:
        build(args.cache.absolute(), args.write.absolute())
    else:
        with TemporaryDirectory() as tmp:
            dest = Path(tmp) / "compare"
            build(args.cache.absolute(), dest)
            check((ROOT / META).read_bytes() == (dest / META).read_bytes(), "Different clip manifest")
            for file in (dest / "media/indoor").iterdir():
                check((ROOT / "media/indoor" / file.name).read_bytes() == file.read_bytes(),
                      "Different clip bytes")


if __name__ == "__main__":
    main()
