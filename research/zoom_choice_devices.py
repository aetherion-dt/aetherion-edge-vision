"""Audit learned selections from the browser worker against the gallery CPU pass.

Run check-zoom-worker.cjs with ZOOM_ROUTE=1 for each configuration, then
supply those files to this command in Chrome, Chrome GPU and WebKit order.
No private media, timing, device IDs or personal paths in the report.
"""
from argparse import ArgumentParser
from collections import Counter
import json
from pathlib import Path
import re

if __package__:
    from . import zoom_selector as fit
else:
    import zoom_selector as fit

score, det, rules, check, digest = fit.parent, fit.det, fit.rules, fit.check, fit.digest
OUT = score.ROOT / "outputs"
FILE = "zoom-choice-devices.json"
PROFILE = (("Chrome", False), ("Chrome", True), ("WebKit", False))


def choose(e, m, w):
    src = e["methods"][m]
    x = fit.features(e["motion"], src["sums"], src["views"][0]["boxes"], det.CUTS[m])
    choice = fit.select(x, w)
    slots = [v["boxes"] for v in src["views"]]
    hits, count = rules.hits(e["references"], slots, det.CUTS[m], 50)[choice]
    return choice, fit.scores(x, w), hits, count - hits.bit_count()


def verify(e, m, w, row, gpu):
    check(set(row) == {"image", "backend", "full", "residual", "crop", "choice",
                       "scores", "hits", "unmatched"} and row["image"] == e["still"],
          "Unexpected image or fields")
    backend = row["backend"]
    check(backend == "WASM" or (gpu and backend == "WebGPU + WASM"), "Unknown backend")
    j = row["choice"]
    check(type(j) is int and j in fit.WINDOWS and all(type(v) is int for v in row["scores"])
          and type(row["unmatched"]) is int and all(type(v) is int for v in row["hits"]),
          "Invalid window or counts")
    motion = e["motion"]
    slots = [row["full"]] + [[] for _ in fit.WINDOWS]
    slots[j+1] = row["crop"]
    rem = row["residual"]
    score.validate_method((rem, det.choose(rem), slots), motion)
    x = fit.features(motion, rem, row["full"], det.CUTS[m])
    check(fit.select(x, w) == j and fit.scores(x, w) == row["scores"], "Changed selector")
    ref = e["references"]
    hits, count = rules.hits(ref, slots, det.CUTS[m], 50)[j]
    check(row["hits"] == [k for k in range(len(ref)) if hits & (1 << k)] and
          count - hits.bit_count() == row["unmatched"], "Changed browser match")
    choice, scores, prior, extra = choose(e, m, w)
    return {
        "scoreVector": int(row["scores"] != scores),
        "choice": int(j != choice),
        "references": int(hits != prior),
        "unmatched": int(row["unmatched"] != extra),
    }


def collect(src, folder=OUT):
    gallery = folder / score.DEMO
    checks = folder / fit.WEIGHTS
    gh, wh = digest(gallery), digest(checks)
    coeff = json.loads(checks.read_bytes())
    expected = json.loads((folder / fit.RESULTS).read_bytes())
    samples = json.loads(gallery.read_bytes())
    examples = samples["examples"]
    check(len(src) == 3 and gh == score.GALLERY and wh == expected["weightsSHA256"]
          and expected["input"]["plan"] == fit.PLAN and coeff["input"] == expected["input"]
          and samples["synthetic"] and len(examples) == 12, "Wrong comparison files")
    summary = []
    for doc, (name, gpu) in zip(src, PROFILE, strict=True):
        check(set(doc) == {"engine", "gpu", "results"}
              and re.fullmatch(r"[0-9]+(\.[0-9]+){1,3}", doc["engine"]) and doc["gpu"] is gpu,
              "Expected Chrome, Chrome with GPU requested, then WebKit")
        state = doc["results"]
        check(set(state) == {"gallery", "weights", "models"} and state["weights"] == wh
              and state["gallery"] == gh and len(state["models"]) == 2,
              "Different gallery or selector")
        for m, result in enumerate(state["models"]):
            rows = result["runs"]
            check(set(result) == {"m", "runs"} and result["m"] == m
                  and len(rows) == len(examples), "Incomplete detector run")
            differences, providers = Counter(), Counter()
            for e, row in zip(examples, rows, strict=True):
                differences.update(verify(e, m, coeff["w"][m], row, gpu))
                providers[row["backend"]] += 1
            summary.append(dict(browser=name, engine=doc["engine"], gpuRequested=gpu,
                                detector=coeff["detectors"][m], providers=dict(providers),
                                images=len(rows), fullAndCropOutputs=2*len(rows),
                                changed=dict(differences)))
    return dict(schema=1, gallery=gh, refit=wh, plan=fit.PLAN, synthetic=True,
                source="NVIDIA Physical AI Smart Spaces, MTMC_Tracking_2026, 020/021, CC BY 4.0. "
                       "Predicted boxes and computed values on previously viewed examples.",
                scope="Three local browser configurations on one computer. Per-image differences "
                      "from CPU with all-pair refit. No performance or transfer estimate.",
                fields="Choice and matched reference indices are zero-based. Compare all 15 integer "
                       "rank scores, selected region, matched reference set and unmatched count. "
                       "Counts include complete returned outputs, excluding any abandoned attempts.",
                summary=summary, inputs=src)


def main():
    p = ArgumentParser(description=__doc__)
    p.add_argument("--input", type=Path, default=OUT)
    mode = p.add_mutually_exclusive_group(required=True)
    mode.add_argument("--check", action="store_true")
    mode.add_argument("--records", type=Path, nargs=3, metavar=("CHROME", "GPU", "WEBKIT"))
    p.add_argument("--out", type=Path)
    args = p.parse_args()
    if args.check:
        if args.out:
            p.error("Use --out only with --records")
        data = json.loads((args.input / FILE).read_bytes())
        check(collect(data["inputs"], args.input) == data, "Report differs")
        print("Verified 72 browser choices on 12 synthetic examples")
    else:
        if not args.out:
            p.error("Choose a new file with --out")
        report = collect([json.loads(p.read_bytes()) for p in args.records], args.input)
        with args.out.open("xb") as f:
            f.write(det.z.compact(report))
        print(json.dumps(report["summary"], ensure_ascii=False))


if __name__ == "__main__":
    main()
