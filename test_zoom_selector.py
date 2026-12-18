"""Selection invariants and held-out replay. Does not download anything."""
from __future__ import annotations

from copy import deepcopy
from hashlib import sha256
from importlib.util import find_spec
import json
from pathlib import Path
import shutil
import subprocess
from unittest import TestCase, skipUnless

from research import zoom_selector as s

ROOT = Path(__file__).resolve().parent
OUT = ROOT/"outputs"


class BeforeAnyCrop(TestCase):
    def test_protocol(self):
        doc = s.plan()
        self.assertEqual(doc["sample"]["pairs"], 1140)
        self.assertEqual(doc["sample"]["small"], 2872)
        self.assertEqual(doc["sample"]["scenes"], [2*i for i in s.SCENES])
        self.assertEqual((s.N, s.INPUTS), (15, 67))

    def test_ties_and_limits(self):
        zero = [0]*15
        x = s.features(zero, zero, [], 350000)
        self.assertTrue(all(row[j] == 256 and sum(row) == 256 for j, row in enumerate(x)))
        self.assertEqual(s.select(x, [0]*67), 7)
        self.assertEqual(s.select(x, [1, 2, 1, 2, 1]+[0]*10, "position"), 1)
        self.assertEqual(s.select(x, [0]*13, "content"), 7)
        with self.assertRaises(ValueError):
            s.features(zero, [1]*15, [], 350000)
        for invalid in ([0]*66, [2**52]*67, [1.1]*67):
            with self.assertRaises(ValueError):
                s.scores(x, invalid)

    def test_edges_native_cut_and_row_interaction(self):
        # Window 0 covers centers in [24,456) x [24,456).
        boxes = [[23000, 23000, 25000, 25000, 350000],
                 [451000, 10000, 461000, 37000, 550000],
                 [40000, 24000, 43000, 72000, 350000],
                 [40000, 24000, 43000, 120000, 350000],
                 [40000, 24000, 43000, 216000, 350000],
                 [23000, 23000, 25000, 25000, 349999]]
        x = s.features([1]*14+[3], [0]*14+[2], boxes, 350000)
        self.assertEqual(x[0][24:28], [64]*4)
        self.assertEqual(x[0][15:24], [85, 0, 16, 0, 0, 0, 256, 0, 16])
        self.assertEqual(x[14][15:24], [256, 256, 32, 256, 256, 32, 256, 0, 16])
        for j, row in enumerate(x):
            for band in range(3):
                self.assertEqual(row[28+13*band:41+13*band],
                                 row[15:28] if j//5 == band else [0]*13)
        self.assertEqual(s.features([0]*15, [0]*15, boxes*8, 350000)[0][24:28], [256]*4)

    def test_exact_solution_and_rounding(self):
        self.assertEqual(s.solve([[9, 1], [1, 5]], [19, 7]), [2*10**9, 10**9])
        self.assertEqual([s.solve([[2*10**9]], [v])[0] for v in [1, 3, -1, -3]], [0, 2, 0, -2])
        with self.assertRaises(ValueError):
            s.solve([[1, 1], [1, 1]], [0, 0])

    def test_per_reference_possibilities_do_not_pool_distinct_windows(self):
        # The first reference is reachable at one shared position, the second
        # only at different positions, then A only, B only, and neither.
        a, b = [{k: (0, 0) for k in s.WINDOWS} for _ in range(2)]
        a[3], b[3], b[4] = (7, 3), (9, 2), (2, 1)
        self.assertEqual([v & 31 for v in s.possibilities(a, b)], [1, 2, 4, 8, 16])

    @skipUnless(find_spec("numpy"), "NumPy for the optional training command")
    def test_training_never_reads_held_out_statistics(self):
        class ReadGuard:
            def __getitem__(self, key):
                if key == 1:
                    raise AssertionError("Held-out pair accessed")
                return small_sets[key]

        import numpy as np
        small_sets = {j: (np.eye(67, dtype=np.int64), np.zeros((67, 2), dtype=np.int64), 30)
                      for j in (0, 2, 3)}
        self.assertEqual(s.fit(ReadGuard(), [0, 2, 3], "content"), [0]*13)


class HeldOutSelector(TestCase):
    @classmethod
    def setUpClass(cls):
        cls.rows = json.loads((OUT/s.parent.BASE).read_bytes())["rows"]
        cls.report = json.loads((OUT/s.RESULTS).read_bytes())
        cls.refit = json.loads((OUT/s.WEIGHTS).read_bytes())

    def test_full_replay(self):
        s.verify(OUT)
        self.assertTrue(self.report["allFitExcluded"])
        for item in self.report["models"]:
            self.assertEqual(item["overall"]["refs"], [2872, 1998, 2390])
            self.assertEqual(item["overall"]["empty"], 98)
            for name, counts in item["overall"]["windows"].items():
                self.assertEqual(sum(counts), 2280)
                self.assertEqual(counts, [sum(ds["windows"][name][j] for ds in item["scenes"])
                                          for j in range(15)])
            self.assertEqual(sum(x["images"] for x in item["scenes"]), 2280)
            self.assertEqual([x["nTrain"] for x in item["folds"]], [25650, 25200, 25650, 26100])
            for i, fold in enumerate(item["folds"]):
                self.assertNotIn(i, fold["train"])
                self.assertEqual(set(fold["train"]) | {i}, set(s.SCENES))
                for control, size in zip(s.VIEWS, (15, 13, 67, 67)):
                    self.assertEqual(len(fold["w"][control]), size)

    def test_held_out_decision_uses_no_crops_labels_or_other_render(self):
        for row in self.rows[::27]:
            for m in (0, 1):
                w = self.report["models"][m]["folds"][row[0]]["w"]
                for view in row[4]:
                    before = s.decision(view, m, w)
                    clean = deepcopy(view)
                    clean[0] = clean[2] = None
                    clean[3][1-m] = None
                    clean[3][m][1] = None
                    del clean[3][m][2][1:]
                    self.assertEqual(s.decision(clean, m, w), before)

    def test_public_pins(self):
        route = (ROOT/"zoom-route.js").read_text()
        self.assertIn(s.PLAN, route)
        self.assertIn(sha256((OUT/s.WEIGHTS).read_bytes()).hexdigest(), route)
        self.assertEqual(self.refit["input"], self.report["input"])
        self.assertEqual([len(w) for w in self.refit["w"]], [67, 67])
        for name in (s.RESULTS, s.WEIGHTS):
            self.assertNotIn("layoutTest", json.loads((OUT/name).read_bytes()))

    @skipUnless(shutil.which("node"), "Node.js for independent replay")
    def test_browser_code_checks_scores_and_changes(self):
        program = r"""
        const C=require("./selector-counts.js"),R=require("./zoom-route.js");
        const crypto=require("node:crypto"),a=require("node:assert/strict");
        const data=require("./outputs/zoom-proposals.json");
        const report=require("./outputs/zoom-selector.json");
        const refit=require("./outputs/zoom-weights.json");
        R.checkRefit(refit);
        for(const [m,model] of report.models.entries()){
          const signed=C.verify(data.rows,model,m);
          a.equal(crypto.createHash("sha256").update(signed).digest("hex"),model.decisionSHA256);
          model.folds[1].train[0]=1;
          a.throws(()=>C.verify(data.rows,model,m));
        }
        refit.w[0][0]=Number.MAX_SAFE_INTEGER;
        a.throws(()=>R.checkRefit(refit));
        """
        subprocess.run(["node", "-e", program], check=True, cwd=ROOT)


    def test_audit_each_returned_browser_choice(self):
        from research import zoom_choice_devices as audit
        doc = json.loads((OUT/audit.FILE).read_bytes())
        self.assertEqual(audit.collect(doc["inputs"]), doc)
        self.assertEqual(len(doc["summary"]), 6)
        self.assertEqual(sum(v["images"] for v in doc["summary"]), 72)
        self.assertEqual(sum(v["fullAndCropOutputs"] for v in doc["summary"]), 144)
        damaged = deepcopy(doc["inputs"])
        damaged[0]["results"]["models"][0]["runs"][0]["scores"][4] += 1
        with self.assertRaisesRegex(ValueError, "Changed selector"):
            audit.collect(damaged)
        invalid = deepcopy(doc["inputs"])
        invalid[0]["results"]["models"][0]["runs"][0]["backend"] = "WebGPU + WASM"
        with self.assertRaisesRegex(ValueError, "Unknown backend"):
            audit.collect(invalid)

    def test_three_guides_explain_the_data_and_the_browser_run(self):
        for lang, suffix in (("en", ""), ("ko", ".ko"), ("ja", ".ja")):
            dest = ROOT/"docs"/f"selector{suffix}.md"
            text = dest.read_text()
            for link in ("zoom-weights.json", "zoom-selector.json", "zoom-proposals.json",
                         "zoom-choice-devices.json"):
                self.assertIn("../outputs/"+link, text)
            for key in ("WASM", "CC BY 4.0", "Apache-2.0", "AGPL-3.0", "273,600", "2,872",
                        "research/zoom-selector-plan.json", "selector.html?lang="+lang):
                self.assertIn(key, text)
            for name in ("compare", "mobile", "folds", "run"):
                shot = f"images/selector/{name}{suffix}.jpg"
                self.assertIn(shot, text)
                self.assertEqual((dest.parent/shot).read_bytes()[:3], b"\xff\xd8\xff")
            self.assertIn(f"docs/selector{suffix}.md", (ROOT/f"README{suffix}.md").read_text())
