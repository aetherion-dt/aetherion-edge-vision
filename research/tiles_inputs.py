"""Small, fixed inputs for comparing person proposals on three development cameras.

Run with --get sources or --get core to retrieve public data or source code.
No actor keys, annotations or AVIs are published by the experiment. Weights are
obtained separately under their own terms. Checking a file never executes it.
"""
import argparse
from collections import defaultdict
from dataclasses import dataclass
from hashlib import sha256
import json
import os
from pathlib import Path
import re
from urllib.parse import quote
from urllib.request import build_opener, HTTPRedirectHandler, Request

ROOT = Path(__file__).resolve().parents[1]
WORK = ROOT/"work"/"tiles"
PLAN = ROOT/"research"/"tiles-plan.json"
PIN = "35b134fd3d92298324353d4e892aeadc57e352676e9e3794bf27955448f6b10c"
API = "https://gitlab.kitware.com/api/v4/projects/meva%2Fmeva-data-repo/repository/files/"
TYPES = re.compile(r"- \{'types': \{'cset3': \{'(vehicle|person|bag|bicycle|other)': 1\.0\}, 'id1': (\d+)\}\}")
GEOM = re.compile(r"- \{'geom': \{'g0': '(-?\d+ -?\d+ -?\d+ -?\d+)', 'id0': \d+, "
                  r"'id1': (\d+), 'keyframe': (False|True), 'ts0': (\d+)\}\}")
CAMERAS = ("G340", "G424", "G423")
MODELS = ("scale", "vehicle")
MERGES = ("whole", "tiles", "nms", "F2", "F3")


def check(ok, why):
    if not ok:
        raise ValueError(why)


def encode(obj):
    return (json.dumps(obj, sort_keys=True, allow_nan=False, separators=(",", ":"))+"\n").encode()


def digest(raw):
    return sha256(raw).hexdigest()


def plan():
    data = PLAN.read_bytes()
    check(digest(data) == PIN, "Recheck the study plan")
    s = json.loads(data)
    check(tuple(s["data"]["streams"]) == CAMERAS and tuple(s["models"]) == MODELS and
          tuple(s["methods"]) == MERGES, "Different experiment")
    return s


def verify(path, entry):
    check(path.resolve() == path and path.is_file() and path.stat().st_nlink == 1
          and path.stat().st_size == entry["bytes"], "Missing or invalid "+path.name)
    h = sha256()
    with path.open("rb") as f:
        for b in iter(lambda: f.read(1 << 20), b""):
            h.update(b)
    check(h.hexdigest() == entry["sha256"], "Digest mismatch for "+path.name)
    return path


def items(group):
    spec = plan()
    if group == "core":
        source = spec["core"]
        for name, meta in source["files"].items():
            url = "https://raw.githubusercontent.com/beckerio/scahi/"+source["revision"]+"/"+name
            yield WORK/"vendor"/Path(name).name, meta, url
        return
    check(group == "sources", "Unsupported group")
    s = spec["data"]
    yield WORK/"raw"/"LICENSE", s["licenseFile"], s["terms"]
    for cam, row in s["streams"].items():
        rec = row["video"]
        yield WORK/"raw"/(cam+".avi"), rec, s["mediaRoot"]+rec["key"]
        stem = rec["key"].removeprefix("drops-123-r13/").removesuffix(".r13.avi")
        for kind, meta in row["annotations"].items():
            name = s["labelRoot"]+stem+"."+kind+".yml"
            url = API+quote(name, safe="")+"/raw?ref="+s["revision"]
            yield WORK/"raw"/(cam+"."+kind+".yml"), meta, url


class Direct(HTTPRedirectHandler):
    def redirect_request(self, req, fp, code, msg, headers, newurl):
        return None


def retrieve(path, entry, url):
    check(path.resolve() == path and not path.exists() and not path.is_symlink()
          and path.parent in (WORK/"raw", WORK/"vendor") and url.startswith("https://"),
          "Use an empty private path")
    path.parent.mkdir(mode=0o700, parents=True, exist_ok=True)
    opener = build_opener(Direct())
    req = Request(url, headers={"Accept-Encoding": "identity", "User-Agent": "edge-vision-tile-audit/1"})
    # Exclusive open prevents replacement. Clean up a partial file on failure.
    with opener.open(req, timeout=120) as r:
        check(r.status == 200 and r.geturl() == url, "Expected the pinned endpoint")
        remain = entry["bytes"]
        with path.open("xb") as f:
            try:
                os.fchmod(f.fileno(), 0o600)
                while remain:
                    b = r.read(min(remain, 1 << 20))
                    check(b, "Truncated input")
                    f.write(b)
                    remain -= len(b)
                check(not r.read(1), "Extra input")
                f.flush()
                verify(path, entry)
            except BaseException:
                path.unlink(missing_ok=True)
                raise


def inputs(group, fetch=False):
    for path, meta, url in items(group):
        if not path.exists() and fetch:
            retrieve(path, meta, url)
        verify(path, meta)


def weight(model):
    check(model in MODELS, "Unexpected model")
    return verify(ROOT/"work"/"offline"/(model+".onnx"), plan()["models"][model])


def clip(rect, width, height):
    x, y, r, b = rect
    return max(0, x), max(0, y), min(width, r), min(height, b)


def valid(box):
    x, y, r, b = box
    return x < r and y < b


@dataclass(frozen=True)
class Reference:
    box: tuple
    keyframe: bool
    # None marks ambiguous annotation membership. This field never leaves RAM.
    local: int | None


def annotations(meta, types, geom):
    tags = {}
    for line in types:
        m = TYPES.fullmatch(line)
        check(m and int(m[2]) not in tags, "Ambiguous type")
        tags[int(m[2])] = m[1]
    times = [defaultdict(list) for _ in range(300)]
    used = set()
    for line in geom:
        m = GEOM.fullmatch(line)
        check(m is not None, "Unknown geometry record")
        key, ts = int(m[2]), int(m[4])
        check(key in tags and 0 <= ts < meta["frames"], "Broken geometry link")
        if ts >= 9000 or ts % 30 or tags[key] != "person":
            continue
        box = clip(map(int, m[1].split()), meta["width"], meta["height"])
        check(valid(box) and (ts, key) not in used, "Invalid person geometry")
        times[ts//30][box].append((key, m[3] == "True"))
        used.add((ts, key))
    refs = [[Reference(box, any(r[1] for r in rows), rows[0][0] if len(rows) == 1 else None)
             for box, rows in sorted(cells.items())] for cells in times]
    check(len(used) == meta["rawPersonRows1Hz"] and sum(map(len, refs)) == meta["rectangles1Hz"],
          "Reference count drift")
    return refs


def references(cam):
    meta = plan()["data"]["streams"][cam]

    def lines(kind):
        path = WORK/"raw"/(cam+"."+kind+".yml")
        return verify(path, meta["annotations"][kind]).read_text().splitlines()

    return annotations(meta, lines("types"), lines("geom"))


def pictures(cam):
    import av
    from fractions import Fraction

    row = plan()["data"]["streams"][cam]
    name = verify(WORK/"raw"/(cam+".avi"), row["video"])
    with av.open(str(name), "r", format="avi", options={"protocol_whitelist": "file"}) as f:
        check(len(f.streams.video) == 1, "Expected a single video")
        v = f.streams.video[0]
        v.thread_count = 1
        check(v.codec_context.name == "h264" and v.frames == row["frames"] and
              v.average_rate == 30 and v.time_base == Fraction(1, 30), "Stream changed")
        count = 0
        # AVI has no reliable per-frame PTS here. KPF uses decoded display order.
        # Do not sort B pictures by the packet timestamp.
        for i, frame in enumerate(f.decode(v)):
            check((frame.width, frame.height) == (row["width"], row["height"])
                  and not frame.is_corrupt, "Corrupt picture or shape")
            if i < 9000 and i % 10 == 0:
                yield i, frame.to_ndarray(format="bgr24")
            count += 1
        check(count == row["frames"], "Unexpected number of pictures")


def main():
    p = argparse.ArgumentParser(description=__doc__)
    p.add_argument("--get", choices=("core", "sources"))
    opts = p.parse_args()
    if opts.get:
        inputs(opts.get, True)
        print(opts.get, "verified")
        return
    for name in ("sources", "core"):
        inputs(name)
    for model in MODELS:
        weight(model)
    for name in CAMERAS:
        rows = [r for frame in references(name) for r in frame]
        print(name, len(rows), "rectangles,", sum(r.keyframe for r in rows), "keyframes")


if __name__ == "__main__":
    main()
