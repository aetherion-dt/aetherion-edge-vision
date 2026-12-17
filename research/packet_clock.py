"""Read presentation timestamps from one local video stream, never from its audio.

Packet timestamps identify positions in the encoded stream, not image novelty,
capture rate, safe operation or the time a browser renders an image.
"""
from fractions import Fraction
import json
from statistics import median
import subprocess

FORMATS = "mov,avi,matroska,webm,mpegts,mpeg"


def check(ok, message):
    if not ok:
        raise ValueError(message)


def probe(path):
    check(path.is_file() and path.resolve() == path, "Use a regular local file")
    cmd = ["ffprobe", "-v", "error", "-protocol_whitelist", "file",
           "-format_whitelist", FORMATS, "-select_streams", "v:0",
           "-show_entries", "stream=codec_name,time_base,start_pts,width,height,"
           "r_frame_rate,avg_frame_rate,duration:packet=pts,flags:format=format_name,duration",
           "-of", "json", str(path)]
    p = subprocess.run(cmd, capture_output=True, check=True, timeout=90)
    check(not p.stderr.strip(), "Cannot use a damaged video stream")
    return json.loads(p.stdout)


def inspect(meta):
    stream, = meta["streams"]
    base = Fraction(stream["time_base"])
    packets = meta.get("packets", [])
    check(0 < base < 1 and len(packets) >= 2, "Need a known video time base and two packets")
    check(all(type(p.get("pts")) is int and p.get("flags") in ("K__", "___") for p in packets),
          "Unknown, corrupt or discarded video packet")
    pts = [p["pts"] for p in packets]
    check(pts[0] >= 0 and stream.get("start_pts") == pts[0], "Unknown stream origin")
    # Reject decode-order reordering for this narrow fallback. Never sort a
    # discontinuity away or interpolate a missing presentation timestamp.
    gaps = [b-a for a, b in zip(pts, pts[1:])]
    check(min(gaps) > 0 and max(gaps) <= 2*median(gaps) and max(gaps)*base <= Fraction(1, 4),
          "Check missing, repeated, reordered or widely separated video timestamps")
    return stream, base, pts[0], gaps


def webm_limit(meta):
    stream, base, first, intervals = inspect(meta)
    check(meta["format"].get("format_name") == "matroska,webm" and
          stream.get("codec_name") in ("vp8", "vp9", "av1"),
          "Missing video stream duration")
    check(stream.get("duration") in (None, "", "N/A"), "Use the stated video duration")
    # Durations are relative to the first packet. Never add a guessed duration
    # for the final picture or credit audio after the last video timestamp.
    bound = sum(intervals)*base
    end = meta["format"].get("duration")
    if end not in (None, "", "N/A"):
        bound = min(bound, Fraction(end)-first*base)
    check(bound >= Fraction(1, 1000), "No verifiable video span")
    return int(bound*1000)
