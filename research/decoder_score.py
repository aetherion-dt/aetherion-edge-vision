"""Audit the two local decoding runs without models, photos or a browser."""
from argparse import ArgumentParser
from itertools import combinations
from pathlib import Path
import re

if __package__:
    from . import torso_score as prior
else:
    import torso_score as prior

d, check, load, sha = prior.d, prior.check, prior.load, prior.sha
FOLDER = d.ROOT / "research"
RELEASE = d.ROOT / "outputs/decoder-check.json"
PLAN = "c04703452fc2793373c4279b3c1e8f2224f04ada6ad18b714b0776ae83a9b09d"
COLLECTOR = "83dba2cbefb2270015e8e7faed68518b9a775a82459470a04d63a31a79db2659"
HELPER = "4ab39cee4ce8618abe31d1848ae512f8a19ddd51953c4fe726879a94cd30ff8b"
REV = "7c54b210cffff2bd13aab1c8a551427a6094f6f5"
MODES = ("cv", "cd", "ch", "wd", "wh")
PAIRS = tuple(combinations(range(5), 2))
FILES = [FOLDER / "decoder-records.json", FOLDER / "decoder-repeat.json"]


def whole(n, upper):
    return type(n) is int and 0 <= n <= upper


def diff(row, size):
    check(len(row) == 4 and all(whole(v, size*255) for v in row), "Pixel counts")
    pixels, channels, value, peak = row
    check(pixels <= size//3 and pixels <= channels <= 3*pixels and peak <= 255, "Channels out of range")
    check(channels <= value <= channels*peak and peak <= value, "Impossible absolute difference")
    check(value >= channels + max(0, peak-1), "No component reaches the reported maximum")


def sets(a, b, both, count):
    check(whole(both, min(a, b)) and a+b-both <= count, "Impossible intersection")
    return a-both, b-both


def reference():
    for file, known in [("decoder-plan.json", PLAN), ("decoder_collect.py", COLLECTOR),
                        ("decode-canvas.cjs", HELPER)]:
        check(sha((FOLDER/file).read_bytes()) == known, "Changed audit dependency")
    inputs = load(FOLDER/"decoder-plan.json")["inputs"]
    check(inputs["comparisonSHA256"] == sha(prior.FILES.read_bytes()), "Changed prior records")
    data = load(prior.FILES)
    prior.validate(data)
    return data


def validate(data, before):
    check(set(data) == {"schema", "revision", "plan", "collector", "helper", "cpu", "browser", "pillow",
                        "requests", "forwards", "digests", "rows"}, "Unexpected columns")
    check(data["schema"] == 1 and data["revision"] == REV and data["plan"] == PLAN and
          data["collector"] == COLLECTOR and data["helper"] == HELPER, "Provenance mismatch")
    check(data["cpu"] == before["platform"] and data["pillow"] == "13.0.0", "CPU stack")
    browser = data["browser"]
    check(set(browser) == {"node","chrome","webkit"} and browser["node"] == "25.4.0"
          and browser["webkit"] == "26.4" and re.fullmatch(r"159\.\d+\.\d+\.\d+", browser["chrome"]),
          "Browser stack")
    hashes = data["digests"]
    check(set(hashes) == {"rgb", "png", *prior.MODELS}, "Missing digests")
    for k, values in hashes.items():
        check(len(values) == (4 if k == "png" else 5) and
              all(re.fullmatch("[0-9a-f]{64}", h) for h in values), "Invalid digests")
    rows = data["rows"]
    check(data["requests"] == 0 and len(rows) == 296 and sum(r[0] for r in rows) == 144,
          "Image selection or network traffic")
    passes = 0
    for n, (icc, size, pairs, lossless, models) in enumerate(rows):
        check(whole(icc, 1) and whole(size, 3*1024*1024) and size and size % 3 == 0, "Bad source")
        check(len(pairs) == 10 and len(lossless) == 4 and len(models) == 3, "Missing pair")
        for item in pairs+lossless:
            diff(item, size)
        equal = [[a == b for b in range(5)] for a in range(5)]
        for (a, b), item in zip(PAIRS, pairs):
            equal[a][b] = equal[b][a] = item[0] == 0
        for a, b in PAIRS:
            check(not equal[a][b] or equal[a] == equal[b], "RGB equality is not transitive")
        passes += 3*sum(not any(eq[:i]) for i, eq in enumerate(equal))
        for key, (summary, intersections) in zip(prior.MODELS, models):
            count = sum(before["targets"][n])
            ignored, base = before["rows"]["native"][key][n]
            local = [len(base)+ignored, ignored, sum(v[0] > 0 for v in base), sum(v[1] > 0 for v in base)]
            check(len(summary) == 5 and summary[0] == local and len(intersections) == 10, "Reference mismatch")
            for item in summary:
                eligible, ignore, matched, correct = item
                check(all(whole(v, 8400) for v in item) and correct <= matched <= min(count,eligible-ignore),
                      "Bad comparison")
            for i, (a, b) in enumerate(PAIRS):
                lost, gained = sets(summary[a][3], summary[b][3], intersections[i], count)
                check(not equal[a][b] or (not lost and not gained and summary[a] == summary[b]),
                      "Different inference on shared RGB")
    check(whole(data["forwards"], 4440) and passes == data["forwards"], "Wrong number of forward passes")
    for n, (a, b) in enumerate(PAIRS):
        same = not any(row[2][n][0] for row in rows)
        check(same == (hashes["rgb"][a] == hashes["rgb"][b]), "RGB digest mismatch")
        if same:
            check(all(hashes[k][a] == hashes[k][b] for k in prior.MODELS), "Output digest mismatch")
    for i, h in enumerate(hashes["png"]):
        check((h == hashes["rgb"][0]) == (not any(r[3][i][0] for r in rows)), "Lossless digest mismatch")


def pixel_counts(items):
    a, b, c, e = zip(*items)
    return dict(photos=sum(n > 0 for n in a), pixels=sum(a), channels=sum(b), absolute=sum(c), peak=max(e))


def summarize(paired):
    """Each pair compares (eligible, correct), retaining the common target count."""
    lower = higher = changed = flat = lost = gained = 0
    for (e0, good0), (e1, good1), both in paired:
        lower += e1 < e0
        higher += e1 > e0
        lost += good0-both
        gained += good1-both
        changed += good0 != both or good1 != both
        flat += e0 == e1 and (good0 != both or good1 != both)
    return dict(fewer=lower, equal=len(paired)-lower-higher, more=higher, changedTargets=changed,
                equalButChanged=flat, lost=lost, gained=gained)


def group(rows, targets):
    cases = {}
    for j, (a,b) in enumerate(PAIRS):
        result = {"rgb":pixel_counts(r[2][j] for r in rows)}
        for m, key in enumerate(prior.MODELS):
            pair = []
            for r in rows:
                s, overlap = r[4][m]
                pair.append(((s[a][0],s[a][3]),(s[b][0],s[b][3]),overlap[j]))
            result[key] = summarize(pair)
        cases[MODES[a]+"-"+MODES[b]] = result
    controls = {k: pixel_counts(r[3][i] for r in rows) for i,k in enumerate(MODES[1:])}
    total = {}
    for m,key in enumerate(prior.MODELS):
        total[key] = {k: list(map(sum, zip(*(r[4][m][0][i] for r in rows)))) for i,k in enumerate(MODES)}
    return dict(photos=len(rows), pixels=sum(r[1]//3 for r in rows), targets=targets,
                counts=total, comparisons=cases, lossless=controls,
                pngChanges=sum(any(c[0] > 0 for c in row[3]) for row in rows))


def results(data, before):
    validate(data, before)
    groups = {}
    for key, tag in (("all",None), ("icc",1), ("plain",0)):
        idx = [i for i,a in enumerate(data["rows"]) if tag is None or a[0] == tag]
        groups[key] = group([data["rows"][i] for i in idx],sum(sum(before["targets"][i]) for i in idx))
    return dict(browser=data["browser"], calls=data["forwards"], groups=groups)


def compare(a, b):
    before = reference()
    data = [load(p) for p in (a,b)]
    for sample in data:
        validate(sample, before)
    check([r[:2] for r in data[0]["rows"]] == [r[:2] for r in data[1]["rows"]], "Different photo metadata")
    digests = [sha(p.read_bytes()) for p in (a,b)]
    same = digests[0] == digests[1]
    reports = [results(item, before) for item in data[:1 if same else 2]]
    return dict(schema=1, plan=PLAN, revision=REV, records=digests, identical=same, passes=reports)


if __name__ == "__main__":
    parser = ArgumentParser(description=__doc__)
    parser.add_argument("--input", type=Path, nargs=2)
    parser.add_argument("--write", type=Path)
    args = parser.parse_args()
    paths = args.input or [FILES[0], FILES[1] if FILES[1].exists() else FILES[0]]
    result = compare(*paths)
    raw = prior.byte_string(result)
    if args.write:
        check(args.input and not paths[0].samefile(paths[1]), "Use two independent files")
        with args.write.open("xb") as out:
            out.write(raw)
    else:
        check(raw == RELEASE.read_bytes(), "Different published results")
    for report in result["passes"]:
        print(report["calls"], report["groups"]["all"]["comparisons"]["cd-ch"])
    print("identical", result["identical"], sha(raw))
