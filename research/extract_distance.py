"""Recreate four muted excerpts from user-provided, checksum-verified sources.

Use a fresh destination outside the checkout. FFmpeg and libx264 builds can
affect output bytes. This script never downloads, uploads or replaces a file.
"""

import argparse
from hashlib import sha256
import json
from pathlib import Path
import subprocess

ROOT = Path(__file__).resolve().parents[1]
CUTS = {
    # origin, start time in seconds, poster frame (zero based)
    "docks": ("wc-79797460", 4, 101),
    "railcrew": ("wc-37834420", 57, 100),
    "passage": ("wc-28148082", 2, 89),
    "aerial": ("zenodo-10663664-sc3", 1, 88),
}


def digest(path):
    h = sha256()
    with path.open("rb") as f:
        for block in iter(lambda: f.read(1 << 20), b""):
            h.update(block)
    return h.hexdigest()


def transcode(key, start, frame, source, out):
    movie = out / (key + ".mp4")
    poster = out / (key + ".jpg")
    # All four inputs have 16:9 display aspect. The tunnel file has
    # non-square pixels, 1440×1080 encoded and sample aspect ratio 4:3.
    cmd = ["ffmpeg", "-v", "error", "-nostdin", "-n", "-threads", "1", "-filter_threads", "1"]
    subprocess.run(cmd + [
        "-ss", str(start), "-i", str(source), "-map", "0:v:0", "-an", "-sn", "-dn",
        "-map_metadata", "-1", "-map_chapters", "-1", "-frames:v", "160",
        "-vf", "fps=20,scale=960:540:flags=lanczos,setsar=1,format=yuv420p",
        "-c:v", "libx264", "-threads", "1", "-preset", "fast", "-crf", "20",
        "-g", "40", "-movflags", "+faststart", str(movie),
    ], check=True)
    result = json.loads(subprocess.check_output([
        "ffprobe", "-v", "error", "-show_streams", "-of", "json", str(movie),
    ]))
    stream, = result["streams"]
    if (stream["codec_name"], stream["width"], stream["height"], stream["nb_frames"],
        stream["avg_frame_rate"], stream["sample_aspect_ratio"], float(stream["duration"])) != (
            "h264", 960, 540, "160", "20/1", "1:1", 8.0):
        raise ValueError(f"Unexpected stream for {key}")
    subprocess.run(cmd + [
        "-i", str(movie), "-vf", f"select=eq(n\\,{frame})", "-map_metadata", "-1",
        "-q:v", "2", "-frames:v", "1", "-threads", "1", str(poster),
    ], check=True)
    return digest(movie), digest(poster)


def main():
    p = argparse.ArgumentParser(description=__doc__)
    p.add_argument("sources", type=Path, help="Folder containing <origin>.src")
    p.add_argument("out", type=Path, help="New folder, outside the checkout")
    args = p.parse_args()
    if args.out.resolve().is_relative_to(ROOT):
        p.error("Specify a fresh destination outside this project.")
    ledger = json.loads((ROOT / "media/provenance.json").read_bytes())
    for key, (ref, start, frame) in CUTS.items():
        src = ledger["origins"][ref]
        clip = ledger["clips"][key]
        if (clip["origin"], clip["start"], clip["posterFrame"]) != ([ref], start, frame):
            raise ValueError(f"Check excerpt boundaries for {key}")
        if digest(args.sources / (ref + ".src")) != src["verifiedSHA256"]:
            raise ValueError(f"Source checksum differs for {ref}")
    args.out.mkdir()
    for key, (ref, start, frame) in CUTS.items():
        m, j = transcode(key, start, frame, args.sources / (ref + ".src"), args.out)
        c = ledger["clips"][key]
        ok = (m, j) == (c["sha256"], c["previewSHA256"])
        print(key, m, j, "identical" if ok else "different bytes, check encoder versions")


if __name__ == "__main__":
    main()
