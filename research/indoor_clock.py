"""Audit the versioned MmodalFire download and build a wall-clock sampling grid.

Only metadata and readouts from the clock strip are used to build this grid.
No detection model, physical signal values or frame labels are used.
"""
from __future__ import annotations

from argparse import ArgumentParser
from bisect import bisect_left
from concurrent.futures import ThreadPoolExecutor
from hashlib import file_digest, sha256
import json
import os
from pathlib import Path
import re
import subprocess
from tempfile import TemporaryDirectory
from xml.etree import ElementTree
from zipfile import ZipFile

HERE = Path(__file__).resolve().parent
SOURCES = HERE / "indoor-sources.json"
DIGEST = "65f741d5d577f7a41593672a78e5e1c15ea98d31f9dbfafb79e334b4c5068022"
GRID = HERE / "indoor-grid.json"
MEDIA = ["-protocol_whitelist", "file", "-format_whitelist", "mov,mp4,m4a,3gp,3g2,mj2"]
CROP = "crop=480:42:288:0,format=gray"
TICK = 90000
STEP = 5
BASE = "2022-08-01T00:00:00"


def check(condition, label):
    if not condition:
        raise ValueError(label)


def encode(obj):
    return (json.dumps(obj, sort_keys=True, ensure_ascii=False, separators=(",", ":"),
                       allow_nan=False) + "\n").encode()


def sources():
    raw = SOURCES.read_bytes()
    check(sha256(raw).hexdigest() == DIGEST, "Unexpected indoor source manifest")
    return json.loads(raw)


def videos(manifest):
    return sorted(k for k in manifest["members"] if k.endswith(".mp4"))


def verify(path, spec):
    check(path.resolve() == path and path.is_file() and path.stat().st_size == spec["bytes"],
          "Unexpected input size or location")
    with path.open("rb") as stream:
        check(file_digest(stream, "sha256").hexdigest() == spec["sha256"], "Unexpected input hash")


def prepare(archive, dest, manifest):
    """Only read approved members from the byte-verified archive via stdout."""
    verify(archive, manifest["archive"])
    check(not dest.exists() and dest.parent.resolve() == dest.parent, "Use an unused local folder")
    dest.mkdir(mode=0o700)
    for name, spec in manifest["members"].items():
        check(Path(name).name == name and re.fullmatch(r"[a-zA-Z0-9 _().-]+", name), "Member name")
        subdir = "Video/" if name.endswith(".mp4") else "Physical sensing/" if name.endswith(".csv") else ""
        member = "原始数据/" + subdir + name
        with (dest / name).open("xb") as stream:
            subprocess.run(["bsdtar", "-xOf", str(archive), member], check=True, timeout=240,
                           stdout=stream, stdin=subprocess.DEVNULL)
        verify(dest / name, spec)
    verify(archive, manifest["archive"])


def environment():
    for tool in ("ffmpeg", "ffprobe"):
        line = subprocess.check_output([tool, "-version"], timeout=10).splitlines()[0]
        check(line.split()[2] == b"8.1.1", "Use FFmpeg 8.1.1 for this reproduction")


def ensure(root, manifest):
    check(root.resolve() == root and root.is_dir(), "Expected a local data folder")
    for name, spec in manifest["members"].items():
        verify(root / name, spec)


def workbook(root, manifest):
    name, = (n for n in manifest["members"] if n.endswith(".xlsx"))
    ns = "{http://schemas.openxmlformats.org/spreadsheetml/2006/main}"
    with ZipFile(root / name) as z:
        check(sum(e.file_size for e in z.infolist()) < 100_000, "Unexpected workbook size")
        strings = ["".join(t.text or "" for t in v.iter(ns + "t")) for v in
                   ElementTree.fromstring(z.read("xl/sharedStrings.xml")).iter(ns + "si")]
        sheet = ElementTree.fromstring(z.read("xl/worksheets/sheet1.xml"))
    rows = {}
    for item in sheet.iter(ns + "row"):
        idx = int(item.get("r"))
        if idx == 1:
            continue
        cell = item.find(f"{ns}c[@r='F{idx}']")
        check(cell is not None and cell.get("t") == "s", "Missing time interval")
        stamp = strings[int(cell.findtext(ns + "v"))].strip()
        found = re.fullmatch(r"8\.(\d+) (\d+)[：:](\d+)-(\d+)[：:](\d+)", stamp)
        check(found, "Unknown workbook time format")
        day, a, b, c, d = map(int, found.groups())
        rows[idx] = day, a * 3600 + b * 60, c * 3600 + d * 60
    check(list(range(2, 40)) == sorted(n for s in manifest["records"] for n in s["tableRows"]),
          "Repeated or unused workbook interval")
    for s in manifest["records"]:
        spans = [rows[i] for i in s["tableRows"]]
        check(all(day == s["day"] for day, _, _ in spans)
              and all(x[2] == y[1] for x, y in zip(spans, spans[1:]))
              and [spans[0][1], spans[-1][2]] == s["interval"], "Workbook mismatch")


def dates(root, spec):
    import numpy as np
    raw = (root / spec["clock"]).read_bytes().splitlines()
    signal = (root / spec["signals"]).read_bytes().splitlines()
    check(len(raw) == len(signal) == spec["rows"] + 1 and raw[0].count(b",") == 1
          and signal[0].count(b",") == 5, "Unpaired physical records")
    # The archive's test files and post-experiment run do not enter the manifest records.
    second = [line.split(b",")[1] for line in raw[1:]]
    local_day = np.datetime64(BASE, "us") + np.timedelta64(spec["day"] - 1, "D")
    t = (np.array(second, dtype="datetime64[us]") - local_day).astype(np.int64)
    check(t[0] >= 0 and t[-1] < 86400_000000 and np.all(np.diff(t) > 0), "Sensor time order")
    return t


def windows(t, period):
    """Complete half-open wall-clock blocks. Missing samples do not compress time."""
    import numpy as np
    unit = 1_000_000
    start = max((int(t[0]) + unit - 1) // unit, period[0])
    stop = min(int(t[-1]) // unit, period[1])
    first = (start + STEP - 1) // STEP * STEP
    last = stop // STEP * STEP
    check(last > first, "Empty session")
    cuts = np.searchsorted(t, np.arange(first, last + 1, dtype=np.int64) * unit)
    counts = np.diff(cuts).reshape(-1, STEP)
    # Reject a block if even one of its five seconds has fewer than 40 records.
    obs = [(int(row.sum()), bool(row.min() >= 40)) for row in counts]
    return first, obs


def ffmpeg(path):
    return ["ffmpeg", "-hide_banner", "-nostdin", "-v", "error", "-xerror", *MEDIA,
            "-threads", "2", "-noautorotate"]


def output(args, timeout=240):
    p = subprocess.run(args, check=True, timeout=timeout, capture_output=True, stdin=subprocess.DEVNULL)
    check(not p.stderr.strip(), "Media tool reported an error")
    return p.stdout


def packet_clock(path):
    import numpy as np
    meta = json.loads(output(["ffprobe", "-v", "error", *MEDIA, "-select_streams", "v:0",
                              "-show_entries", "stream=width,height,codec_name,has_b_frames,time_base,nb_frames",
                              "-of", "json", str(path)]))["streams"]
    stream, = meta
    count = int(stream.pop("nb_frames"))
    check(stream == dict(width=1920, height=1080, codec_name="hevc", has_b_frames=0,
                         time_base="1/90000"), "Unexpected video profile")
    raw = output(["ffprobe", "-v", "error", *MEDIA, "-select_streams", "v:0",
                  "-show_entries", "packet=pts,flags", "-of", "csv=p=0", str(path)])
    pairs = [x.split(b",") for x in raw.splitlines()]
    check(len(pairs) == count and {k for _, k in pairs} == {b"K__", b"___"}, "Packet count or flags")
    grid = np.array([int(n) for n, _ in pairs], dtype=np.int64)
    check(grid[0] == 0 and np.all(np.diff(grid) > 0), "Invalid PTS grid")
    return grid, [int(n) for n, flag in pairs if flag == b"K__"]


def origins(log):
    result = []
    for line in log.read_text().splitlines():
        t, scale = line.split()
        check(scale == "1/90000", "Input frame clock changed")
        result.append(int(t))
    check(result and all(x < y for x, y in zip(result, result[1:])), "Non-increasing source PTS")
    return result


def key_command(path, spec, stats, vf=CROP):
    args = ffmpeg(path) + ["-skip_frame", "nokey", "-i", str(path)]
    if "limit" in spec:
        args += ["-t", str(spec["limit"])]
    return args + ["-map", "0:v:0", "-an", "-dn", "-sn", "-vf", vf, "-fps_mode", "passthrough",
                   "-threads", "1", "-stats_enc_pre", str(stats), "-stats_enc_pre_fmt", "{ptsi} {tbi}",
                   "-f", "rawvideo", "pipe:1"]


def digits(buf):
    import numpy as np
    parts = np.frombuffer(buf, dtype=np.uint8).reshape(-1, 42, 480)[:, 6:36]
    # Fixed areas for DD HH MM SS. Each character uses a 10 by 8 grid of 3-pixel squares.
    fields = np.concatenate([parts[:, :, :48], parts[:, :, 288:]], axis=2)
    cells = fields.reshape(-1, 30, 10, 24).transpose(0, 2, 1, 3)[:, [0, 1, 2, 3, 5, 6, 8, 9]]
    return cells.reshape(-1, 8, 10, 3, 8, 3).sum(axis=(3, 5), dtype=np.uint16)


def read_clock(templates, cells):
    import numpy as np
    # Foreground can flip separately on individual digits. Accept exact masks only.
    def distance(fg):
        packed = np.packbits(fg.reshape(-1, 10, 8), axis=2)
        return np.bitwise_count(packed[:, None] ^ templates).sum(axis=(2, 3))
    costs = np.minimum(distance(cells > 188 * 9), distance(cells < 53 * 9))
    values = costs.argmin(1).reshape(-1, 8)
    valid = ((costs == 0).sum(1).reshape(-1, 8) == 1).all(1)
    return values, valid


def calibrate(root, manifest):
    import numpy as np
    def examples(name):
        entry = manifest["members"][name]
        for j, (seek, clock) in enumerate(entry["checks"]):
            buf = output(ffmpeg(root / name) + ["-ss", str(seek), "-i", str(root / name),
                         "-map", "0:v:0", "-frames:v", "1", "-an", "-dn", "-sn", "-vf", CROP,
                         "-threads", "1", "-f", "rawvideo", "pipe:1"])
            x, = digits(buf)
            want = list(map(int, f"{entry['day']:02}" + clock))
            yield j, x, want
    with ThreadPoolExecutor(max_workers=2) as pool:
        rows = [row for seq in pool.map(lambda k: list(examples(k)), videos(manifest)) for row in seq]
    X = np.stack([r[1] for r in rows])
    y = np.asarray([r[2] for r in rows])
    train = np.array([j == 0 for j, _, _ in rows])
    masks = np.stack([np.median(X[train][y[train] == i], axis=0) > 177 * 9 for i in range(10)])
    templates = np.packbits(masks, axis=2)
    got, ok = read_clock(templates, X)
    check(len(rows) == 111 and train.sum() == 28 and ok.all() and np.array_equal(y, got),
          "Clock failed the transcription checks")
    return templates


def inspect_clock(path, spec, templates, idx):
    import numpy as np
    pts, flags = packet_clock(path)
    with TemporaryDirectory() as tmp:
        log = Path(tmp) / "frames"
        frames = digits(output(key_command(path, spec, log)))
        keys = origins(log)
    check(len(frames) == len(keys) and set(keys) <= set(flags), "Unexpected decoded keyframes")
    scanned = [p for p in flags if p < spec.get("limit", 86_400) * TICK]
    check(keys == scanned or keys == scanned[:-1], "Missing keyframe within scanned interval")
    fields, ok = read_clock(templates, frames)
    dates_seen = fields[:, 0] * 10 + fields[:, 1]
    ok &= (dates_seen == spec["day"]) & (fields[:, 2] * 10 + fields[:, 3] < 24)
    ok &= (fields[:, 4] < 6) & (fields[:, 6] < 6)
    secs = fields[:, 2:] @ np.array([36000, 3600, 600, 60, 10, 1])
    marked = [(int(s), idx, k) for s, k, valid in zip(secs, keys, ok, strict=True) if valid]
    check(marked and ok[0] and ok[-1] and all(x[0] <= y[0] for x, y in zip(marked, marked[1:])),
          "Unresolved video clock")
    delta = [s * TICK - k for s, _, k in marked]
    spread = max(delta) - min(delta)
    check(spread <= 2 * TICK, "Wall-clock discontinuity")
    proof = dict(index=idx, day=spec["day"], packets=int(len(pts)), keyFlags=len(flags), inRange=len(scanned),
                 decoded=len(keys), rejected=len(keys) - len(marked), first=marked[0][0],
                 last=marked[-1][0], spreadTicks=spread, retained=sha256(encode(marked)).hexdigest())
    print("stream", idx + 1, len(keys), "read,", proof["rejected"], "rejected", flush=True)
    return proof, marked


def choose(near, second):
    """Minimize integer clock distance. Resolve ties by earlier second, file and PTS."""
    pos = bisect_left(near, (second - 1,))
    best = None
    for j in range(pos, len(near)):
        s, idx, pts = near[j]
        if s > second + 1:
            break
        row = (abs(s - second), s - second, idx, pts)
        if best is None or row < best:
            best = row
    if best is None:
        return None
    _, delta, idx, pts = best
    return [idx, pts, delta]


def build(root, manifest, workers):
    environment()
    ensure(root, manifest)
    workbook(root, manifest)
    templates = calibrate(root, manifest)
    def scan(pair):
        i, name = pair
        return inspect_clock(root / name, manifest["members"][name], templates, i)
    registry = {}
    details = []
    with ThreadPoolExecutor(max_workers=workers) as pool:
        for proof, marked in pool.map(scan, enumerate(videos(manifest))):
            details.append(proof)
            registry.setdefault(proof["day"], []).extend(marked)
    for seq in registry.values():
        seq.sort()
    series = []
    seen = set()
    for s in manifest["records"]:
        first, obs = windows(dates(root, s), s["interval"])
        slots = []
        for i, (n, quality) in enumerate(obs):
            wall = first + i * STEP + 2
            frame = choose(registry[s["day"]], wall)
            if frame is not None:
                key = tuple(frame[:2])
                check(key not in seen, "Repeated observation")
                seen.add(key)
            slots.append([n, int(quality), frame])
        series.append(dict(id=s["id"], start=first, slots=slots))
    ensure(root, manifest)
    return dict(schema=1, source=DIGEST, unit=TICK, step=STEP, calibration=28, checks=83,
                streams=details, series=series)


def report(grid, manifest):
    records = grid["series"]
    seq = [v for r in records for v in r["slots"]]
    return dict(packets=sum(x["packets"] for x in grid["streams"]),
                scannedKeys=sum(x["decoded"] for x in grid["streams"]),
                unreadable=sum(x["rejected"] for x in grid["streams"]),
                sessions=len(records), sensorRows=sum(x["rows"] for x in manifest["records"]),
                total=len(seq), paired=sum(1 for n, ok, fr in seq if ok and fr),
                cameraMissing=sum(fr is None for _, _, fr in seq),
                sensorMissing=sum(not ok for _, ok, _ in seq))


def main():
    os.umask(0o077)
    p = ArgumentParser(description=__doc__)
    p.add_argument("--cache", type=Path, required=True, help="Local data directory")
    p.add_argument("--extract", type=Path, help="Original MmodalFire.rar, use an unused cache")
    p.add_argument("--write", type=Path, help="Save a fresh grid instead of checking it")
    p.add_argument("--workers", type=int, choices=(1, 2, 3), default=2)
    args = p.parse_args()
    root = args.cache.absolute()
    manifest = sources()
    if args.extract:
        prepare(args.extract.absolute(), root, manifest)
    grid = build(root, manifest, args.workers)
    raw = encode(grid)
    if args.write:
        with args.write.open("xb") as f:
            f.write(raw)
    else:
        check(raw == GRID.read_bytes(), "Different indoor clocks")
    print(report(grid, manifest))
    print("sha256", sha256(raw).hexdigest())


if __name__ == "__main__":
    main()
