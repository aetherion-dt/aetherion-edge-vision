"""Validate the nine-scene pilot without loading pictures or model weights."""
import argparse
import json
import re
from statistics import median
import sys

if __package__:
    from . import site_trial as trial, verify_aerial as baseline
else:
    import site_trial as trial
    import verify_aerial as baseline

source, check, local, sha, ROOT = trial.source, trial.check, trial.local, trial.sha, trial.ROOT
keys, length, natural = baseline.keys, baseline.length, baseline.natural
CHOICE = "78c49c99709a7fdf966a0ec8df60f3b65d10b6e0f7f3274215690b844d9e95d0"
INPUTS = "c303198351e31bb4a51689988ec41f47aa2d500e50acece4595f777fac5e861d"
RAW = ROOT/"research/site-trial-runs.json"
REPORT = ROOT/"outputs/site-trial.json"


def counts(values, n):
    check(all(natural(x) for x in length(values, n)), "Invalid counts")
    return values


def metadata():
    check(sha(source.CHOICE.read_bytes()) == CHOICE and sha(source.PINS.read_bytes()) == INPUTS,
          "Input manifest has changed")
    check(sha((ROOT/"research/aerial-plan.json").read_bytes()) == baseline.PRESPEC,
          "The overhead plan has changed")
    design = source.frozen()
    images = json.loads(source.PINS.read_bytes())
    keys(images, "schema planSHA256 selectionSHA256 images")
    check(images["schema"] == 1 and images["selectionSHA256"] == CHOICE and
          images["planSHA256"] == source.PLAN_SHA, "Different pilot")
    items = length(design["examples"], 9)
    check(sum(r["candidates"] for r in items) == 178 and sum(r["small"] for r in items) == 21 and
          sum(r["references"] for r in items) == 30 and len({r["scene"] for r in items}) == 9,
          "Different denominator")
    for row in length(images["images"], 9):
        keys(row, "sha256 width height")
        check(re.fullmatch("[0-9a-f]{64}", row["sha256"]) and
              all(natural(row[k]) and 100 <= row[k] <= 8192 for k in ("width", "height")),
              "Invalid image record")
    check(len({row["sha256"] for row in images["images"]}) == 9, "Repeated image")
    return items


def verify_signal(data, refs):
    keys(data, "groups candidates unassigned")
    active, extra = counts(data["candidates"], 2), counts(data["unassigned"], 2)
    small, all_ = length(data["groups"], 2)
    for row, n in zip((small, all_), refs, strict=True):
        check(sum(counts(row, 4)) == n, "Every reference needs one of four states")
    check(all(a <= b for a, b in zip(small, all_)), "Small state outside full counts")
    check(active == [all_[k]+all_[2]+extra[k] for k in range(2)], "Unassigned signals differ")
    return [*extra]+[row[i]+row[2] for row in (small, all_) for i in (0, 1)]


def verify_person(data, refs, base, half):
    keys(data, "groups candidates unverified")
    small, all_ = length(data["groups"], 2)
    check(natural(data["candidates"]) and natural(data["unverified"]) and
          all_[0]+data["unverified"] == data["candidates"], "Unpaired detections differ")
    for i, (row, size) in enumerate(zip((small, all_), refs, strict=True)):
        hit, plus, minus, gain, loss = counts(row, 5)
        check(hit <= size, "Too many matched person boxes")
        for previous, add, remove in [(base, plus, minus), (half, gain, loss)]:
            before = previous["groups"][i][0]
            check(hit-before == add-remove and add <= hit and remove <= before and
                  before+add <= size and hit+remove <= size, "Nonconserving match changes")
    check(all(a <= b and b-a <= refs[1]-refs[0] for a, b in zip(small, all_)),
          "Invalid subset changes")
    return [small[0], all_[0], data["unverified"]]


def verify_sample(sample, i, record, gear):
    keys(sample, "scene durationUS counts")
    check(type(sample["scene"]) is int and sample["scene"] == i, "Wrong scene")
    for row in length(sample["durationUS"], 4):
        check(all(0 < t < 1_000_000_000 for t in counts(row, 3)), "Missing timing")
    refs = [record["small"], record["references"]]
    matrix = length(sample["counts"], 4)
    for layout, rows in enumerate(matrix):
        previous = None
        for k, data in enumerate(length(rows, 4)):
            if gear:
                current = verify_signal(data, refs)
            else:
                current = verify_person(data, refs, matrix[0][k], matrix[1][k])
                if layout < 2:
                    for group in data["groups"]:
                        check(group[layout*2+1:layout*2+3] == [0, 0], "Layout changed itself")
            if previous is not None:
                check(all(a >= b for a, b in zip(previous, current)), "Nonmonotonic matching")
            previous = current


def validate(raw, items):
    keys(raw, "schema versions sourceSHA256 inputsSHA256 layouts thresholds repeats warmupCalls "
              "person signals groups runs")
    check(raw["schema"] == 1 and raw["repeats"] == 3 and raw["warmupCalls"] == 2 and
          all(type(raw[k]) is int for k in ("schema", "repeats", "warmupCalls")), "Changed repeats")
    baseline.runtime(raw["versions"])
    check(raw["sourceSHA256"] == trial.signatures() and raw["inputsSHA256"] == INPUTS,
          "Source revision or model specification changed")
    check(raw["layouts"] == trial.VIEWS and raw["thresholds"] == trial.CUTS and
          raw["person"] == list(trial.PERSON) and raw["signals"] == list(trial.SIGNALS) and
          raw["groups"] == list(trial.GROUPS), "Different layout or columns")
    for series, spec in zip(length(raw["runs"], 5), trial.models(), strict=True):
        keys(series, "model sha256 scenes")
        check(series["model"] == spec["id"] and series["sha256"] == spec["sha256"],
              "Unexpected model")
        for i, (row, info) in enumerate(zip(length(series["scenes"], 9), items, strict=True), 1):
            verify_sample(row, i, info, spec["id"] in trial.EQUIPMENT)


def pool(series, i, k, g, items):
    equipment = series["model"] in trial.EQUIPMENT
    cols = trial.SIGNALS if equipment else trial.PERSON
    cells = [row["counts"][i][k] for row in series["scenes"]]
    group = [cell["groups"][g] for cell in cells]
    sizes = [r["small" if g == 0 else "references"] for r in items]
    times = [val for item in series["scenes"] for val in item["durationUS"][i]]
    total = dict(zip(cols, [sum(values) for values in zip(*group)]))
    if equipment:
        for name in ("candidates", "unassigned"):
            total[name] = [sum(v[name][j] for v in cells) for j in (0, 1)]
        check(sum(total[v] for v in cols) == sum(sizes), "Helmet states do not add up")
    else:
        for name in ("candidates", "unverified"):
            total[name] = sum(v[name] for v in cells)
    return dict(model=series["model"], layout=trial.VIEWS[i], cut=trial.CUTS[k],
                subset=trial.GROUPS[g], references=sum(sizes), medianUS=median(times),
                perScene=group, **total)


def derive(path=RAW):
    items = metadata()
    data = local.raw_file(path, 1000000)
    raw = json.loads(data)
    validate(raw, items)
    rows = [pool(model, i, k, g, items) for model in raw["runs"] for i in range(4)
            for k in range(4) for g in range(2)]
    calls = [a["calls"] for a in local.PLAN["layouts"]]
    check(len(rows) == 160 and calls == [1, 2, 2, 9], "Wrong number of pilot cells")
    return dict(schema=1, doi="10.5281/zenodo.14884208", version="v2", license="CC BY-SA 4.0",
                measurements=sum(calls)*5*9*3, warmups=10, versions=raw["versions"],
                planSHA256=source.PLAN_SHA, selectionSHA256=CHOICE, inputsSHA256=INPUTS, runsSHA256=sha(data),
                views=trial.VIEWS, costs=calls, thresholds=trial.CUTS, signals=trial.SIGNALS,
                person=trial.PERSON, models=[dict(id=m["id"], name=m["name"]) for m in trial.models()],
                scenes=[{k: x[k] for k in ("scene", "place", "frame", "small", "references")}
                        for x in items], rows=rows)


def encoded(data):
    return (json.dumps(data, allow_nan=False, separators=(",", ":"))+"\n").encode()


def main():
    cli = argparse.ArgumentParser(description=__doc__)
    cli.add_argument("--run", metavar="NAME")
    name = cli.parse_args().run
    if name:
        folder = local.workspace(name)
        result = derive(folder/"runs.json")
        local.save(folder/"study.json", encoded(result))
    else:
        result = derive()
        check(encoded(result) == REPORT.read_bytes(), "Changed calculation")
    print("Verified 160 cells,", result["measurements"], "timed model calls")
    for row in result["rows"]:
        if row["subset"] != "small" or row["cut"] != .35:
            continue
        fields = trial.SIGNALS if row["model"] in trial.EQUIPMENT else ["matched"]
        print(row["model"], row["layout"], [row[k] for k in fields])


if __name__ == "__main__":
    try:
        main()
    except (OSError, TypeError, ValueError, KeyError, IndexError) as exc:
        sys.exit(str(exc))
