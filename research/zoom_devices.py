"""Combine the three JSON reports emitted by check-zoom-worker.cjs.

Reports are short records of local browser checks, not hardware benchmarks.
Only validated fields are included. Order is Chromium WASM, Chromium with
WebGPU requested, then WebKit WASM.
"""
from argparse import ArgumentParser
import json
from pathlib import Path
import re

if __package__:
    from . import zoom_export_check as probe
else:
    import zoom_export_check as probe

check, det, z = probe.check, probe.det, probe.z


def collect(documents):
    check(len(documents) == 3 and z.src.digest(probe.EXAMPLES) == probe.PIN, "Check inputs")
    for d, engine, gpu in zip(documents, ("Chrome", "Chrome", "WebKit"), (False, True, False)):
        check(set(d) == {"engine", "gpu", "results"} and
              re.fullmatch(r"[0-9]+(\.[0-9]+){1,3}", d["engine"]) and
              d["gpu"] is gpu and len(d["results"]) == 2, "Invalid browser record")
        for i, row in enumerate(d["results"]):
            counts = {"m", "frames", "calls", "boxCount", "matchCount", "position", "maskPairs", "maskBits"}
            check(set(row) == counts | {"backend", "minIoU"} and
                  all(type(row[k]) is int and row[k] >= 0 for k in counts) and
                  row["m"] == i and row["frames"] == 12 and row["calls"] == 192 and
                  0 <= row["minIoU"] <= 1 and
                  0 <= row["maskBits"] <= row["maskPairs"]*78*78 and
                  row["backend"] and set(row["backend"]) <= ({"WASM", "WebGPU + WASM"} if gpu else {"WASM"}),
                  "Expected two complete browser sweeps")
        d["browser"] = engine
    return dict(
        schema=1, plan=z.PLAN_HASH, examples=probe.PIN, synthetic=True,
        source="NVIDIA Physical AI Smart Spaces · MTMC_Tracking_2026 · 020/021 · CC BY 4.0",
        models=[m["name"] for m in det.MODELS],
        note="One local environment, 12 previously inspected synthetic frames. Compare with ONNX Runtime CPU. Use backend for the actual provider and gpu for the request.",
        fields=dict(
            m="Index into models", frames="Full images", calls="Full images plus 15 crops per image",
            boxCount="Combinations with a different merged box count",
            matchCount="Combinations with a different set of matched reference locations",
            position="Frames where masking detected boxes changed the selected region versus CPU",
            maskPairs="RF-DETR masks paired by box IoU >= 0.75 with retained CPU scores, before merging",
            maskBits="Differing bits over paired 78x78 grids",
            minIoU="Lowest mask IoU, initialized to 1. Ignore when maskPairs is zero.",
        ),
        checks=documents,
    )


if __name__ == "__main__":
    parser = ArgumentParser(description=__doc__)
    parser.add_argument("reports", nargs=3, type=Path)
    parser.add_argument("output", type=Path)
    args = parser.parse_args()
    data = collect([json.loads(p.read_bytes()) for p in args.reports])
    det.save_one(args.output, data)
    print(z.src.digest(args.output))
