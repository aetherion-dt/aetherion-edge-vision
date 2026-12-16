"""Verify one-second tracking counts offline. No source video, model or ID required."""
import argparse
from fractions import Fraction
import json
import re
import sys

if __package__:
    from . import second_trial as run
else:
    import second_trial as run

ROOT, check, local, sha = run.ROOT, run.check, run.local, run.sha
RAW = ROOT/"research/one-second-runs.json"
REPORT = ROOT/"outputs/one-second.json"
ELIGIBLE = {17: [3,3,3,3,3,2,1,2,2,2,2,2,2,2], 24: [2,2,2,2,2,3,2,3,2,3,1,1,2,2]}


def keys(o, names):
    check(type(o) is dict and set(o) == set(names.split()), "Unexpected record fields")


def length(xs, n):
    check(type(xs) is list and len(xs) == n, "Unexpected sequence length")
    return xs


def safe_integer(x):
    return type(x) is int and abs(x) < 2**53


def valid_for_window(counts, reference):
    """The two endpoint assignments do not depend on the tracker or omitted middle."""
    n = None
    for omitted, methods in enumerate(length(counts, 5)):
        for policy, cell in enumerate(length(methods, 5)):
            check(all(safe_integer(x) and 0 <= x <= reference for x in length(cell, 6)),
                  "Out-of-range association count")
            total, paired, same, elsewhere, unresolved, held = cell
            if n is None:
                n = paired
            check(total == reference and paired == n and paired == same+elsewhere+unresolved,
                  "Changing denominator or inconsistent outcomes")
            check(held <= unresolved and (policy == 4 or held == 0), "Unexpected withholding")
            if omitted == 4 or omitted == 3 and policy < 3 or omitted >= 1 and policy == 0:
                check(same+elsewhere == 0, "Link survived a mandatory reset")
            if policy == 4:
                forward, cross = methods[3][2:4]
                check(same <= forward and elsewhere <= cross and
                      (forward-same)+(cross-elsewhere) <= held, "Impossible reverse check")


def clock(record, meta):
    stamps = length(record["timing"], run.TICKS)
    hashes = length(record["bgrSHA256"], run.TICKS)
    timebase = Fraction(meta["timeBase"])
    for j, row in enumerate(stamps):
        index, t, err = length(row, 3)
        check(all(safe_integer(x) for x in row) and 0 <= index < meta["frameCount"],
              "Invalid frame")
        if j:
            check(index > stamps[j-1][0] and t > stamps[j-1][1], "Reordered frame")
        elapsed = (t-meta["firstPTS"])*timebase-Fraction(900+j, 5)
        check(abs(elapsed) <= Fraction(1,20) and round(elapsed*1000000) == err,
              "Timestamp does not meet tolerance")
        check(type(hashes[j]) is str and re.fullmatch("[a-f0-9]{64}", hashes[j]), "Bad hash")
        if j % 5 == 0:
            pin = meta["frames"][j//5]
            check([pin[x] for x in ("index", "pts", "errorUS", "bgrSHA256")] == row+[hashes[j]],
                  "Endpoint differs from the two-view study")


def inspect(raw):
    keys(raw, "schema sourceSHA256 versions planSHA256 inputsSHA256 policies fields layouts models cameras")
    check(type(raw["schema"]) is int and raw["schema"] == 1 and raw["sourceSHA256"] == run.sources()
          and raw["planSHA256"] == run.EXPECTED and raw["inputsSHA256"] == sha(run.source.PINS.read_bytes()),
          "Source or protocol changed")
    keys(raw["versions"], "python system arch numpy opencv onnxruntime ffmpeg node")
    check(all(type(v) is str and re.fullmatch(r"[a-zA-Z0-9_.+-]{1,64}", v)
              for v in raw["versions"].values()), "Invalid runtime metadata")
    check(raw["fields"] == list(run.FIELDS) and raw["policies"] == list(run.POLICIES)
          and raw["layouts"] == list(run.VIEWS) and raw["models"] == list(run.MODELS), "Order differs")
    study = run.prereq()
    videos = run.source.pinned()["videos"]
    for c, camera in zip(run.CAMERAS, length(raw["cameras"], 2), strict=True):
        keys(camera, "camera timing bgrSHA256 reference series")
        check(type(camera["camera"]) is int and camera["camera"] == c and
              all(safe_integer(x) for x in length(camera["reference"],14)) and
              camera["reference"] == ELIGIBLE[c], "Eligibility or camera changed")
        clock(camera, videos[str(c)])
        for j, data in enumerate(length(camera["series"], 9)):
            keys(data, "model layout windows")
            mid, v = divmod(j, 3)
            check((data["model"],data["layout"]) == (run.MODELS[mid],run.VIEWS[v]),
                  "Detector or layout changed")
            inputs = [x["counts"][1]["small"] for x in study["frames"][mid]["samples"] if x["camera"] == c]
            hits = [sum(n for s,n in enumerate(mask) if s&(1<<v)) for mask in inputs]
            for pos, grid in enumerate(length(data["windows"], 14)):
                valid_for_window(grid, ELIGIBLE[c][pos])
                check(grid[0][0][1] <= min(hits[pos],hits[pos+1]), "More links than endpoint matches")


def build(raw, digest):
    inspect(raw)
    rows = []
    error = {}
    for cam in raw["cameras"]:
        error[str(cam["camera"])] = [e[2] for e in cam["timing"]]
        for seq in cam["series"]:
            for k in range(5):
                for i, policy in enumerate(run.POLICIES):
                    windows = [x[k][i] for x in seq["windows"]]
                    values = [sum(column) for column in zip(*windows)]
                    row = dict(camera=cam["camera"], model=seq["model"], layout=seq["layout"],
                               omit=k, gapMS=200*(1+k), policy=policy, windows=windows)
                    row.update(dict(zip(run.FIELDS,values)))
                    row["missing"] = row["reference"]-row["paired"]
                    check(row["reference"] == sum(ELIGIBLE[row["camera"]]), "Reference drift")
                    rows.append(row)
    check(len(rows) == 450, "Incomplete study")
    spec = json.loads(run.SPEC.read_bytes())
    return dict(schema=1, doi=spec["source"]["doi"], version="2.0.0", license="CC BY 4.0",
                primary=spec["primary"], versions=raw["versions"], runsSHA256=digest,
                inputsSHA256=raw["inputsSHA256"], planSHA256=raw["planSHA256"],
                models=[dict(id=m["id"], name=m["name"]) for m in local.PLAN["models"]],
                calls=run.TICKS*2*3*5, ticks=run.TICKS, frameErrorUS=error,
                policies=run.POLICIES, fields=run.FIELDS, layouts=run.VIEWS, rows=rows)


def derive(path=RAW):
    buf = local.raw_file(path, 2000000)
    return build(json.loads(buf), sha(buf))


def encoded(report):
    return (json.dumps(report, allow_nan=False, separators=(",", ":"))+"\n").encode()


def main():
    parser = argparse.ArgumentParser(description=__doc__)
    parser.add_argument("--run", metavar="NAME")
    name = parser.parse_args().run
    if name:
        folder = local.workspace(name)
        report = derive(folder/"links.json")
        local.save(folder/"continuity.json", encoded(report))
    else:
        report = derive()
        check(REPORT.read_bytes() == encoded(report), "Published tracking counts differ")
    print("Verified 450 settings, 6,300 window counts and 142 frame times")
    for row in report["rows"]:
        if (row["layout"],row["model"],row["omit"]) == ("squares","scale",3):
            print(row["camera"],row["policy"],[row[k] for k in run.FIELDS])


if __name__ == "__main__":
    try:
        main()
    except (OSError, AssertionError, ValueError, KeyError, TypeError, IndexError, ZeroDivisionError) as error:
        sys.exit(str(error))
