"""Offline, prediction-blind stream inventory for a single versioned release.

This is not a general-purpose extractor. Only the four pinned RAR5 archives
are eligible. Never use an archive member name as a path. Public output is
aggregate metadata only. See docs/field-streams.md for the interpretation.
"""
import argparse
from collections import Counter
from fractions import Fraction
from hashlib import sha1, sha256
import json
import os
from pathlib import Path
import re
from statistics import median
import subprocess
import tempfile
import zlib

if __package__:
    from . import field_archives, field_intake as intake, packet_clock
else:
    import field_archives
    import field_intake as intake
    import packet_clock

ROOT, check, read, digest = intake.ROOT, intake.require, intake.read, intake.digest
PIN = "5e7e19c33469f007caf476575295380647ee5fb7e0e54f7c43f71b22c63a4667"
CONFIG = Path(__file__).with_name("pit-sources.json")
REPORT = ROOT / "outputs/field-streams.json"
REASONS = ("damaged", "prior", "size", "duration", "clock", "short", "eligible")


def plan():
    check(sha256(CONFIG.read_bytes()).hexdigest() == PIN, "Source list changed")
    data = read(CONFIG)
    check(data["eligibility"]["limitPerArchive"] == 1, "Changed private sample size")
    return data


def file_hash(path):
    h = sha256()
    with path.open("rb") as handle:
        for chunk in iter(lambda: handle.read(1 << 20), b""):
            h.update(chunk)
    return h.hexdigest()


def headers(folder, design):
    """Verify every input and all header groups before unpacking any member."""
    check(folder.resolve() == folder and folder.is_dir(), "Expected direct local directory")
    inputs = []
    for name, size, key in design["files"]:
        path = folder/name
        check(path.resolve() == path and path.is_file() and path.stat().st_size == size
              and file_hash(path) == key, "Verify the specified v2 archives")
        with path.open("rb") as handle:
            def fetch(start, end):
                handle.seek(start)
                return handle.read(end-start)
            entries = field_archives.entries(size, fetch, with_crc=True)
        check(all(0 < raw < 500_000_000 for _, _, raw, _, _ in entries), "Unexpected member size")
        inputs.append((path, key, entries))
    meta = field_archives.summary([[item[:4] for item in one[2]] for one in inputs])
    check(meta["headerFieldsSHA256"] == design["archiveHeaderSHA256"], "Changed archive inventory")
    return inputs


def before(path, prior):
    _, full, old, prefixes = prior
    h = file_hash(path)
    legacy = sha1(usedforsecurity=False)
    with path.open("rb") as f:
        for chunk in iter(lambda: f.read(1 << 20), b""):
            legacy.update(chunk)
        repeat = h in full or legacy.hexdigest() in old
        for length, key in prefixes:
            if f.tell() >= length:
                f.seek(0)
                repeat |= sha256(f.read(length)).hexdigest() == key
                f.seek(0, 2)
    return h, repeat


def nal_valid(payload, width):
    """A length-prefixed access unit must consume the packet exactly."""
    check(width in (1, 2, 4), "Unsupported prefix width")
    if not payload:
        return False
    offset = 0
    while offset < len(payload):
        if len(payload) - offset < width:
            return False
        size = int.from_bytes(payload[offset:offset+width], "big")
        offset += width
        if not size or offset+size > len(payload):
            return False
        offset += size
    return True


def inspect_lengths(path, meta):
    stream, = meta["streams"]
    check(stream["codec_name"] == "h264" and str(stream["is_avc"]).lower() == "true"
          and stream["nal_length_size"] == "4", "Unexpected video codec or packet format")
    file_size = path.stat().st_size
    damaged = 0
    with path.open("rb") as src:
        previous = 0
        for pkt in meta["packets"]:
            pos, size = int(pkt["pos"]), int(pkt["size"])
            check(previous <= pos < pos+size <= file_size and size < 64 << 20,
                  "Invalid packet boundary")
            previous = pos+size
            src.seek(pos)
            payload = src.read(size)
            check(len(payload) == size and "SHA256:"+sha256(payload).hexdigest() == pkt["data_hash"],
                  "Packet data do not match demuxer output")
            damaged += int(not nal_valid(payload, 4))
    return damaged


def diagnostics(stderr, damaged):
    """Only record the known errors that were independently confirmed."""
    lines = stderr.decode("ascii").splitlines()
    check(len(lines) == 2*damaged, "Unexpected packet diagnostics")
    for i in range(0, len(lines), 2):
        tag = r"\[h264 @ 0x[0-9a-fA-F]+\] "
        check(re.fullmatch(tag+r"Invalid NAL unit size \(-?[0-9]+ > [0-9]+\)\.", lines[i])
              and re.fullmatch(tag+r"missing picture in access unit with size [0-9]+", lines[i+1]),
              "Unresolved packet diagnostic")



def read_stream(path):
    # Only compressed packet metadata and hashes. No frame or audio output.
    cmd = ["ffprobe", "-v", "error", "-protocol_whitelist", "file", "-format_whitelist", "mov",
           "-select_streams", "v:0", "-show_data_hash", "sha256", "-show_entries",
           "stream=codec_name,is_avc,nal_length_size,time_base,start_pts,width,height,duration:"
           "packet=pts,dts,flags,pos,size,data_hash", "-of", "json", str(path)]
    process = subprocess.run(cmd, capture_output=True, timeout=120)
    check(process.returncode == 0, "Cannot verify video packets")
    info = json.loads(process.stdout)
    bad = inspect_lengths(path, info)
    diagnostics(process.stderr, bad)
    return info, bad


def packet_key(packets):
    """One digest per ordered sequence of (length, payload SHA-256) pairs."""
    h = sha256()
    check(len(packets) > 0, "Missing video packets")
    for p in packets:
        key, length = p.get("data_hash", ""), int(p["size"])
        check(0 < length < 2**32 and re.fullmatch("SHA256:[0-9a-f]{64}", key),
              "Unknown payload digest")
        h.update(length.to_bytes(4, "big"))
        h.update(bytes.fromhex(key[7:]))
    return h.hexdigest()


def clock(meta, config):
    stream, = meta["streams"]
    packets = meta["packets"]
    try:
        packet_clock.inspect(meta)
        strict = True
    except (KeyError, ValueError, ZeroDivisionError):
        strict = False
    out = dict(strict=strict, reordered=False, ordered=False, spanMS=None, shift=None)
    if len(packets) < 2 or any(type(p.get("pts")) is not int for p in packets):
        return out
    ds = [p.get("dts") for p in packets]
    pts = [p["pts"] for p in packets]
    out["reordered"] = any(a > b for a, b in zip(pts, pts[1:]))
    if (any(p.get("flags") not in ("K__", "___") for p in packets)
            or len(pts) != len(set(pts)) or min(pts) < 0 or stream.get("start_pts") != min(pts)
            or not all(type(v) is int for v in ds)
            or not all(a < b for a, b in zip(ds, ds[1:]))):
        return out
    try:
        base = Fraction(stream["time_base"])
    except (ValueError, KeyError, ZeroDivisionError):
        return out
    if not 0 < base < 1:
        return out
    order = sorted(range(len(pts)), key=pts.__getitem__)
    displacement = max(abs(i-j) for i, j in enumerate(order))
    out["shift"] = displacement
    gaps = [pts[b]-pts[a] for a, b in zip(order, order[1:])]
    if (displacement > config["maxDisplacement"] or max(gaps) > 2*median(gaps)
            or max(gaps)*base*1000 > config["maxGapMS"]):
        return out
    out.update(ordered=True, spanMS=int(sum(gaps)*base*1000))
    return out


def inspect(path, archive, ordinal, config, prior):
    h, seen = before(path, prior)
    meta, bad = read_stream(path)
    stream, = meta["streams"]
    w, hgt = stream["width"], stream["height"]
    check(type(w) is int and type(hgt) is int and min(w, hgt) > 0, "Unknown video dimensions")
    high = (min(w, hgt) >= config["shortEdge"] and max(w, hgt) >= config["longEdge"])
    duration = stream.get("duration")
    duration_ms = None if duration in (None, "N/A", "") else int(1000*Fraction(duration))
    return dict(file=h, prior=seen, archive=archive, index=ordinal, size=path.stat().st_size,
                pixels=f"{w}x{hgt}", high=high, media=packet_key(meta["packets"]),
                badNAL=bad, packetCount=len(meta["packets"]), durationMS=duration_ms,
                **clock(meta, config))


def reason(row, config):
    if row["badNAL"]:
        return "damaged"
    if row["prior"]:
        return "prior"
    if not row["high"]:
        return "size"
    if row["durationMS"] is None or row["durationMS"] <= 0:
        return "duration"
    if not row["ordered"]:
        return "clock"
    if min(row["spanMS"], row["durationMS"]) < config["minimumSpanMS"]:
        return "short"
    return "eligible"


def classify(items, config):
    rows = sorted(items, key=lambda r: (r["archive"], r["index"]))
    check(len({(r["archive"], r["index"]) for r in rows}) == len(rows), "Repeated archive row")
    groups = {}
    prior = set()
    lengths = {}
    for r in rows:
        groups.setdefault(r["media"], r)
        check(0 <= r["badNAL"] <= r["packetCount"] and
              lengths.setdefault(r["media"], r["badNAL"]) == r["badNAL"],
              "Inconsistent packet damage")
        if r["prior"]:
            prior.add(r["media"])
    # Never accept a different container for a known prior exposure.
    unique = [dict(r, prior=r["media"] in prior) for r in groups.values()]
    choices, stages = {}, dict.fromkeys(REASONS, 0)
    for r in unique:
        gate = reason(r, config)
        stages[gate] += 1
        if gate == "eligible":
            rank = sha256((config["seed"]+r["file"]).encode()).digest()
            a = r["archive"]
            if a not in choices or rank < choices[a][0]:
                choices[a] = (rank, r)
    return unique, stages, [choices[k][1] for k in sorted(choices)]


def describe(rows, config):
    cells, gates, queue = classify(rows, config)
    groups = Counter(r["media"] for r in rows)
    files = {r["file"] for r in rows}
    aggregate = dict(entries=len(rows), distinctFiles=len(files), distinctStreams=len(cells),
                     repeatedStreams=sum(n > 1 for n in groups.values()),
                     extraFiles=len(rows)-len(files), extraStreams=len(files)-len(cells),
                     resolution=dict(sorted(Counter(r["pixels"] for r in cells).items())),
                     high=sum(r["high"] for r in cells), strict=sum(r["strict"] for r in cells),
                     reordered=sum(r["reordered"] for r in cells),
                     ordered=sum(r["ordered"] for r in cells),
                     reorderedAndOrdered=sum(r["reordered"] and r["ordered"] for r in cells),
                     maxShift=max((r["shift"] or 0 for r in cells), default=0),
                     damagedPackets=sum(r["badNAL"] for r in cells),
                     packets=sum(r["packetCount"] for r in cells), gates=gates,
                     candidateLimit=len(queue),
                     candidateMS=sum(min(r["spanMS"], r["durationMS"]) for r in queue))
    return aggregate, queue


def scan(inputs, scratch, callback):
    """Serialize members through stdout. Only a generated temporary path is used."""
    for archive, (path, expected, entries) in enumerate(inputs, 1):
        with subprocess.Popen(["bsdtar", "-xOf", str(path)], stdin=subprocess.DEVNULL,
                              stdout=subprocess.PIPE, stderr=subprocess.DEVNULL) as proc:
            try:
                for ordinal, (_, _, length, _, expected_crc) in enumerate(entries, 1):
                    with tempfile.NamedTemporaryFile(dir=scratch) as tmp:
                        remaining, crc = length, 0
                        while remaining:
                            chunk = proc.stdout.read(min(1 << 20, remaining))
                            check(chunk, "Truncated archive stream")
                            crc = zlib.crc32(chunk, crc)
                            tmp.write(chunk)
                            remaining -= len(chunk)
                        check(crc == expected_crc, "Archive member CRC mismatch")
                        tmp.flush()
                        callback(Path(tmp.name), archive, ordinal)
                check(not proc.stdout.read(1) and proc.wait(timeout=15) == 0,
                      "Unexpected bytes or archive extraction error")
            finally:
                if proc.poll() is None:
                    proc.kill()
        check(file_hash(path) == expected, "Archive changed during inspection")


def measure(directory):
    design = plan()
    folder = directory/"archives"
    inputs = headers(folder, design)
    prior = intake.history()
    rows = []
    cfg = design["eligibility"]
    def record(path, archive, ordinal):
        rows.append(inspect(path, archive, ordinal, cfg, prior))
    with tempfile.TemporaryDirectory(dir=directory) as tmp:
        scan(inputs, tmp, record)
    summary, queue = describe(rows, cfg)
    packs = [describe([r for r in rows if r["archive"] == a], cfg)[0] for a in range(1, 5)]
    report = dict(schema=1, design=PIN, archiveBytes=sum(n for _, n, _ in design["files"]),
                  expandedBytes=sum(r["size"] for r in rows), rowDigest=digest(rows),
                  totals=summary, perArchive=packs, reviewed=0, registered=0, reviewedQuietMS=0)
    return report, inputs, queue


def save_candidates(directory, inputs, rows):
    """Optional second private pass. Keep only the preselected video bytes."""
    import shutil
    result = directory/"queue"
    check(not result.exists(), "Select a fresh destination")
    chosen = {(r["archive"], r["index"]): r for r in rows}
    check(len(rows) <= 4 and len(set(r["archive"] for r in rows)) == len(rows),
          "At most one candidate per archive")
    with tempfile.TemporaryDirectory(dir=directory) as tmp:
        base = Path(tmp)/"keep"
        base.mkdir(mode=0o700)

        def select(path, archive, ordinal):
            r = chosen.get((archive, ordinal))
            if not r:
                return
            check(file_hash(path) == r["file"], "Changed candidate")
            target = base/r["file"]
            with path.open("rb") as source, target.open("xb") as dest:
                shutil.copyfileobj(source, dest)
            check(file_hash(target) == r["file"], "Incorrect local copy")

        scan(inputs, tmp, select)
        check(len(list(base.iterdir())) == len(rows), "Missing candidate")
        intake.write_new(base/"private.json", rows)
        check(not result.exists(), "Destination exists")
        base.rename(result)


def verify_aggregate(x):
    check(all(type(x[k]) is int and x[k] >= 0 for k in (
        "entries", "distinctFiles", "distinctStreams", "repeatedStreams", "extraFiles",
        "extraStreams", "high", "strict", "reordered", "ordered", "reorderedAndOrdered",
        "maxShift", "packets", "damagedPackets", "candidateLimit", "candidateMS")), "Invalid count")
    n = x["distinctStreams"]
    check(0 < n <= x["distinctFiles"] <= x["entries"] and
          x["entries"]-x["distinctFiles"] == x["extraFiles"] and
          x["distinctFiles"]-n == x["extraStreams"] and
          x["repeatedStreams"] <= min(n, x["entries"]-n) and
          bool(x["repeatedStreams"]) == (n < x["entries"]),
          "Payload counts do not reconcile")
    check(sum(x["resolution"].values()) == n and
          all(re.fullmatch("[1-9][0-9]*x[1-9][0-9]*", k) and type(v) is int and v > 0
              for k, v in x["resolution"].items()), "Invalid resolution groups")
    cfg = plan()["eligibility"]
    check(sum(v for k, v in x["resolution"].items()
              if all(i >= j for i, j in zip(sorted(map(int, k.split("x"))),
                                             (cfg["shortEdge"], cfg["longEdge"])))) == x["high"],
          "Resolution totals disagree")
    check(x["strict"]+x["reordered"] <= n and
          max(0, x["reordered"]+x["ordered"]-n) <= x["reorderedAndOrdered"]
          <= min(x["reordered"], x["ordered"]) and x["packets"] >= n,
          "Overlapping clock counts")
    g = x["gates"]
    check(set(g) == set(REASONS) and sum(g.values()) == n and
          all(type(v) is int and v >= 0 for v in g.values()) and
          g["size"] <= n-x["high"] <= g["size"]+g["prior"]+g["damaged"] and
          g["damaged"] <= x["damagedPackets"] <= x["packets"] and
          bool(g["damaged"]) == bool(x["damagedPackets"]) and
          g["clock"] <= n-x["ordered"] and
          x["candidateLimit"] <= g["eligible"] <= min(x["high"], x["ordered"]) and
          bool(g["eligible"]) == bool(x["candidateLimit"]) and
          x["candidateMS"] >= x["candidateLimit"]*cfg["minimumSpanMS"],
          "Screening counts do not reconcile")


def verify(report):
    design = plan()
    check(report["schema"] == 1 and report["design"] == PIN and
          report["archiveBytes"] == sum(row[1] for row in design["files"]) and
          report["expandedBytes"] > 0 and intake.matches(report["rowDigest"], intake.DIGEST),
          "Invalid source summary")
    check(report["reviewed"] == report["registered"] == report["reviewedQuietMS"] == 0,
          "A technical inventory cannot certify manual review")
    packs = report["perArchive"]
    total = report["totals"]
    check([p["entries"] for p in packs] == [12, 22, 6, 2] and total["entries"] == 42,
          "Wrong number of member records")
    for item in [*packs, total]:
        verify_aggregate(item)
    check(all(p["candidateLimit"] <= 1 for p in packs) and total["candidateLimit"] <= 4
          and all(total[k] <= sum(p[k] for p in packs)
                  for k in ["distinctStreams", "distinctFiles", "packets", "candidateLimit"]),
          "Impossible cross-archive count")
    if total["distinctStreams"] == sum(p["distinctStreams"] for p in packs):
        for k in ("packets", "damagedPackets", "strict", "ordered", "reordered", "high", "candidateMS", "candidateLimit"):
            check(total[k] == sum(p[k] for p in packs), "Independent archive sum mismatch")


def check_queue(directory, report, jobs):
    """Decode the private candidates only. Emit an aggregate frame count, no pixels."""
    folder = directory/"queue"
    meta = folder/"private.json"
    check(folder.resolve() == folder and meta.resolve() == meta and meta.is_file(),
          "Create a private candidate queue first")
    check(intake.canonical(read(meta)) == intake.canonical(jobs)
          and len(jobs) == report["totals"]["candidateLimit"], "Changed queue")
    count = 0
    for r in jobs:
        name = r["file"]
        check(intake.matches(name, intake.DIGEST) and reason(r, plan()["eligibility"]) == "eligible",
              "Not a verified technical candidate")
        target = folder/name
        check(target.resolve() == target and target.is_file() and file_hash(target) == name,
              "Wrong candidate bytes")
        info, bad = read_stream(target)
        check(not bad, "Unexpected damage")
        cmd = ["ffprobe", "-v", "error", "-threads", "1", "-protocol_whitelist", "file",
               "-format_whitelist", "mov", "-select_streams", "v:0", "-show_entries",
               "frame=pts,best_effort_timestamp,width,height", "-of", "json", str(target)]
        run = subprocess.run(cmd, capture_output=True, timeout=180, check=True)
        check(not run.stderr.strip(), "Decode error")
        frames = json.loads(run.stdout)["frames"]
        check(len(frames) == r["packetCount"] and all(
            f["pts"] == f["best_effort_timestamp"] and f'{f["width"]}x{f["height"]}' == r["pixels"]
            for f in frames), "Unexpected decoded frames")
        check([f["pts"] for f in frames] == sorted(p["pts"] for p in info["packets"]),
              "Check display timestamps")
        count += len(frames)
    return count



def main():
    cli = argparse.ArgumentParser(description=__doc__)
    cli.add_argument("--inspect", metavar="STUDY", help="Local folder work/field/STUDY/archives")
    cli.add_argument("--keep", action="store_true", help="Make a new private candidate folder")
    cli.add_argument("--decode", action="store_true", help="Verify frames in that private queue")
    args = cli.parse_args()
    os.umask(0o077)
    try:
        report = read(REPORT)
        verify(report)
        check(not (args.keep or args.decode) or args.inspect, "Specify the local input folder")
        if args.inspect:
            directory = intake.folder(args.inspect)
            current, inputs, queue = measure(directory)
            check(intake.canonical(current) == intake.canonical(report), "New inventory differs")
            if args.keep:
                save_candidates(directory, inputs, queue)
            if args.decode:
                print("Decoded frame timestamps verified", check_queue(directory, report, queue))
        print(json.dumps(report["totals"], sort_keys=True))
    except (KeyError, ValueError, OSError, subprocess.SubprocessError, ZeroDivisionError) as err:
        raise SystemExit("Inventory check failed. Verify release files and tool versions.") from err


if __name__ == "__main__":
    main()
