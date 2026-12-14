"""Audit the committed aggregates with only the Python standard library."""

from hashlib import sha256
import json
import statistics
import unittest
from pathlib import Path
from unittest.mock import patch

import offline
from quickstart import public_path


def read(name):
    return json.loads(Path("outputs", name + ".json").read_bytes())


class DetectorEvidence(unittest.TestCase):
    def setUp(self):
        self.dev = read("detector-trial")
        self.test = read("detector-holdout")

    def test_split(self):
        dev, fresh = self.dev["rows"], self.test["rows"]
        self.assertEqual(list(map(len, (dev, fresh))), [300, 300])
        self.assertEqual(
            [r[0] for r in dev], [r[0] for r in read("scale-trial")["rows"]]
        )
        self.assertEqual(len({r[0] for r in dev + fresh}), 600)
        self.assertEqual(len({bytes.fromhex(r[-1]) for r in dev + fresh}), 600)
        for rows, totals in [
            (dev, self.dev["summary"]["truth"]),
            (fresh, self.test["truth"]),
        ]:
            self.assertEqual([sum(r[j] for r in rows) for j in (1, 2)], totals)
            self.assertEqual(sum(r[2] > 0 for r in rows), 240)
            self.assertEqual(sum(r[1] == 0 for r in rows), 60)

    def test_aggregates(self):
        dev = self.dev
        for j, cut in enumerate(dev["summary"]["thresholds"]):
            for i in (0, 1):
                counts = [sum(r[4][i][j][k] for r in dev["rows"]) for k in range(3)]
                self.assertEqual(cut["counts"][i], counts)
                if j:
                    self.assertTrue(
                        all(
                            a <= b
                            for a, b in zip(
                                counts, dev["summary"]["thresholds"][j - 1]["counts"][i]
                            )
                        )
                    )
            self.assertEqual(sum(cut["winTieLoss"]), 300)
        self.assertEqual(self.test["weights"], dev["weights"])
        for i in range(3):
            self.assertEqual(
                self.test["counts"][i],
                [sum(r[3][i][k] for r in self.test["rows"]) for k in range(3)],
            )
        for i in (0, 1):
            times = [statistics.median(r[3][i]) for r in dev["rows"]]
            self.assertTrue(all(len(r[3][i]) == dev["repeats"] for r in dev["rows"]))
            self.assertAlmostEqual(
                statistics.median(times), dev["summary"]["latency"][i][0], delta=0.006
            )

    def test_freeze_before_holdout(self):
        calibration = self.test["calibration"]
        ref = next(
            c for c in self.dev["summary"]["thresholds"] if c["threshold"] == 0.35
        )
        self.assertEqual(calibration["fpLimit"], ref["counts"][0][1])
        cuts = calibration["cuts"]
        self.assertEqual(calibration["counts"][cuts.index(0.35)], ref["counts"][1])
        first = next(
            c
            for c, v in zip(cuts, calibration["counts"])
            if v[1] <= calibration["fpLimit"]
        )
        self.assertEqual(calibration["thresholds"], [0.35, first])
        self.assertEqual(first, 0.51)
        self.assertEqual(
            self.test["counts"], [[829, 101, 284], [797, 112, 259], [993, 434, 406]]
        )

    def test_stress_inputs(self):
        plan = Path("research/stress-plan.json").read_bytes()
        design = json.loads(plan)
        stress = read("detector-stress")
        self.assertEqual(stress["planSHA"], sha256(plan).hexdigest())
        self.assertEqual(
            stress["referenceSHA"],
            sha256(Path(design["reference"]).read_bytes()).hexdigest(),
        )
        for key in ["truth", "weights"]:
            self.assertEqual(stress[key], self.test[key])
        for key in ["uncertainty", "policies"]:
            self.assertEqual(stress[key], design[key])
        self.assertEqual(
            [x["key"] for x in stress["summary"]],
            [x["key"] for x in design["variants"]],
        )
        self.assertEqual(len(stress["rows"]), 300)
        for (image, row), ref in zip(stress["rows"], self.test["rows"]):
            self.assertEqual(image, ref[0])
            self.assertEqual(len(row), 5)
            self.assertEqual(row[0], ref[3])
            for cells in row:
                self.assertEqual(len(cells), 3)
                self.assertTrue(
                    all(
                        0 <= s <= p <= ref[1] and s <= ref[2] and f >= 0
                        for p, f, s in cells
                    )
                )
                self.assertTrue(all(c <= u for c, u in zip(cells[1], cells[2])))

    def test_stress_totals(self):
        stress = read("detector-stress")
        denom = stress["truth"][1]
        for k, summary in enumerate(stress["summary"]):
            self.assertEqual(len(summary["cells"]), 3)
            for j, c in enumerate(summary["cells"]):
                total = [
                    sum(row[1][k][j][n] for row in stress["rows"]) for n in range(3)
                ]
                self.assertEqual(c["counts"], total)
                self.assertEqual(c["recall"], round(100 * total[2] / denom, 2))
                raw = self.test["counts"][j]
                self.assertEqual(
                    c["deltaPP"], round(100 * (total[2] - raw[2]) / denom, 2)
                )
                self.assertEqual(c["deltaFP"], total[1] - raw[1])
                for m in ["deltaPP", "deltaFP"]:
                    lo, hi = c[m + "CI"]
                    self.assertLessEqual(lo, c[m])
                    self.assertLessEqual(c[m], hi)

    def test_public_boundaries(self):
        for item in ("detector-trial", "detector-holdout", "detector-stress"):
            self.assertIsNotNone(public_path("/outputs/" + item + ".json"))
        self.assertIsNone(public_path("/weights/rtv4-s.onnx"))
        self.assertIsNone(public_path("/work/evidence/rtv4/rtv4_s.pth"))
        self.assertNotIn(offline.STUDY_ROUTE, offline.assets("all"))
        with (
            patch.object(offline, "assets", return_value={}),
            patch.object(offline, "STUDY_FILE", Path("missing.onnx").resolve()),
        ):
            with self.assertRaises(ValueError):
                offline.prepare("study")


if __name__ == "__main__":
    unittest.main()
