"""Recreate a ten-second, silent crop of the previously reviewed S09 source.

Ordinary checks use the pinned release files only. --probe decodes the H.264
stream locally. --member compares the result with the original camera member
using the publication build of FFmpeg. No output paths are accepted.
"""
import argparse
from hashlib import sha256
import json
from pathlib import Path
import subprocess
import tempfile

if __package__:
    from . import site_clock as camera
else:
    import site_clock as camera

ROOT, check = camera.ROOT, camera.check
START, STOP, STILL = 374, 624, 212
CROP = [550, 110, 960, 540]
MOVIE, POSTER = ("media/field/slab." + suffix for suffix in ("mp4", "jpg"))
FILES = {
    MOVIE: (2949344, "9cb9c84bec2fc956b4334e05b6ceb0603dedbfcf36b0a1b37dc7383c5977805c"),
    POSTER: (193997, "dffea5c7e0120070e25a550827c676522b7e37256088aa29fe593effd1ecf3c9"),
}
RECEIPT = "outputs/site-excerpt.json"


def fingerprint(path, size, digest):
    check(path.is_file() and not path.is_symlink() and path.stat().st_size == size
          and camera.digest(path) == digest, "Unexpected source or derived file")


def recipe():
    spec = camera.spec()
    source = spec["source"]
    origin, = (v for v in spec["samples"] if v["key"] == "S09")
    raw = camera.OUTPUT.read_bytes()
    check(sha256(raw).hexdigest() == camera.OUTPUT_PIN, "Changed local camera report")
    clock, = (v for v in json.loads(raw)["samples"] if v["key"] == "S09")
    check(clock["missingRuns"] == [], "The excerpt must come from an intact section")
    pts = clock["packetMS"]
    sequence = [t - pts[START] for t in pts[START:STOP]]
    check(camera.ordered(sequence) and len(sequence) == 250 and pts[STOP]-pts[START] == 10027,
          "Changed excerpt clock")
    return dict(schema=1, sample="S09", doi=source["doi"], originSHA256=origin["sha256"],
                credit=source["credit"], license=source["license"], terms=source["terms"],
                url=source["page"], firstFrame=START, stopExclusive=STOP, originOffsetMS=pts[START],
                cropXYWH=CROP, ptsMS=sequence, durationMS=pts[STOP]-pts[START], stillIndex=STILL,
                stillMS=sequence[STILL], role="Previously reviewed example. No event labels.",
                changes="Silent 1:1 pixel crop, H.264 re-encode, reset time origin, still from excerpt.",
                assets={path: dict(bytes=size, sha256=digest)
                        for path, (size, digest) in FILES.items()})


def probe(path, doc):
    stream, pts, frames, errors = camera.probe(path, 1)
    check(not errors and stream["codec_name"] == "h264" and
          [stream["width"], stream["height"]] == CROP[2:] and
          int(stream["duration_ts"]) == doc["durationMS"] and pts == frames == doc["ptsMS"],
          "Decoded presentation times changed")
    cmd = ["ffprobe", "-v", "error", "-protocol_whitelist", "file", "-format_whitelist", "mov",
           "-show_entries", "format_tags:stream=codec_type:stream_tags", "-of", "json", str(path)]
    inventory = json.loads(subprocess.check_output(cmd, timeout=30))
    video, = inventory["streams"]
    check(video["codec_type"] == "video" and set(video["tags"]) <=
          {"language", "handler_name", "encoder", "vendor_id"} and
          set(inventory["format"]["tags"]) <=
          {"major_brand", "minor_version", "compatible_brands", "encoder"}, "Check media metadata")


def recreate(member, doc):
    source, = (v for v in camera.spec()["samples"] if v["key"] == "S09")
    fingerprint(member, source["bytes"], doc["originSHA256"])

    def run(src, dest, options):
        subprocess.run(["ffmpeg", "-v", "error", "-nostdin", "-protocol_whitelist", "file",
                        "-format_whitelist", "mov", "-threads", "1", "-i", str(src.resolve()),
                        "-map", "0:v:0", "-dn", "-sn", "-an", "-map_metadata", "-1",
                        *options, "-n", str(dest)], check=True, timeout=180)

    with tempfile.TemporaryDirectory() as tmp:
        clip, still = (Path(tmp)/Path(k).name for k in (MOVIE, POSTER))
        x, y, w, h = CROP
        vf = f"trim=start_frame={START}:end_frame={STOP},setpts=PTS-STARTPTS,crop={w}:{h}:{x}:{y}"
        run(member, clip, ["-map_chapters", "-1", "-filter_threads", "1", "-vf", vf,
                           "-fps_mode", "passthrough", "-enc_time_base:v", "1:1000",
                           "-video_track_timescale", "1000", "-c:v", "libx264", "-threads:v", "1",
                           "-preset", "medium", "-crf", "17", "-bf", "0", "-pix_fmt", "yuv420p",
                           "-movflags", "+faststart"])
        fingerprint(clip, *FILES[MOVIE])
        run(clip, still, ["-vf", rf"select=eq(n\,{STILL})", "-frames:v", "1", "-q:v", "2",
                          "-threads:v", "1"])
        fingerprint(still, *FILES[POSTER])


def audit(decode=False, member=None):
    doc = recipe()
    check((ROOT/RECEIPT).read_bytes() == camera.encode(doc), "Review the camera excerpt receipt")
    for name, expected in FILES.items():
        path = ROOT/name
        check(path.parent.resolve() == path.parent, "Unexpected asset path")
        fingerprint(path, *expected)
    if decode or member:
        probe(ROOT/MOVIE, doc)
    if member:
        recreate(member, doc)
    return doc


if __name__ == "__main__":
    parser = argparse.ArgumentParser(description=__doc__)
    parser.add_argument("--probe", action="store_true")
    parser.add_argument("--member", type=Path, help="Verified S09 camera source")
    args = parser.parse_args()
    record = audit(args.probe, args.member)
    print(record["sample"], len(record["ptsMS"]), "frames,", record["durationMS"], "ms")
