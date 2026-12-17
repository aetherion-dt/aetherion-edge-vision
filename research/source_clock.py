"""Rebuild the timing audit without video, inference or network access.

--local NAME inspects only the nine pinned originals in work/field/NAME/media.
--remote rechecks listings and selected archive headers. --index NAME writes a
private acquisition checklist. Neither network mode downloads video files.
"""
import argparse
from collections import Counter
from fractions import Fraction as F
from hashlib import sha1, sha256
from itertools import accumulate, permutations
import json
import os
from pathlib import Path
import re
from statistics import median
import subprocess

if __package__:
    from . import field_archives, field_candidates, field_intake, packet_clock
else:
    import field_archives, field_candidates, field_intake, packet_clock

ROOT, check = field_intake.ROOT, field_intake.require
SAMPLE = Path(__file__).with_name("source-clock-sample.json")
PIN = "c62c885579c951d4aa25eecc9233c6b9f8a5a2a391ed2e509c9c5aa2cba433c7"
REPORT = ROOT / "outputs/source-clock.json"
INDEX = ["factory1", "factory2", "factory3", "factory4", "walkway", "tunnel",
         "concourse", "parking", "park"]
DIGEST = field_intake.digest


def design():
    check(sha256(SAMPLE.read_bytes()).hexdigest() == PIN, "Timing sample changed")
    plan = field_intake.read(SAMPLE)
    check(sha256(field_intake.PLAN_FILE.read_bytes()).hexdigest() == plan["plan"] and
          field_intake.TIME_LAPSE_SHA1 == plan["other"][-1]["publisherSHA1"],
          "Review the collection plan and time-lapse exclusion")
    return plan


def training(rows, spec):
    count = Counter(r[3] for r in rows)
    def key(r):
        return sha256((spec["seed"] + r[3]).encode("ascii")).digest()
    selected = []
    for char in spec["classPrefixes"]:
        options = [r for r in rows if len(r[0]) >= 2 and r[0][-2] == spec["folder"]
                   and r[0][-1].startswith(char) and count[r[3]] == 1 and r[2] == ".mp4"]
        check(options, "Missing unique training file")
        selected.append(min(options, key=key))
    check(len(set(r[3] for r in selected)) == 4 and
          DIGEST([r[3] for r in selected]) == spec["digest"], "Sample membership changed")
    return selected


def publisher(review_archives):
    plan = design()
    rows = list(field_candidates.metadata(*field_candidates.RELEASES["production"]))
    summary = field_candidates.summarize(rows, True, set())
    expected = field_intake.read(field_candidates.REPORT)["candidates"]["production"]
    check(summary["listingSHA256"] == expected["listingSHA256"], "Production release changed")
    chosen = training(rows, plan["production"])
    if review_archives:
        a = field_archives.collect()
        check(all(r == plan["archive"][k] for k, r in a.items()), "Archive headers changed")
    return chosen


def acquisition_index(name):
    base = field_intake.folder(name)
    check(not base.exists(), "Use a fresh private directory")
    selected = publisher(False)
    targets = [dict(sha256=h, bytes=size,
                    url="https://data.mendeley.com/public-files/datasets/xjmtb22pff/files/"
                    + key + "/file_downloaded") for _, key, _, h, size in selected]
    targets += [dict(sha256=x["sha256"], bytes=x["bytes"], page=x["source"],
                     version=x["version"]) for x in design()["other"]]
    base.mkdir(mode=0o700, parents=True)
    (base / "media").mkdir(mode=0o700)
    field_intake.write_new(base / "index.json", targets)


def originals(directory, plan):
    check(directory.is_dir() and directory.resolve() == directory,
          "Use a direct private media directory")
    files = list(directory.iterdir())
    check(len(files) == 9 and all(p.resolve() == p and p.is_file() and
          field_candidates.HEX.fullmatch(p.name) for p in files), "Expected nine digest-only names")
    rest = [r["sha256"] for r in plan["other"]]
    factory = set(p.name for p in files) - set(rest)
    check(len(factory) == 4, "Unexpected input set")
    groups = [s for s in permutations(sorted(factory)) if DIGEST(s) == plan["production"]["digest"]]
    check(len(groups) == 1, "Production sample mismatch")
    return [directory / h for h in [*groups[0], *rest]]


def check_bytes(path, source, prior):
    size = path.stat().st_size
    check(0 < size <= 300_000_000, "Unexpected original size")
    if source:
        check(size == source["bytes"], "Wrong source length")
    full = sha256()
    published = sha1(usedforsecurity=False)
    with path.open("rb") as f:
        for block in iter(lambda: f.read(1 << 20), b""):
            full.update(block)
            published.update(block)
    check(path.name == full.hexdigest(), "Original changed")
    if source:
        check(published.hexdigest() == source["publisherSHA1"], "Source checksum mismatch")
    if source and source["role"] == "time-lapse":
        try:
            field_intake.inspect_source(path, path.name, prior)
        except ValueError as e:
            check("Time-lapse" in str(e), "Unexpected exclusion")
            return None
        raise ValueError("Time-lapse must remain excluded")
    return field_intake.inspect_source(path, path.name, prior)


def packet_row(meta):
    s, base, first, gaps = packet_clock.inspect(meta)
    webm = meta["format"]["format_name"] == "matroska,webm"
    if webm:
        limit = packet_clock.webm_limit(meta)
    else:
        limit = int(1000 * min(F(s["duration"]), F(meta["format"]["duration"])))
    # All ordinals refer to video packets. Retain integer intervals only.
    # Never serialize a filename, wall time, stream tag, or absolute timestamp.
    return dict(width=s["width"], height=s["height"], codec=s["codec_name"],
                base=str(base), rate=s["r_frame_rate"], avg=s["avg_frame_rate"],
                ceilingMS=limit, gaps=gaps)


def micros(x):
    return round(x * 1_000_000)


def deviation(times, rate):
    """Estimated elapsed time minus elapsed PTS, rounded only for display."""
    check(rate > 0, "Invalid assumed packet rate")
    diff = [i / rate - t for i, t in enumerate(times)]
    worst = max(range(len(diff)), key=lambda i: abs(diff[i]))
    return dict(endUS=micros(diff[-1]), worstUS=micros(diff[worst]), ordinal=worst)


def derive(row, index):
    check(field_intake.exact(row, "width height codec base rate avg ceilingMS gaps".split()),
          "Unexpected packet metadata")
    gaps = row["gaps"]
    check(type(gaps) is list and 1 <= len(gaps) < 3000 and
          all(type(g) is int and 0 < g <= 2048 for g in gaps), "Bad interval")
    for key in ("base", "rate", "avg"):
        value = row[key]
        check(type(value) is str and re.fullmatch(r"[1-9]\d{0,8}/[1-9]\d{0,8}", value),
              "Invalid clock ratio")
    base, rate, avg = (F(row[x]) for x in ("base", "rate", "avg"))
    check(type(index) is int and 0 <= index < len(INDEX), "Unknown sample")
    check([row["width"], row["height"]] == ([3840, 2160] if INDEX[index] == "concourse"
          else [1920, 1080]) and row["codec"] in (("h264",) if index < 4 else ("vp8", "vp9", "av1")),
          "Wrong recording type")
    typical = F(median(gaps))
    times = [F(t) * base for t in accumulate([0] + gaps)]
    limit = row["ceilingMS"]
    check(type(limit) is int and int(times[-1]*1000) <= limit <= int((times[-1]+F(1, 4))*1000)
          and (index < 4 or limit == int(times[-1]*1000)) and max(gaps)*base <= F(1, 4)
          and max(gaps) <= 2*typical, "Unexpected length or clock discontinuity")
    return dict(key=INDEX[index], packets=len(times), spanUS=micros(times[-1]),
                medianUS=micros(typical*base), maxGapUS=micros(max(gaps)*base),
                from24=deviation(times, F(24)), fromAverage=deviation(times, avg),
                fromRate=deviation(times, rate))


def report(rows, version):
    plan = design()
    check(type(rows) is list and len(rows) == len(INDEX), "Missing source")
    check(re.fullmatch(r"\d{1,2}\.\d{1,2}(?:\.\d{1,2})?", version), "Unexpected probe version")
    return dict(schema=1, sample=PIN, ffprobe=version, scope="relative-video-packet-time-only",
                selectedFactory=plan["production"]["digest"], archive=plan["archive"],
                candidates=8, excluded=["park"], registered=0, quietMS=0,
                sources=[dict(input=row, result=derive(row, i)) for i, row in enumerate(rows)])


def encode(obj):
    return (json.dumps(obj, separators=(",", ":"), allow_nan=False) + "\n").encode()


def verified():
    data = field_intake.read(REPORT)
    rows = [item["input"] for item in data["sources"]]
    expected = report(rows, data["ffprobe"])
    check(encode(expected) == REPORT.read_bytes(), "Published clock audit changed")
    return expected


def local(directory):
    plan = design()
    prior = field_intake.history()
    edition = subprocess.check_output(["ffprobe", "-version"], text=True, timeout=10).split()[2]
    rows = []
    for n, path in enumerate(originals(directory / "media", plan)):
        origin = None if n < 4 else plan["other"][n-4]
        dims = check_bytes(path, origin, prior)
        row = packet_row(packet_clock.probe(path))
        check(dims == ((row["height"], row["width"], row["ceilingMS"]) if n < 8 else None),
              "Mismatch with the field intake limit")
        rows.append(row)
    return report(rows, edition)


def main():
    cli = argparse.ArgumentParser(description=__doc__)
    action = cli.add_mutually_exclusive_group()
    action.add_argument("--remote", action="store_true")
    action.add_argument("--index", metavar="NAME")
    action.add_argument("--local", metavar="NAME")
    args = cli.parse_args()
    if args.index:
        acquisition_index(args.index)
        print("Private acquisition checklist created. Review the terms before obtaining media.")
        return
    if args.remote:
        publisher(True)
        print("Release, training selection and four header listings verified.")
    if args.local:
        path = field_intake.folder(args.local)
        doc = local(path)
        with (path / "source-clock.json").open("xb") as f:
            f.write(encode(doc))
        if REPORT.exists():
            old = verified()
            check(encode(doc) == encode(old), "Probe version or observations changed. Review locally.")
    else:
        doc = verified()
    print(len(doc["sources"]), "video packet sequences checked.", doc["registered"],
          "field recordings registered.", doc["quietMS"], "ms of verified quiet time.")


if __name__ == "__main__":
    os.umask(0o077)
    main()
