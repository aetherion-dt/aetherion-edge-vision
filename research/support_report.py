"""Validate the released score diagnostic without loading images or models.

--write combines two local replays for every camera and detector. --compare
requires those same local files. Only totals and digests are exported. The
original records can be reconstructed from the shared fields and checked
against both run digests. An unchanged digest is not evidence of accuracy.
"""
import argparse
import math
import re
import sys

if __name__ == "__main__" and sys.version_info < (3, 10):
    sys.exit("This study imports Python 3.10+ type hints. Try python3.12 -S research/support_report.py")

if __package__:
    from . import support_cases as cases
else:
    import support_cases as cases

run, data, report = cases.run, cases.data, cases.report
stats, src, check = run.stats, run.src, run.check
keys, summed, natural = report.keys, report.summed, report.natural
CAMERAS, MODELS = src.CAMS, data.MODELS
CAPS, CUTS = stats.CAPS, stats.CUTS
VARIANTS = stats.METHODS[1:]
COMMON = ("schema", "code", "plan", "node", "python", "environment")
FILE = data.ROOT/"outputs"/"tiles-support.json"
EXAMPLES = "6dad19f465679be099b1696db56f5ae8cbb14d4201b68d1fe57bcfa6b0f39ce0"
PUBLISHED = "608679b8373b5352bac1f8b65246dc04ce1da04815f4c0963f53da2e9f5b9b89"


def digest(d):
    return data.digest(data.encode(d))


def hexadecimal(text):
    return type(text) is str and re.fullmatch("[0-9a-f]{64}", text) is not None


def counts(row, fields):
    keys(row, fields)
    check(all(natural(x) for x in row.values()), "Invalid counts")


def score_tallies(row, frames, n):
    counts(row, stats.tallies([]))
    boxes, both = row["boxes"], row["both"]
    check(row["frames"] == frames and boxes <= n*frames and
          both <= min(row["zero"], row["above"]) and
          row["above"]+row["zero"]-both <= boxes and row["beyond"] <= boxes,
          "Invalid peak diagnostics")
    for key in ("above", "zero"):
        k = row[key+"Frames"]
        check(k <= frames and k <= row[key] <= k*n, "Invalid number of affected frames")


def order(row, frames, n, original):
    fields = ["frames", "F3Out"]
    for v in VARIANTS:
        fields.extend(v+x for x in ("Out", "Lead", "Set", "Order", "Added", "Removed"))
    counts(row, fields)
    check(row["frames"] == frames and row["F3Out"] == original, "Output total")
    for v in VARIANTS:
        lead, changed, different, added, lost, out = (
            row[v+key] for key in ("Lead", "Set", "Order", "Added", "Removed", "Out"))
        check(max(lead, changed) <= different <= frames and
              changed <= lost <= changed*n and added <= lost and
              out == original+added-lost and
              (v == "omit" or out == original), "Inconsistent rank changes")


def labels(row, n=None):
    fields = ["ref", "F3"]
    for v in VARIANTS:
        fields.extend(v+x for x in ("", "Gain", "Loss"))
    counts(row, fields)
    ref, base = row["ref"], row["F3"]
    check(base <= ref and (n is None or n == ref), "Incorrect reference count")
    for k in VARIANTS:
        gain, lost, hit = (row[k+x] for x in ("Gain", "Loss", ""))
        check(lost <= base and gain <= ref-base and hit == base+gain-lost,
              "Gain/loss decomposition")


def sums(table, key, cells):
    check(summed([table[name] for name in cells]) == table[key], "Different group totals")


def primary_block(table, prefix, frames):
    for k in ("F2", "F3"):
        score_tallies(table[prefix+k], frames, 12)
    order(table[prefix+"order"], frames, 12, table[prefix+"F3"]["boxes"])
    labels(table[prefix+"labels"])
    for k in stats.METHODS:
        check(table[prefix+"labels"][k] <= table[prefix+"order"][k+"Out"], "More hits than boxes")


def validate_table(item, seconds, nrefs, prior=None):
    keys(item, ("seconds", "counts", "peak"))
    check(type(item["seconds"]) is int and seconds == item["seconds"], "Different frame counts")
    peak, table = item["peak"], item["counts"]
    keys(peak, (*stats.LEVELS, *VARIANTS))
    check(all(type(v) in (float, int) and math.isfinite(v) and v >= 0 for v in peak.values()) and
          peak["floor"] <= peak["aligned"] <= 1+1e-12 and
          max(peak["aligned"], peak["omit"]) <= peak["F3"], "Invalid score maximum")
    blocks = range((seconds+29)//30)
    parts = {"F2": "F2/12", "F3": "F3/12", "labels": "12/50", "order": "order/12"}
    fields = ["small", "rest"]
    fields.extend(f"{cap}/{cut}" for cap in CAPS for cut in CUTS)
    fields.extend(f"{k}/{cap}" for k in stats.LEVELS for cap in (*CAPS, "all"))
    fields.extend(f"order/{cap}" for cap in CAPS)
    fields.extend(f"b{i}/{k}" for i in blocks for k in parts)
    keys(table, fields)
    for k in stats.LEVELS:
        previous = None
        for limit in (*CAPS, "all"):
            row = table[f"{k}/{limit}"]
            score_tallies(row, seconds, 500 if limit == "all" else limit)
            check((row["above"] > 0) == (peak[k] > 1) and
                  (row["boxes"] > 0) == (peak[k] > 0), "Peak disagrees with counts")
            if previous is not None:
                check(all(row[a] >= previous[a] for a in row) and
                      previous["aboveFrames"] == row["aboveFrames"], "Nested caps disagree")
            previous = row
    for cap in CAPS:
        change = table[f"order/{cap}"]
        order(change, seconds, cap, table[f"F3/{cap}"]["boxes"])
        for v in VARIANTS:
            check(change[v+"Lead"] == table["order/12"][v+"Lead"], "Leader varies with cap")
        for cut in CUTS:
            name = f"{cap}/{cut}"
            hits = table[name]
            labels(hits, nrefs)
            for method in stats.METHODS:
                check(hits[method] <= change[method+"Out"], "Too many matches")
                if cap != 4:
                    earlier = CAPS[CAPS.index(cap)-1]
                    check(table[f"{earlier}/{cut}"][method] <= hits[method],
                          "Extending a prefix lost a match")
            if prior:
                row = prior["cells"][name]
                check(hits["ref"] == row["ref"] and hits["F3"] == row["F3"] and
                      all(row[k+"Out"] == table[f"{k}/{cap}"]["boxes"] for k in stats.LEVELS),
                      "Differs from published baseline")
    for part in ("small", "rest"):
        labels(table[part])
    sums(table, "12/50", ("small", "rest"))
    for i in blocks:
        primary_block(table, f"b{i}/", min(30, seconds-30*i))
    for part, key in parts.items():
        sums(table, key, (f"b{i}/{part}" for i in blocks))
    if prior:
        for src_key, name in [(f"b{i}", f"b{i}/labels") for i in blocks]+[("small", "small")]:
            check(all(table[name][x] == prior["groups"][src_key][x] for x in ("ref", "F3")),
                  "Published subgroup changed")


def validate_source(cam, row):
    hashes = ("times", "pixels", "geometry", "video")
    keys(row, (*hashes, "originalRows", "distinctRows", "included", "maxOffsetUs", "seconds"))
    check(all(hexadecimal(row[k]) if k in hashes else natural(row[k]) for k in row),
          "Invalid video evidence")
    check(240 <= row["seconds"] <= 300 and row["maxOffsetUs"] <= 50_000 and
          row["originalRows"] >= row["distinctRows"] >= row["included"] > 0, "Input summary")
    if cam in data.CAMERAS:
        file = data.plan()["data"]["streams"][cam]
        check(row["video"] == file["video"]["sha256"] and row["seconds"] == 300 and
              row["originalRows"] == file["rawPersonRows1Hz"] and row["maxOffsetUs"] == 0,
              "MEVA evidence")
    elif src.GROUP[cam] == "campus2":
        key = cam.split("C")[1]
        check(row["video"] == src.old.pinned()["videos"][key]["sha256"], "Campus video")
    else:
        check(row["originalRows"] == {"F1C1": 33, "F1C2": 46, "F1C12": 35}[cam], "Candidate selection")


def validate_anchor(item, model, frames, examples):
    """Rebuild all altered rankings on the single exposed frame from public peaks."""
    frame = frames["frames"]["G424"]
    trace = examples["cases"]["G424"][model]
    n = len(frame["boxes"])
    validate_table(item, 1, n)
    scored = [stats.scores(t) for t in trace]
    ranked, ids = {}, {}
    counts_ = item["counts"]
    for key in stats.METHODS:
        order_ = sorted((i for i, s in enumerate(scored) if s[key] is not None),
                        key=lambda i: (-scored[i][key], i))[:24]
        ids[key] = order_
        ranked[key] = [[scored[i][key], *trace[i]["row"][1:]] for i in order_]
        check(item["peak"][key] == ranked[key][0][0], "Different example score")
    refs = [data.Reference(tuple(b), False, None) for b in frame["boxes"]]
    for cap in CAPS:
        check(counts_[f"order/{cap}"] == stats.switch(ids, cap) and
              counts_[f"F3/{cap}"] == stats.tallies(trace[:cap]), "Different example order")
        for cut in CUTS:
            check(counts_[f"{cap}/{cut}"] == stats.matches(refs, ranked, cap, cut),
                  "Different example matches")
    check(counts_["F3/all"] == stats.tallies(trace), "Missing peak")
    if model == "scale":
        check(item["peak"]["F3"] == src.campus.design()["trigger"]["rankScore"], "Trigger changed")


def assemble():
    result = {"sources": {}, "results": {}, "examples": EXAMPLES}
    for model in MODELS:
        result["results"][model] = {}
        for cam in CAMERAS:
            runs = [report.read(run.filename(which, cam, model)) for which in ("first", "second")]
            first = runs[0]
            check(first == runs[1], "Independent trials differ")
            for k in COMMON:
                check(result.setdefault(k, first[k]) == first[k], "Incompatible runtime or code")
            check(result["sources"].setdefault(cam, first["source"]) == first["source"],
                  "Different pixels, times or labels")
            record = {k: first[k] for k in ("table", "proof", "trigger")}
            record["runs"] = [digest(r) for r in runs]
            result["results"][model][cam] = record
    verify(result)
    return result


def verify(doc):
    keys(doc, (*COMMON, "examples", "sources", "results"))
    check(doc["schema"] == 1 and doc["plan"] == run.plan and doc["code"] == run.pins() and
          doc["environment"] == report.trial.PACKAGES, "Different configuration")
    check(re.fullmatch(r"v\d+\.\d+\.\d+", doc["node"]) and
          re.fullmatch(r"3\.12\.\d+", doc["python"]), "Runtime format")
    prior = report.read(report.REPORT)
    frames, examples = report.read(cases.demo.TABLE), report.read(cases.FILE)
    cases.verify(examples)
    check(doc["examples"] == digest(examples) == EXAMPLES and digest(prior) == report.PUBLISHED and
          digest(frames) == examples["examples"], "Incorrect prior result")
    keys(doc["sources"], CAMERAS)
    keys(doc["results"], MODELS)
    common = {k: doc[k] for k in COMMON}
    for cam, sample in doc["sources"].items():
        validate_source(cam, sample)
        seconds = sample["seconds"]
        for model in MODELS:
            keys(doc["results"][model], CAMERAS)
            r = doc["results"][model][cam]
            keys(r, ("runs", "table", "proof", "trigger"))
            proof = r["proof"]
            keys(proof, ("calls", "candidates", "outputs", "count", "verified"))
            check(all(natural(proof[k]) for k in ("calls", "verified", "count")) and
                  proof["calls"] == 5*seconds and 0 < proof["count"] <= proof["calls"]*8400 and
                  (0 < proof["verified"] <= proof["calls"]*300 if model == "scale" else proof["verified"] == 0)
                  and all(hexadecimal(proof[k]) for k in ("outputs", "candidates")), "Inference evidence")
            baseline = prior["results"][model][cam]["coverage"] if cam in data.CAMERAS else None
            validate_table(r["table"], seconds, sample["included"], baseline)
            if cam == "G424":
                validate_anchor(r["trigger"], model, frames, examples)
            else:
                check(r["trigger"] is None, "Only a single example was requested")
            record = dict(common, model=model, camera=cam, source=sample, table=r["table"],
                          trigger=r["trigger"], proof=proof)
            check(r["runs"] == [digest(record)]*2, "Run hashes do not reproduce")


def summary(doc, model, cameras, cap=12, cut=50):
    check(cameras and len(set(cameras)) == len(cameras) and all(k in CAMERAS for k in cameras),
          "Unknown camera or double count")
    groups = {src.GROUP[k] for k in cameras}
    check("meva" not in groups or len(groups) == 1, "Keep the datasets separate")
    check(model in MODELS and cap in CAPS and cut in CUTS, "Unknown settings")
    tables = [doc["results"][model][cam]["table"] for cam in cameras]
    names = [f"F2/{cap}", f"F3/{cap}", f"order/{cap}", f"{cap}/{cut}"]
    return {n: summed(t["counts"][n] for t in tables) for n in names}


def export_csv(doc, stream):
    """Wide counts. Repeated camera totals across cuts are not extra samples."""
    import csv
    csv_out = csv.writer(stream, lineterminator="\n")
    csv_out.writerow(("cohort", "camera", "model", "limit", "iou", "variant", "seconds",
                      "f3_boxes", "f3_above_frames", "f3_above_boxes", "f3_zero", "f3_both",
                      "f3_above_input", "f3_max", "f2_boxes", "f2_above_boxes", "f2_max",
                      "references", "before", "after", "gained", "lost", "leader_frames",
                      "membership_frames", "output_count", "variant_max"))
    for model in MODELS:
        for cam in CAMERAS:
            tab = doc["results"][model][cam]["table"]
            peak, table = tab["peak"], tab["counts"]
            for cap in CAPS:
                a, b, order_ = (table[f"{k}/{cap}"] for k in ("F3", "F2", "order"))
                for cut in CUTS:
                    hit = table[f"{cap}/{cut}"]
                    for v in VARIANTS:
                        csv_out.writerow((src.GROUP[cam], cam, model, cap, f"{cut/100:.2f}", v,
                                          tab["seconds"], a["boxes"], a["aboveFrames"], a["above"],
                                          a["zero"], a["both"], a["beyond"], peak["F3"],
                                          b["boxes"], b["above"], peak["F2"], hit["ref"], hit["F3"],
                                          hit[v], hit[v+"Gain"], hit[v+"Loss"], order_[v+"Lead"],
                                          order_[v+"Set"], order_[v+"Out"], peak[v]))


def compare(reference, replay):
    """Check the run digests as recorded, then compare all substantive fields."""
    verify(reference)
    verify(replay)
    if reference == replay:
        return True

    def measured(d):
        records = {name: {cam: {k: v for k, v in record.items() if k != "runs"}
                          for cam, record in cameras.items()}
                   for name, cameras in d["results"].items()}
        return dict({k: v for k, v in d.items() if k not in {"node", "python", "results"}},
                    results=records)

    check(measured(reference) == measured(replay), "Private reruns differ")
    return False


def main():
    p = argparse.ArgumentParser(description=__doc__)
    combined = p.add_mutually_exclusive_group()
    combined.add_argument("--write", action="store_true", help="combine both private runs once")
    combined.add_argument("--compare", action="store_true", help="compare with private runs")
    p.add_argument("--csv", action="store_true", help="print one row per camera and setting")
    args = p.parse_args()
    sys.addaudithook(report.trial.reject)
    if args.write:
        packed = data.encode(assemble())
        check(len(packed) < 200_000 and (not PUBLISHED or data.digest(packed) == PUBLISHED),
              "Check output size or digest")
        with FILE.open("xb") as f:
            f.write(packed)
    doc = report.read(FILE)
    verify(doc)
    check(not PUBLISHED or digest(doc) == PUBLISHED, "Report changed")
    if args.compare:
        replay = assemble()
        if not compare(doc, replay):
            print("Version strings and corresponding run digests differ. Code, inputs, packages,",
                  "candidate and output digests, counts and maxima match.", file=sys.stderr)
    if args.csv:
        export_csv(doc, sys.stdout)
        return
    print("Detector group frames affected above boxes zero both refs original aligned gained lost")
    for model in MODELS:
        for row in src.campus.design()["inputs"]["sources"]:
            totals = summary(doc, model, row["views"])
            a, b = totals["F3/12"], totals["12/50"]
            print(model, row["id"], *(a[k] for k in ("frames", "aboveFrames", "above", "boxes", "zero", "both")),
                  *(b[k] for k in ("ref", "F3", "aligned", "alignedGain", "alignedLoss")))
    print("Verified", digest(doc))


if __name__ == "__main__":
    main()
