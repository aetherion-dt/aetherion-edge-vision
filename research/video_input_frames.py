"""Prepare the twelve source comparisons in memory for video-inputs.cjs.

This internal helper writes decoded images only into the parent process's pipe.
It never downloads video, creates image files or writes a new media cache.
"""

import argparse
from base64 import b64encode
from hashlib import sha256
from io import BytesIO
import json
from pathlib import Path
import re
import subprocess
import sys

import numpy as np
from PIL import Image

ROOT = Path(__file__).resolve().parents[1]
PLAN = json.loads((ROOT / "research/video-input-plan.json").read_bytes())
LEDGER = json.loads((ROOT / "media/provenance.json").read_bytes())
VIEW = (960, 540)
SIZE = 960 * 540 * 3 // 2


def check(value, reason):
    if not value:
        raise ValueError(reason)


def digest(data):
    return sha256(data).hexdigest()


def source_file(folder, clip):
    excerpt = LEDGER["clips"][clip]
    source = excerpt["origin"][0]
    origin = LEDGER["origins"][source]
    path = folder / (source + ".src")
    limit = origin["verifiedBytes"]
    check(path.stat().st_size in (limit, origin["sourceBytes"]), "Unexpected original size")
    h = sha256()
    with path.open("rb") as stream:
        while limit:
            buf = stream.read(min(1024**2, limit))
            check(buf, "Shortened original")
            h.update(buf)
            limit -= len(buf)
    check(h.hexdigest() == origin["verifiedSHA256"], "Original differs from the ledger")
    return path, source, origin


def run(args, pipe=None):
    cmd = ["ffmpeg", "-v", "error", "-nostdin", "-threads", "2", "-filter_threads", "1", *args]
    result = subprocess.run(cmd, input=pipe, capture_output=True)
    if result.returncode:
        raise RuntimeError("FFmpeg failed: " + result.stderr.decode(errors="replace")[-350:])
    return result.stdout


def clip_info(path):
    flags = "codec_name,width,height,start_time,pix_fmt,color_space,color_range,avg_frame_rate"
    args = ["ffprobe", "-v", "error", "-select_streams", "v:0", "-show_entries",
            "stream=" + flags, "-of", "json", str(path)]
    return json.loads(subprocess.check_output(args))["streams"][0]


def open_raw(w, h):
    return ["-f", "rawvideo", "-pix_fmt", "yuv420p", "-s", f"{w}x{h}",
            "-r", str(PLAN["fps"]), "-i", "pipe:0"]


def raw_frames(args, n):
    data = run([*args, "-frames:v", str(n), "-fps_mode", "passthrough",
                "-pix_fmt", "yuv420p", "-f", "rawvideo", "pipe:1"])
    check(len(data) == n * SIZE, "Unexpected fitted frame count")
    return data


def replica(fit, crf):
    encoded = run([*open_raw(*VIEW), "-an", "-map_metadata", "-1", "-c:v", "libx264",
                   "-crf", str(crf), "-threads:v", "17", "-pix_fmt", "yuv420p",
                   "-f", "h264", "pipe:1"], fit)
    decoded = run(["-f", "h264", "-i", "pipe:0", "-fps_mode", "passthrough",
                   "-pix_fmt", "yuv420p", "-f", "rawvideo", "pipe:1"], encoded)
    check(len(decoded) == len(fit), "The recreated clip changed length")
    return decoded


def png_frames(raw, w, h, matrix):
    rgb = run([*open_raw(w, h), "-vf",
               f"scale=iw:ih:in_range=tv:out_range=full:in_color_matrix={matrix},format=rgb24",
               "-f", "rawvideo", "pipe:1"], raw)
    stride = w*h*3
    check(len(rgb) == len(PLAN["ticks"]) * stride, "Unexpected RGB plane size")
    images = []
    for offset in range(0, len(rgb), stride):
        out = BytesIO()
        im = Image.frombytes("RGB", (w, h), rgb[offset:offset+stride])
        im.save(out, "PNG", compress_level=1)
        images.append(b64encode(out.getvalue()).decode("ascii"))
    return images


def alignment(fit, shipped, replica_data):
    def y_plane(buf):
        return np.frombuffer(buf, np.uint8).reshape(-1, SIZE)[:, :VIEW[0]*VIEW[1]]

    original, observed = y_plane(fit), y_plane(shipped)
    rows = []
    for tick in PLAN["ticks"]:
        local = observed[tick-2:tick+3].astype(np.int16)
        mae = np.abs(local - original[tick].astype(np.int16)).mean(axis=1)
        values = [round(float(x), 6) for x in mae]
        check(len(values) == 5, "Incomplete neighborhood")
        span = slice(tick*SIZE, (tick+1)*SIZE)
        rows.append(dict(tick=tick, yMAE=values, uniqueMinimum=values[2] < min(values[:2]+values[3:]),
                         sameFrameYUV=shipped[span] == replica_data[span]))
    return rows


def prepare(folder, item):
    clip = item["clip"]
    path, source, origin = source_file(folder, clip)
    card = LEDGER["clips"][clip]
    movie = ROOT / "media" / (clip + ".mp4")
    data = movie.read_bytes()
    check(digest(data) == card["sha256"], "Public clip differs from its measurement")
    crf = re.search(rb"\bcrf=(\d+(?:\.\d+)?)", data)
    check(crf and float(crf.group(1)) == item["crf"], "Unexpected H.264 quality setting")
    start, frames = card["start"], card["frames"]
    src, output = clip_info(path), clip_info(movie)
    w, h = origin["size"]
    check((src["width"], src["height"]) == (w, h), "Unexpected source dimensions")
    check(src["pix_fmt"] == output["pix_fmt"] == "yuv420p", "Unexpected pixel format")
    check((output["width"], output["height"]) == VIEW and output["avg_frame_rate"] == "20/1",
          "Unexpected public video layout")
    check(src.get("color_space", item["matrix"]) == item["matrix"], "Unexpected source matrix")
    check(src.get("color_range", "tv") == "tv", "Unexpected source range")
    args = ["-ss", str(start), "-i", str(path), "-map", "0:v:0", "-an", "-sn"]
    fitted = ("fps=20,scale=960:540:force_original_aspect_ratio=decrease:flags=bicubic,"
              "pad=960:540:(ow-iw)/2:(oh-ih)/2,setsar=1,format=yuv420p")
    fit = raw_frames([*args, "-vf", fitted], frames)
    observed = raw_frames(["-i", str(movie), "-map", "0:v:0"], frames)
    encoded = replica(fit, item["crf"])
    select = "+".join(f"eq(n\\,{tick})" for tick in PLAN["ticks"])
    direct = run([*args, "-vf", "fps=20,select=" + select,
                  "-frames:v", str(len(PLAN["ticks"])), "-fps_mode", "passthrough",
                  "-pix_fmt", "yuv420p", "-f", "rawvideo", "pipe:1"])
    check(len(direct) == w*h*3//2*len(PLAN["ticks"]), "Missing direct frame")
    sizes = dict(fit=fit, replica=encoded, shipped=observed)
    audit = dict(clip=clip, key=source, sourceSHA256=origin["verifiedSHA256"],
                 sourceBytes=origin["verifiedBytes"], partial=origin["verifiedBytes"]<origin["sourceBytes"],
                 shippedSHA256=card["sha256"], source=src, shipped=output,
                 frames=frames, start=start, task=item["task"], matrix=item["matrix"],
                 crf=item["crf"], directTicksYUV=digest(direct),
                 decodedYUV={k: digest(buf) for k, buf in sizes.items()},
                 exactReplica=encoded == observed, alignment=alignment(fit, observed, encoded))
    images = {"direct": png_frames(direct, w, h, item["matrix"])}
    for key, buf in sizes.items():
        samples = b"".join(buf[n*SIZE:(n+1)*SIZE] for n in PLAN["ticks"])
        images[key] = png_frames(samples, *VIEW, item["matrix"])
    return dict(audit=audit, images=images)


if __name__ == "__main__":
    parser = argparse.ArgumentParser(description=__doc__)
    parser.add_argument("folder", type=Path)
    parser.add_argument("clip", choices=[x["clip"] for x in PLAN["inputs"]])
    parser.add_argument("--pipe", action="store_true", help="Internal. Emit lossless images to Node.")
    args = parser.parse_args()
    check(not args.pipe or not sys.stdout.isatty(), "Use the parent driver for image data")
    item = next(x for x in PLAN["inputs"] if x["clip"] == args.clip)
    result = prepare(args.folder, item)
    print(json.dumps(result if args.pipe else result["audit"], separators=(",", ":")))
