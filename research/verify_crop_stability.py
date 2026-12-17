"""Rebuild the crop study from counts. Checks the bundled files without running inference or decoding video."""
from argparse import ArgumentParser
from hashlib import sha256
import json
import re

if __package__:
    from . import site_excerpt as source
else:
    import site_excerpt as source

ROOT, check = source.ROOT, source.check
PIN = "c6d69baf1e0d902ba8e3f071e85d4b985c3eca325d4a9f0f34f3dc60113788e8"
PLAN = ROOT / "research/crop-stability-plan.json"
TRACE = ROOT / "research/crop-stability-runs.json"
PUBLIC = ROOT / "outputs/crop-stability.json"
WEIGHTS = ("fall", "multi")
VIEWS = ("wide", "crop")
LEVEL = {"box": 1, "torso": 2, "repeat": 5, "all": 6}
FILES = ["research/crop-stability.cjs", "camera-geometry.js", "camera-worker.js",
         "research/check-camera-geometry.cjs", "plume-core.js"]


def sha(data):
    return sha256(data).hexdigest()


def content(file):
    check(file.resolve() == file and file.is_file(), "Missing or redirected study file")
    return file.read_bytes()


def encode(doc):
    return source.camera.encode(doc)


def read(file):
    data = content(file)
    doc = json.loads(data)
    check(encode(doc) == data, "Expected canonical counts")
    return doc


def protocol():
    raw = content(PLAN)
    check(sha(raw) == PIN, "Recheck crop experiment specification")
    doc = json.loads(raw)
    for name, expected in doc["pins"].items():
        check(sha(content(ROOT/name)) == expected, "Changed crop input")
    check(list(doc["models"]) == list(WEIGHTS) and list(doc["views"]) == list(VIEWS)
          and doc["policy"]["minimum"] == 3, "Unexpected order")
    return doc, source.audit()


def array(row, n):
    check(type(row) is list and len(row) == n, "Unexpected condition count")
    return row


def counts(values, n):
    check(all(type(x) is int and 0 <= x <= 8400 for x in array(values, n)), "Invalid count")
    return values


def level(one):
    """0 no box, 1 box only, or 2 plus the largest number of agreeing shifts."""
    boxes, torsos, matched, bins = [counts(v, n) for v, n in zip(array(one, 4), (5, 5, 4, 5))]
    check(all(t <= b for b, t in zip(boxes, torsos)), "More torsos than boxes")
    check(sum(bins) == torsos[0], "Not all reference torsos counted")
    check(all(m <= min(torsos[0], n) for n, m in zip(torsos[1:], matched)), "Repeated match")
    check(sum(matched) == sum(i * hits for i, hits in enumerate(bins)), "Vote total changed")
    # With one vote per torso and shift the k largest column counts cannot
    # exceed the summed row capacities at k, even when the marginals agree.
    for k in (1, 2, 3):
        check(sum(sorted(matched, reverse=True)[:k]) <=
              sum(min(k, i) * n for i, n in enumerate(bins)), "Impossible vote assignment")
    if not torsos[0]:
        return int(bool(boxes[0]))
    return 2 + max(i for i, n in enumerate(bins) if n)


def compare(wide, crop, cut):
    check(len(wide) == len(crop) and cut in LEVEL.values(), "Unpaired question")
    a, b = ([v >= cut for v in row] for row in (wide, crop))
    both = sum(x and y for x, y in zip(a, b))
    gain, loss = sum(b) - both, sum(a) - both
    neither = len(a) - both - gain - loss
    return dict(wide=sum(a), crop=sum(b), both=both, gained=gain, lost=loss,
                neither=neither, net=gain-loss)


def tables(wide, crop):
    check(len(wide) == len(crop) == 250, "Expected all source frames")
    report = {key: compare(wide, crop, cut) for key, cut in LEVEL.items()}
    blocks = [compare(wide[i:i+50], crop[i:i+50], LEVEL["repeat"]) for i in range(0, 250, 50)]
    for key, count in report["repeat"].items():
        check(sum(b[key] for b in blocks) == count, "Inconsistent blocks")
    report["blocks"] = blocks
    report["levels"] = {k: "".join(str(v) for v in row) for k, row in zip(VIEWS, (wide, crop))}
    return report


def derive(run):
    plan, clip = protocol()
    keys = "schema plan code chrome node platform arch ffmpeg playwright engine threads rgba outputs rows"
    check(type(run) is dict and set(run) == set(keys.split()) and run["plan"] == PIN,
          "Unexpected crop evidence fields")
    check(all(type(run[k]) is int and run[k] == 1 for k in ("schema", "threads"))
          and run["engine"] == "wasm",
          "Unexpected execution provider")
    check(run["code"] == {k: sha(content(ROOT/k)) for k in FILES}, "Study code changed")
    check(all(re.fullmatch(r"\d+(?:\.\d+){2,3}", run[k]) for k in ("chrome", "node", "playwright"))
          and run["ffmpeg"] == "8.1.1" and run["platform"] in ("darwin", "linux", "win32")
          and run["arch"] in ("arm64", "x64"), "Unexpected runtime version")
    check(all(re.fullmatch(r"[a-f0-9]{64}", run[k]) for k in ("rgba", "outputs")),
          "Expected frame and output fingerprints")
    values = {k: [[], []] for k in WEIGHTS}
    for row in array(run["rows"], len(clip["ptsMS"])):
        for view, view_data in enumerate(array(row, 2)):
            for model, counts_only in zip(WEIGHTS, array(view_data, 2)):
                values[model][view].append(level(counts_only))
    report = {key: tables(*group) for key, group in values.items()}
    # The columns may count different torsos. They must never be added to
    # infer per-torso support. Only the histogram determines a frame's level.
    for m, key in enumerate(WEIGHTS):
        detail = {}
        for v, view in enumerate(VIEWS):
            matched = [row[v][m][2] for row in run["rows"]]
            detail[view] = dict(
                matches=matched,
                frameTotals=[sum(x > 0 for x in col) for col in zip(*matched)],
                pairTotals=[sum(col) for col in zip(*matched)])
        report[key]["byShift"] = detail
    return dict(schema=1, plan=PIN, trace=sha(encode(run)), excerpt=sha(encode(clip)),
                frames=plan["source"]["frames"], predictions=250*2*2*5, metrics=LEVEL, models=report)


def collect(first, second, out):
    for name in (first, second, out):
        check(re.fullmatch("crop-[a-z0-9-]{1,32}", name), "Use a new local name")
    left, right = [(ROOT/"work"/n/"counts.json") for n in (first, second)]
    target = ROOT/"work"/out
    check(not target.exists() and target.resolve() == target, "Use a new destination")
    a, b = content(left), content(right)
    check(not left.samefile(right) and a == b, "Check two distinct browser passes")
    data = json.loads(a)
    check((json.dumps(data, separators=(",", ":")) + "\n").encode() == a, "Malformed pass")
    doc = derive(data)
    target.mkdir(mode=0o700)
    for file, item in [(TRACE, data), (PUBLIC, doc)]:
        with (target/file.name).open("xb") as handle:
            handle.write(encode(item))
        print(file.name, sha(encode(item)))


def verify():
    data = derive(read(TRACE))
    check(encode(data) == content(PUBLIC), "Displayed results have changed")
    return data


if __name__ == "__main__":
    parser = ArgumentParser(description=__doc__)
    parser.add_argument("--collect", nargs=3, metavar=("A", "B", "NEW_FOLDER"))
    args = parser.parse_args()
    if args.collect:
        collect(*args.collect)
    else:
        report = verify()
        print(report["frames"], "frames,", report["predictions"], "predictions per pass")
        for model, summary in report["models"].items():
            print(model, summary["repeat"])
