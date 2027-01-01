"""Score the other phone sequences without changing the tracker. Does not copy imagery."""

from pathlib import Path
from tempfile import TemporaryDirectory
import argparse
import csv
import json

import measure


def main(root, output, fetch):
    with TemporaryDirectory() as temp:
        ws = Path(temp)
        measure.CLIPS = {
            key: ("train", range(size))
            for key, size in [("0061", 20), ("0064", 16), ("0159", 16)]
        }
        measure.compute(root, ws, fetch)
        extra = json.loads((ws / "observations.json").read_text())
    with (output / "extra.csv").open("w", newline="") as csvfile:
        doc = csv.writer(csvfile)
        doc.writerow(
            [
                "clip",
                "source_frame",
                "fixed_iou_pct",
                "near_iou_pct",
                "guarded_iou_pct",
                "mean_corner_error_px",
                "patch_change_pct",
                "sha256_source_jpeg",
            ]
        )
        for key, clip in extra["clips"].items():
            for r in clip["frames"][1:]:
                doc.writerow(
                    [
                        "IMG_" + key,
                        r["n"],
                        r["fixed"],
                        r["nearIou"],
                        r["iou"],
                        r["drift"],
                        r["delta"],
                        r["sha256"],
                    ]
                )


if __name__ == "__main__":
    parser = argparse.ArgumentParser()
    parser.add_argument("root", type=Path)
    parser.add_argument("output", type=Path)
    parser.add_argument("--fetch", action="store_true")
    opt = parser.parse_args()
    main(opt.root, opt.output, opt.fetch)
