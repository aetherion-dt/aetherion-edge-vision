"""Geometry, sampling and endpoint eligibility for the strip-mask experiment.

No tracker sees annotation coordinates or object keys. Never write per-person
data to disk. The public record contains counts and integrity digests only.
"""
from collections import Counter
from concurrent.futures import ThreadPoolExecutor
from decimal import Decimal
import json
import re
import subprocess

if __package__:
    from . import aerial_inputs as local, aerial_metrics as metrics, campus_source as source
else:
    import aerial_inputs as local, aerial_metrics as metrics, campus_source as source

ROOT, sha, check = local.ROOT, local.digest, local.check
PLAN = ROOT / "research/bands-plan.json"
PIN = "89b07e3942190b604789e561fbef56b2703cb8eb1442c12313cc7b0ab1731ac5"
CAMERAS = (17, 24)
STRATA = ("all", "multi", "overlap", "band")
COLS = [(x+128, x+192) for x in range(0, 1920, 320)]
RULES = {"clear6": (1, False, False), "mask6": (1, True, False),
         "clear3": (2, False, False), "mask3": (2, True, False),
         "clear2": (3, False, False), "mask2": (3, True, False),
         "clear1": (6, False, False), "clock3": (2, False, True),
         "clockMask3": (2, True, True)}
METHODS = ("local", "byte", "oc", "single", "arc")
OUTCOMES = ("miss", "withheld", "lost", "other", "unverified", "same")


def protocol():
    raw = PLAN.read_bytes()
    check(sha(raw) == PIN, "Changed plan")
    spec = json.loads(raw)
    check(tuple(spec["methods"]) == METHODS and tuple(spec["outcomes"]) == OUTCOMES and
          tuple(spec["perturbation"]["conditions"]) == tuple(RULES), "Condition mismatch")
    for name, expected in spec["pins"].items():
        check(sha((ROOT / name).read_bytes()) == expected, "Changed input " + name)
    return spec


def intersects(a, b):
    return max(a[0], b[0]) < min(a[2], b[2]) and max(a[1], b[1]) < min(a[3], b[3])


def stripe(b):
    width = sum(max(0, min(b[2], r) - max(b[0], l)) for l, r in COLS)
    return width * 2 >= b[2] - b[0]


def cover(image):
    result = image.copy()
    for a, b in COLS:
        result[:, a:b, :] = 114
    return result


def labels(archive, camera):
    check(camera in CAMERAS and sha(archive) == source.ANN_SHA, "Check recording")
    contents = source.scan.safe_members(archive)
    raw, = [v for k, v in contents.items() if k.split("/")[-1] == f"bboxF2C{camera}.json"]
    marked = {s: {} for s in range(341)}
    for key, item in enumerate(json.loads(raw, parse_float=Decimal)["visualObj"]):
        if item["category"].strip().casefold() not in ("human", "person"):
            continue
        for row in item["tbbox"]:
            stamp = row["time"]
            if stamp not in marked or row["fully_visible"] != 1:
                continue
            a = [2 * row["bbox"][k] for k in ("left", "top", "right", "bot")]
            if a[2] <= a[0] or a[3] <= a[1]:
                continue
            box = tuple(float(min(d, max(x, 0))) for d, x in zip((1920, 1080, 1920, 1080), a))
            check(key not in marked[stamp] and box[0] < box[2] and box[1] < box[3],
                  "Duplicate annotation or invalid clipping")
            marked[stamp][key] = (a[3] - a[1] <= 120, box)
    return marked


def pairs(first, last):
    """Return only two frame-local box indices and stratum flags."""
    order = {k: j for j, k in enumerate(last)}
    multi = min(len(first), len(last)) >= 2
    for i, (k, (small, a)) in enumerate(first.items()):
        if not small or k not in last or not last[k][0]:
            continue
        b = last[k][1]
        overlap = any(intersects(left, right) for left, frame in ((a, first), (b, last))
                      for key, (_, right) in frame.items() if key != k)
        yield i, order[k], (True, multi, overlap, stripe(a) or stripe(b))


def geometry(archive, camera):
    marked = labels(archive, camera)
    windows, ticks, masked = {}, set(), set()
    counts = Counter()
    for t in range(1, 340):
        if 179 <= t <= 195:
            continue
        rows = list(pairs(marked[t], marked[t+1]))
        if not rows:
            continue
        for _, _, groups in rows:
            counts.update(k for k, v in zip(STRATA, groups) if v)
        boxes = [[box for _, box in marked[j].values()] for j in (t, t+1)]
        windows[t] = (rows, boxes)
        ticks.update(range(t*6-6, t*6+7))
        masked.update(range(t*6+1, t*6+6))
    result = dict(windows=len(windows), pairs=counts["all"], multi=counts["multi"],
                  overlap=counts["overlap"], band=counts["band"], frames=len(ticks))
    check(result == protocol()["sample"]["geom"][str(camera)], "Unexpected eligibility")
    return windows, ticks, masked


def illustration(archive):
    options = Counter()
    for camera in CAMERAS:
        for start, (rows, _) in geometry(archive, camera)[0].items():
            options[start] += 1000 * len(rows) + sum(int(flags[3]) for _, _, flags in rows)
    return min(options, key=lambda t: (-options[t], t))


def bind(boxes, inputs):
    """Descending score and then input order. Highest IoU and then label order."""
    free = set(range(len(boxes)))
    hits = {}
    for j in sorted(range(len(inputs)), key=lambda i: -inputs[i][0]):
        score, *box = inputs[j]
        if score < .35 or not free:
            break
        value, inv = max((metrics.iou(box, boxes[i]), -i) for i in free)
        if value >= .5:
            free.remove(-inv)
            hits[-inv] = j
    return hits


def schedule(name):
    step, masked, clock = RULES[name]
    return [(k, masked and 0 < k < 6, k % step != 0)
            for k in range(-6, 7) if clock or k % step == 0]


def stream(folder, camera, ticks):
    """Select every fifth picture, checking actual PTS and known prior hashes."""
    meta = source.pinned()["videos"][str(camera)]
    check((meta["firstPTS"], meta["timeBase"], meta["frameCount"]) == (0, "1/30000", 10205),
          "Unexpected video clock")
    known = {r["second"]*6: r["bgrSHA256"] for r in meta["frames"]}
    check(ticks and min(ticks) >= 0 and max(ticks) <= 2040 and not set(known) & ticks,
          "Unexpected selection")
    cmd = ["ffmpeg", "-nostdin", "-v", "info", "-nostats", "-copyts", "-protocol_whitelist",
           "file,pipe", "-threads", "1", "-hwaccel", "none", "-noautorotate",
           "-i", str(folder / source.filename(camera)), "-map", "0:v:0", "-an", "-sn", "-dn",
           "-filter_threads", "1", "-vf", "select=not(mod(n\\,5)),format=bgr24,showinfo",
           "-fps_mode", "passthrough", "-threads:v", "1", "-f", "rawvideo", "pipe:1"]
    with subprocess.Popen(cmd, stdout=subprocess.PIPE, stderr=subprocess.PIPE) as child:
        with ThreadPoolExecutor(max_workers=1) as pool:
            log = pool.submit(child.stderr.read)
            try:
                for k in range(2041):
                    image = child.stdout.read(1080*1920*3)
                    check(len(image) == 1080*1920*3, "Truncated frame")
                    if k in known:
                        check(sha(image) == known[k], "Unexpected decode")
                    if k in ticks:
                        yield k, image
                check(not child.stdout.read(1) and child.wait(30) == 0, "Unexpected frame count")
                stamps = [int(n) for n in re.findall(rb"\bn:\s*\d+\s+pts:\s*(-?\d+)", log.result())]
                check(stamps == [n*5000 for n in range(2041)], "Video timestamps changed")
            finally:
                if child.poll() is None:
                    child.kill()
