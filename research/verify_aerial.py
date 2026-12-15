"""Rebuild the parking comparison from public counts using the standard library.

The default also verifies the data embedded in parking.html. --run NAME
summarizes a local measurement without replacing any published result.
This is an arithmetic and provenance check. Only a rerun can verify inference.
"""
import argparse
import json
import re
import sys

if __package__:
    from . import aerial_inputs as source, aerial_metrics as metrics, aerial_trial as trial
else:
    import aerial_inputs as source
    import aerial_metrics as metrics
    import aerial_trial as trial

ROOT, PLAN, check = source.ROOT, source.PLAN, source.check
RUNS = ROOT/"research/aerial-runs.json"
REPORT = ROOT/"outputs/aerial-study.json"
PAGE = ROOT/"parking.html"
PRESPEC = "0075853369897105ba9535433838409071a4abc07e6b6fcecc5fb5c2ce6a8dd8"
INPUTS = "32b81c4fd99756e56ffa206718dc65ff7882b83c5e71e24acda367acc324862b"
PINNED = "670e816ac6d0e7c6d992801b402cc345edbceea401d0d9eb2f4b816592693a51"


def natural(value):
    return type(value) is int and value >= 0


def keys(row, fields):
    check(type(row) is dict and set(row) == set(fields.split()), "Unexpected fields")


def length(rows, n):
    check(type(rows) is list and len(rows) == n, "Wrong number of entries")
    return rows


def load_manifest():
    check(source.digest((ROOT/"research/aerial-plan.json").read_bytes()) == PRESPEC,
          "The frozen trial design changed")
    raw = source.PINS.read_bytes()
    check(source.digest(raw) == INPUTS, "The selected frames changed")
    manifest = json.loads(raw)
    check(manifest["planSHA256"] == PRESPEC and manifest["classes"] == metrics.CATEGORIES
          and manifest["doi"] == PLAN["source"]["doi"] and manifest["annotationFrames"] == 13755,
          "Mismatched release")
    by_series = length(manifest["frames"], 11)
    for i, f in enumerate(by_series, 1):
        keys(f, "series frame sha256 boxes acrossCenter maxEdgeDifferencePX")
        check(f["series"] == i and f["frame"] == 0 and 0 <= f["maxEdgeDifferencePX"] <= 1,
              "Wrong member or coordinate mismatch")
        check(re.fullmatch("[0-9a-f]{64}", f["sha256"]), "Invalid frame digest")
        for target, cross in zip(length(f["boxes"], 2), length(f["acrossCenter"], 2)):
            check(natural(target) and natural(cross) and target >= cross, "Invalid reference counts")
    check(len(set(f["sha256"] for f in by_series)) == 11, "Repeated frame")
    return manifest


def runtime(row):
    keys(row, "system arch python numpy opencv onnxruntime provider opencvThreads inferenceThreads")
    check(row["provider"] == "CPUExecutionProvider" and type(row["opencvThreads"]) is int
          and type(row["inferenceThreads"]) is int
          and row["opencvThreads"] == row["inferenceThreads"] == 1, "Unexpected CPU settings")
    for field in ["system", "arch", "python", "numpy", "opencv", "onnxruntime"]:
        check(re.fullmatch(r"[a-zA-Z0-9_.+-]{1,40}", row[field]), "Invalid runtime name")


def validate(raw, manifest):
    keys(raw, "schema sourceSHA256 inputsSHA256 versions warmupCalls repeats columns runs")
    check(type(raw["schema"]) is int and raw["schema"] == 1 and raw["sourceSHA256"] == trial.signatures()
          and raw["inputsSHA256"] == INPUTS and raw["columns"] == metrics.FIELDS,
          "Check source files, inputs and column order")
    runtime(raw["versions"])
    check(type(raw["warmupCalls"]) is int and raw["warmupCalls"] == 2
          and type(raw["repeats"]) is int and raw["repeats"] == trial.REPEATS == 3,
          "Repeat count changed")
    for model, spec in zip(length(raw["runs"], 3), PLAN["models"]):
        keys(model, "model sha256 samples")
        check(model["model"] == spec["id"] and model["sha256"] == spec["sha256"],
              "Unknown model or changed weights")
        for sample, pin in zip(length(model["samples"], 11), manifest["frames"]):
            keys(sample, "series results")
            check(natural(sample["series"]) and sample["series"] == pin["series"], "Out-of-order run")
            entries = length(sample["results"], 4)
            for entry, view in zip(entries, metrics.VIEWS):
                keys(entry, "view durationUS counts")
                check(entry["view"] == view and all(natural(n) and n > 0
                      for n in length(entry["durationUS"], 3)), "Invalid layout or measurement")
                for k, levels in enumerate(length(entry["counts"], 2)):
                    reference, center = pin["boxes"][k], pin["acrossCenter"][k]
                    prev = None
                    for ci, row in enumerate(length(levels, 4)):
                        check(all(natural(n) for n in length(row, 6)), "Invalid count")
                        tp, fp, fn, cross, gained, lost = row
                        baseline = entries[0]["counts"][k][ci][0]
                        check(tp + fn == reference and max(0, center-fn) <= cross <= min(center, tp),
                              "Inconsistent reference or seam")
                        check(gained <= min(tp, reference-baseline) and lost <= min(baseline, fn)
                              and tp-baseline == gained-lost and (view != "full" or gained == lost == 0),
                              "Invalid gain or loss count")
                        if prev:
                            check(tp <= prev[0] and fp <= prev[1] and cross <= prev[2]
                                  and tp-cross <= prev[0]-prev[2],
                                  "Higher confidence cutoff added matches or unmatched predictions")
                        prev = (tp, fp, cross)


def derive(path=RUNS):
    manifest = load_manifest()
    payload = source.raw_file(path, 1_000_000)
    sha = source.digest(payload)
    if path == RUNS:
        check(sha == PINNED, "Unrecognized measurement file")
    data = json.loads(payload)
    validate(data, manifest)
    return dict(schema=1, title=PLAN["source"]["name"], doi=PLAN["source"]["doi"],
                license=PLAN["source"]["license"], inputsSHA256=INPUTS, runsSHA256=sha,
                planSHA256=PRESPEC, environment=data["versions"],
                frames=len(manifest["frames"]), matchIoU=PLAN["matchIoU"],
                primaryThreshold=PLAN["primaryThreshold"], thresholds=metrics.CUTS,
                models=[{"id": m["id"], "name": m["name"]} for m in PLAN["models"]],
                views=metrics.VIEWS, categories=metrics.CATEGORIES,
                rows=metrics.aggregate(data, manifest))


def encoded(report, *, compact=False):
    kwargs = dict(separators=(",", ":")) if compact else dict(indent=2)
    return json.dumps(report, ensure_ascii=False, allow_nan=False, **kwargs)


def verify_web(result):
    html = PAGE.read_text(encoding="utf-8")
    rows = re.findall(r'<script id="parking-data" type="application/json">(.*?)</script>',
                      html, flags=re.DOTALL)
    check(len(rows) == 1 and rows[0].strip() == encoded(result, compact=True),
          "Parking page differs from verified results")


def main():
    cli = argparse.ArgumentParser(description=__doc__)
    cli.add_argument("--run", metavar="NAME")
    name = cli.parse_args().run
    if name:
        folder = source.workspace(name)
        report = derive(folder/"runs.json")
        source.save(folder/"study.json", (encoded(report)+"\n").encode())
        print("Verified local report at work/" + name + "/study.json")
    else:
        report = derive()
        check(REPORT.read_bytes() == (encoded(report)+"\n").encode(), "Published table changed")
        verify_web(report)
        print("Verified published counts, timings and page")
    print(report["frames"], "frames,", len(report["rows"]), "pooled rows,", report["runsSHA256"])


if __name__ == "__main__":
    try:
        main()
    except (KeyError, TypeError, ValueError, OSError, IndexError) as error:
        sys.exit(str(error))
