"""Recompute both browser branches from image-level counts without images or weights."""
from hashlib import sha256
import json
from pathlib import Path
import unittest

from quickstart import public_path


def load(file):
    return json.loads(Path(file).read_bytes())


class BrowserInputs(unittest.TestCase):
    def setUp(self):
        self.study = load("outputs/browser-inputs.json")
        self.plan = load("research/browser-input-plan.json")
        self.cpu = load(self.plan["reference"])

    def test_study_provenance(self):
        trial = self.study
        self.assertEqual(trial["plan"], sha256(Path("research/browser-input-plan.json").read_bytes()).hexdigest())
        self.assertEqual(trial["reference"], sha256(Path(self.plan["reference"]).read_bytes()).hexdigest())
        self.assertEqual(trial["weights"], self.plan["modelSHA256"])
        self.assertEqual(trial["truth"], self.cpu["truth"])
        self.assertEqual([r[0] for r in trial["rows"]], [r[0] for r in self.cpu["rows"]])
        self.assertEqual(len(trial["rows"]), 300)
        self.assertEqual(len(trial["runs"]), 2)
        self.assertEqual(trial["differentCountsOnRepeat"], [])
        self.assertTrue(public_path("/outputs/browser-inputs.json").is_file())
        for private in ("work/ab/val.json", "work/evidence/inputs-1.json", "work/evidence/inputs-2.json"):
            self.assertIsNone(public_path("/" + private))

    def test_browser_totals(self):
        trial, ref = self.study, self.cpu
        self.assertEqual([r["policy"] for r in trial["summary"]], self.plan["policies"])
        for row, cpu in zip(trial["rows"], ref["rows"]):
            self.assertEqual(len(row), 3)
            for branch in row[1:]:
                self.assertEqual(len(branch), 3)
                for tp, fp, small in branch:
                    self.assertTrue(0 <= small <= tp <= cpu[1] and small <= cpu[2] and fp >= 0)
                # Raising the transformer cutoff cannot increase any of the counts.
                self.assertTrue(all(x <= y for x, y in zip(branch[1], branch[2])))
        for i, result in enumerate(trial["summary"]):
            for k, name in enumerate(("viewport", "source")):
                totals = [sum(c) for c in zip(*(r[k+1][i] for r in trial["rows"]))]
                self.assertEqual(result[name], totals)
                changed = sum(
                    r[k+1][i] != c[3][i] for r, c in zip(trial["rows"], ref["rows"])
                )
                self.assertEqual(result["changedVersusCPU"][k], changed)
            change = sum(r[1][i] != r[2][i] for r in trial["rows"])
            self.assertEqual(result["changedImages"], change)
            delta_tp = result["source"][2] - result["viewport"][2]
            self.assertEqual(result["smallDeltaPP"], round(100 * delta_tp / ref["truth"][1], 2))
            self.assertEqual(result["fpDelta"], result["source"][1] - result["viewport"][1])
            for key, diff in (("smallCI", "smallDeltaPP"), ("fpCI", "fpDelta")):
                lo, hi = result[key]
                self.assertLessEqual(lo, result[diff])
                self.assertLessEqual(result[diff], hi)
