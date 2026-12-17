"""Independently reconcile both passes of a masked-frame tracking study.

With no arguments, use only the published counts and Python standard library.
--collect A B OUT compares two fresh sets of four files under work/. It creates a
new private folder, never replacing the published study. No media or downloads.
"""
import argparse
import json
from pathlib import Path
import re

if __package__:
    from . import bands_inputs as data, bands_methods as methods, bands_score as score, bands_trial
else:
    import bands_inputs as data, bands_methods as methods, bands_score as score, bands_trial

ROOT, check = data.ROOT, data.check
TRACE = ROOT / "research/bands-runs.json"
PUBLIC = ROOT / "outputs/bands-study.json"
ORDER = [(c, m) for c in data.CAMERAS for m in ("scale", "vehicle")]


def encode(d):
    return (json.dumps(d, ensure_ascii=False, allow_nan=False, separators=(",", ":"))+"\n").encode()


def unique(items):
    check(len(dict(items)) == len(items), "Duplicate object key")
    return dict(items)


def read(p):
    check(p.is_file() and p == p.resolve(), "Missing or redirected file")
    raw = p.read_bytes()
    d = json.loads(raw, object_pairs_hook=unique)
    check(raw == encode(d), "Unexpected count encoding")
    return d


def keys(d, expected):
    check(type(d) is dict and set(d) == set(expected), "Unexpected fields")


def counts(row, n):
    check(type(row) is list and len(row) == n and all(type(v) is int and v >= 0 for v in row),
          "Invalid count")
    return row


def summarize(totals, matrix, blocks):
    # Rows are OC-SORT, columns are ARC-SORT. Exactly the same pair set.
    left, right = totals["mask3"]["oc"], totals["mask3"]["arc"]
    check(type(matrix) is list and len(matrix) == 6 and
          [sum(counts(row, 6)) for row in matrix] == left and
          [sum(col) for col in zip(*matrix)] == right and
          left[0] == right[0] == matrix[0][0], "Nonconserving transitions")
    shared = matrix[5][5]
    gain, loss = right[5]-shared, left[5]-shared
    delta = gain-loss
    check(type(blocks) is dict and 2 <= len(blocks) <= 12, "Wrong block count")
    omitted = []
    for key, values in blocks.items():
        n, a, b, won = counts(values, 4)
        check(key in {str(i) for i in range(12)} and n > 0 and
              0 <= b-won <= min(a, b) and a+won <= n, "Invalid block")
        omitted.append(delta-(b-a))
    check([sum(x) for x in zip(*blocks.values())] == [sum(left), left[5], right[5], gain],
          "Block totals differ")
    # Retrospective diagnostic, distinct from the primary, all-pairs contrast.
    common = sum(sum(row[2:]) for row in matrix[2:])
    joint = dict(eligible=common, oc=sum(matrix[5][2:]), arc=sum(row[5] for row in matrix[2:]),
                 gainedFromWithheld=matrix[1][5], lostToWithheld=matrix[5][1])
    return dict(references=sum(left), paired=sum(left)-left[0], oc=left[5], arc=right[5],
                both=shared, gain=gain, loss=loss, delta=delta, other=[left[3], right[3]],
                uncertain=[left[4], right[4]], omitOneBlock=[min(omitted), max(omitted)],
                postHocBothStarted=joint)


def validate(row, geom):
    keys(row, ("groups", "paired", "primary", "blocks", "windows"))
    groups = row["groups"]
    check(row["windows"] == geom["windows"], "Changed number of windows")
    keys(groups, data.STRATA)
    for stratum, group in groups.items():
        n = geom[stratum if stratum != "all" else "pairs"]
        keys(group, data.RULES)
        missing = group["clear6"]["oc"][0]
        for setting, table in group.items():
            keys(table, data.METHODS)
            for name, values in table.items():
                check(sum(counts(values, 6)) == n and values[0] == missing, "Eligibility drift")
                check(all(x <= y for x, y in zip(values, groups["all"][setting][name])),
                      "Stratum outside population")
                if setting == "clear1" and name == "local":
                    check(not sum(values[3:]), "Missed local timeout")
        for baseline, covered in (("clear6", "mask6"), ("clear3", "mask3"), ("clear2", "mask2"),
                                  ("clock3", "clockMask3")):
            for name in data.METHODS:
                check(group[baseline][name][:2] == group[covered][name][:2], "Future mask leakage")
        for a, b in (("clear3", "clock3"), ("mask3", "clockMask3")):
            check(group[a]["local"] == group[b]["local"], "Local clock changed")
    keys(row["paired"], [f"{a}-{b}" for a, b in score.SWAPS])
    totals = groups["all"]
    for a, b in score.SWAPS:
        table = row["paired"][f"{a}-{b}"]
        keys(table, data.METHODS)
        for method, values in table.items():
            gain, loss = counts(values, 2)
            first, second = totals[a][method], totals[b][method]
            check(first[5]-loss == second[5]-gain >= 0 and first[5]+gain <= sum(first[1:]),
                  "Impossible gain/loss")
            if method == "local" and b.startswith("clock"):
                check(gain+loss == 0, "Local control disagreement")
    return summarize(totals, row["primary"], row["blocks"])


def derive(records):
    design = data.protocol()
    check(type(records) is list and len(records) == len(ORDER), "Incomplete series")
    views, images, boxes = {}, {}, set()
    for rec, (camera, model) in zip(records, ORDER):
        keys(rec, ("schema camera model illustrativeStart plan source system machine python packages "
                   "tools weights frames masks crops imagesSHA256 boxesSHA256 counts").split())
        check(rec["schema"] == 1 and (rec["camera"], rec["model"]) == (camera, model) and
              rec["illustrativeStart"] == 219 and rec["plan"] == data.PIN and
              rec["source"] == bands_trial.digests() and rec["packages"] == methods.VERSIONS,
              "Check sources or run configuration")
        for k in ("system", "machine", "python", "tools"):
            check(rec[k] == records[0][k], "Inconsistent environment")
        keys(rec["tools"], ("ffmpeg", "node"))
        weights, = [v["sha256"] for v in data.local.PLAN["models"] if v["id"] == model]
        geom = design["sample"]["geom"][str(camera)]
        check(rec["weights"] == weights and rec["frames"] == geom["frames"]
              and rec["masks"] == geom["windows"]*5 and
              rec["crops"] == (rec["frames"]+rec["masks"])*4, "Unexpected detector inputs")
        for field in ("imagesSHA256", "boxesSHA256"):
            check(re.fullmatch("[0-9a-f]{64}", rec[field]), "Missing fingerprint")
        check(rec["imagesSHA256"] == images.setdefault(camera, rec["imagesSHA256"])
              and rec["boxesSHA256"] not in boxes, "Image/box digest conflict")
        boxes.add(rec["boxesSHA256"])
        summary = validate(rec["counts"], geom)
        view = views.setdefault(str(camera), dict(geometry=geom, models={}))
        view["models"][model] = dict(primary=summary, groups=rec["counts"]["groups"],
                                     paired=rec["counts"]["paired"], transitions=rec["counts"]["primary"])
    check(len(set(images.values())) == 2, "Cameras collapsed")
    return dict(schema=1, stage="known-session", plan=data.PIN,
                raw=data.sha(encode(records)), cameras=views, outcomes=data.OUTCOMES,
                conditions=list(data.RULES), methods=data.METHODS, start=records[0]["illustrativeStart"],
                frames=sum(r["frames"] for r in records if r["model"] == "scale"),
                masks=sum(x["masks"] for x in records if x["model"] == "scale"),
                crops=sum(x["crops"] for x in records))


def collect(first, second, out):
    check(first != second, "Two different runs are required")
    records = []
    for camera, model in ORDER:
        paths = [data.local.workspace(f"{base}-{camera}-{model}")/"counts.json"
                 for base in (first, second)]
        a, b = [read(p) for p in paths]
        check(not paths[0].samefile(paths[1]) and encode(a) == encode(b), "Replay mismatch")
        records.append(a)
    report = derive(records)
    folder = data.local.workspace(out, create=True)
    for name, d in ((TRACE.name, records), (PUBLIC.name, report)):
        data.local.save(folder / name, encode(d))
    return report


def verify():
    report = derive(read(TRACE))
    check(encode(report) == PUBLIC.read_bytes(), "Published study changed")
    return report


if __name__ == "__main__":
    parser = argparse.ArgumentParser(description=__doc__)
    parser.add_argument("--collect", nargs=3, metavar=("A", "B", "OUT"))
    args = parser.parse_args()
    result = collect(*args.collect) if args.collect else verify()
    for key, view in result["cameras"].items():
        print(key, view["models"]["scale"]["primary"])
