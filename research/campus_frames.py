"""Choose a shared time window and decode only the 30 requested stills for scoring.

FFprobe indexes video timestamps in presentation order. FFmpeg writes BGR24 only.
No audio stream, crop, resize, interpolation or model output is used here.
The local work folder is excluded from both the website and the demo archive.
"""

import argparse
from collections import Counter, defaultdict
from decimal import Decimal
from fractions import Fraction
import json
from pathlib import Path
import re
import subprocess
import sys

if __package__:
    from . import campus_source as source
else:
    import campus_source as source

local, scan, check, sha = source.local, source.scan, source.check, source.sha
WIDTH, HEIGHT = 1920, 1080
SIZE = WIDTH*HEIGHT*3
VIEWS = (17, 24)
STARTS = range(5, 321)
LENGTH = 15
LIMIT = 60
MAX_ERROR = Fraction(1, 20)


def tracks(blob):
    """Keep only the category filter, time, visibility and coordinates."""
    check(len(blob) == source.ANN_SIZE and sha(blob) == source.ANN_SHA, "Wrong annotation file")
    note = scan.PLAN["cameraNotes"]["2"]
    excluded = set(note["lower"]+note["padding"])
    files = {}
    for name, raw in scan.safe_members(blob).items():
        match = re.fullmatch(r"(?:[^/]+/)?bboxF2C([1-9][0-9]?)\.json", name)
        check(match, "Unexpected annotation file name")
        cam = int(match[1])
        if cam in excluded:
            continue
        check(cam not in files, "Duplicate view")
        data = json.loads(raw, parse_float=Decimal)
        labels = []
        for obj in data["visualObj"]:
            if obj["category"].strip().casefold() not in ("human", "person"):
                continue
            for record in obj["tbbox"]:
                t = record["time"]
                visible = record["fully_visible"]
                rect = [record["bbox"][s] for s in ("left", "top", "right", "bot")]
                check(all(type(x) in (int, Decimal) and Decimal(x).is_finite() for x in [t]+rect)
                      and type(visible) is int, "Unexpected numeric field")
                labels.append((t, visible, rect))
        files[cam] = labels
    check(sorted(files) == sorted(set(note["expected"])-excluded), "Missing annotations")
    return files


def choose_window(counts):
    """Number of common labels capped at four, then two or more, then earlier."""
    def rank(start):
        both = [min(counts[cam][t] for cam in VIEWS) for t in range(start, start+LENGTH)]
        return sum(min(q, 4) for q in both), sum(q >= 2 for q in both), -start
    start = max(STARTS, key=rank)
    return start, list(rank(start)[:2])


def select(files):
    counts = {key: sum(0 < box[3]-box[1] <= LIMIT for _, _, box in rows)
              for key, rows in files.items()}
    chosen = sorted(counts, key=lambda x: (-counts[x], x))[:2]
    check(tuple(chosen) == VIEWS, "The two selected cameras have changed")
    small = {k: Counter() for k in VIEWS}
    ref = {k: defaultdict(list) for k in VIEWS}
    for cam in VIEWS:
        for t, visible, b in files[cam]:
            if visible != 1 or int(t) != t or b[0] >= b[2] or b[1] >= b[3]:
                continue
            short = b[3]-b[1] <= LIMIT
            if short:
                small[cam][int(t)] += 1
            bounds = [float(min(max(0, x*2), high)) for x, high in
                      zip(b, (WIDTH, HEIGHT, WIDTH, HEIGHT))]
            ref[cam][int(t)].append((short, bounds))
    start, quality = choose_window(small)
    times = range(start, start+LENGTH)
    scoped = {k: {t: ref[k][t] for t in times} for k in VIEWS}
    check(all(0 <= x < r <= WIDTH and 0 <= y < b <= HEIGHT for k in VIEWS
              for t in times for _, (x, y, r, b) in scoped[k][t]), "Empty clipped box")
    selection = dict(cameras=chosen, start=start, stop=start+LENGTH, quality=quality,
                     considered=len(STARTS), counts=[counts[k] for k in VIEWS],
                     small=[[small[k][s] for s in times] for k in VIEWS],
                     all=[[len(scoped[k][s]) for s in times] for k in VIEWS])
    return selection, scoped


def selected_frames(ticks, scale, t0, end):
    """Choose by exact integer-rational distance to the first displayed frame."""
    check(isinstance(scale, Fraction) and scale > 0, "Bad time base")
    check(ticks and all(type(x) is int for x in ticks) and
          all(a < b for a, b in zip(ticks, ticks[1:])), "Presentation order required")
    check(0 <= t0 < end and (ticks[-1]-ticks[0])*scale >= end-1, "Interval missing")
    result = []
    for target in range(t0, end):
        wanted = ticks[0]+target/scale
        k = min(range(len(ticks)), key=lambda i: abs(ticks[i]-wanted))
        error = (ticks[k]-ticks[0])*scale-target
        check(abs(error) <= MAX_ERROR, "No source timestamp within 50 ms")
        result.append(dict(second=target, index=k, pts=ticks[k], errorUS=round(1_000_000*error)))
    check(len(set(r["index"] for r in result)) == end-t0, "A source frame was selected twice")
    return result


def probe(path, selection):
    cmd = ["ffprobe", "-v", "error", "-protocol_whitelist", "file,pipe", "-threads", "1",
           "-select_streams", "v:0", "-show_streams", "-show_frames", "-show_entries",
           "stream=codec_name,width,height,time_base,sample_aspect_ratio:"
           "stream_side_data=rotation:frame=pts,width,height", "-of", "json", str(path)]
    raw = subprocess.check_output(cmd, timeout=240)
    check(0 < len(raw) < 5000000, "Unexpected frame inventory")
    info = json.loads(raw)
    stream, = info["streams"]
    check((stream["width"], stream["height"]) == (WIDTH, HEIGHT) and
          stream.get("sample_aspect_ratio", "1:1") in ("1:1", "N/A") and
          not any(v.get("rotation", 0) for v in stream.get("side_data_list", [])),
          "Review geometry or frame rotation before decoding")
    check(all(x["width"] == WIDTH and x["height"] == HEIGHT for x in info["frames"]),
          "Dimensions changed within the source")
    ticks = [x["pts"] for x in info["frames"]]
    scale = Fraction(stream["time_base"])
    frames = selected_frames(ticks, scale, selection["start"], selection["stop"])
    return dict(codec=stream["codec_name"], timeBase=str(scale), firstPTS=ticks[0],
                frameCount=len(ticks), frames=frames)


def frame(folder, cam, second):
    source.filename(cam)
    check(type(second) is int and 5 <= second < 335, "Out-of-range frame")
    return folder / f"camera-{cam}-{second}.bgr"


def decode(folder, cam, meta):
    """Check the decoder's frame times against the independently indexed timestamps."""
    rows = meta["frames"]
    indexes = [r["index"] for r in rows]
    check(len(rows) == LENGTH and all(type(i) is int and i >= 0 for i in indexes),
          "Invalid frame selection")
    select = "+".join(f"eq(n\\,{i})" for i in indexes)
    cmd = ["ffmpeg", "-nostdin", "-v", "info", "-nostats", "-copyts", "-protocol_whitelist",
           "file,pipe", "-threads", "1", "-hwaccel", "none", "-noautorotate",
           "-i", str(folder/source.filename(cam)), "-map", "0:v:0", "-an", "-sn", "-dn",
           "-filter_threads", "1", "-vf", "select="+select+",format=bgr24,showinfo",
           "-fps_mode", "passthrough", "-frames:v", str(len(rows)), "-threads:v", "1",
           "-f", "rawvideo", "pipe:1"]
    result = subprocess.run(cmd, check=True, capture_output=True, timeout=240)
    payload = result.stdout
    check(len(payload) == len(rows)*SIZE, "Unexpected number of BGR24 bytes")
    times = re.findall(rb"\bn:\s*\d+\s+pts:\s*(-?\d+)\s+pts_time:", result.stderr)
    check([int(x) for x in times] == [r["pts"] for r in rows], "Frame timestamp mismatch")
    for i, row in enumerate(rows):
        pixels = payload[SIZE*i:SIZE*(i+1)]
        row["bgrSHA256"] = sha(pixels)
        local.save(frame(folder, cam, row["second"]), pixels)


def inventory(name, pins):
    hashes = source.load(name, pins)
    folder = local.workspace(name)
    selection, _ = select(tracks(source.annotations(folder)))
    details = {}
    for cam in VIEWS:
        path = folder/source.filename(cam)
        print("Indexing video", cam, flush=True)
        meta = probe(path, selection)
        decode(folder, cam, meta)
        details[str(cam)] = dict(
            name=source.filename(cam), sha256=hashes[str(cam)], bytes=source.FILES[cam][2],
            crc32=source.FILES[cam][3], **meta)
    report = dict(schema=1, planSHA256=source.PLAN_SHA, annotationsSHA256=source.ANN_SHA,
                  directorySHA256=source.INDEX_SHA, width=WIDTH, height=HEIGHT, format="bgr24",
                  selection=selection, videos=details)
    if pins is not None:
        check(report == pins, "Timestamps, decoding or labels differ from the published input")
    local.save(folder/"inputs.json", (json.dumps(report, indent=2)+"\n").encode())
    return report


def verified(name):
    pins = source.pinned()
    folder = local.workspace(name)
    check(local.raw_file(folder/"inputs.json", 100000) == source.PINS.read_bytes(),
          "Run the verified decoder first")
    result, refs = select(tracks(source.annotations(folder)))
    check(result == pins["selection"], "Candidate window changed")
    for cam in VIEWS:
        for row in pins["videos"][str(cam)]["frames"]:
            picture = frame(folder, cam, row["second"])
            source.path_check(picture, SIZE)
            check(sha(picture.read_bytes()) == row["bgrSHA256"], "Frame changed")
    return pins, refs


if __name__ == "__main__":
    cli = argparse.ArgumentParser(description=__doc__)
    cli.add_argument("--decode", required=True, metavar="NAME")
    try:
        args = cli.parse_args()
        report = inventory(args.decode, source.pinned())
        print("Verified 30 BGR24 frames in work/" + args.decode)
    except (KeyError, OSError, ValueError, subprocess.SubprocessError) as exc:
        sys.exit(str(exc))
