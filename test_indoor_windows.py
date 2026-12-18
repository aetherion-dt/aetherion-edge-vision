"""Cross-check the window experiment without access to a camera or recording."""
from copy import deepcopy
from fractions import Fraction
from hashlib import sha256
from importlib.util import find_spec
from itertools import product
import json
from unittest import TestCase, skipUnless

from quickstart import public_path
from research import indoor_windows as win


class WindowStudy(TestCase):
    @classmethod
    def setUpClass(cls):
        cls.plan = json.loads(win.PLAN.read_bytes())
        cls.base = json.loads(win.base.OUTPUT.read_bytes())["passes"][0]
        cls.report = json.loads(win.OUTPUT.read_bytes())
        cls.rows = cls.base["sessions"]
        cls.data = json.loads(win.base.TRACES[0].read_bytes())
        cls.grid = cls.report["conditions"]

    def test_input_and_result_pins(self):
        self.assertEqual(sha256(win.PLAN.read_bytes()).hexdigest(), win.PIN)
        self.assertEqual(self.report["plan"], win.PIN)
        self.assertEqual(self.report["revision"], win.REVISION)
        self.assertEqual(sha256(win.OUTPUT.read_bytes()).hexdigest(),
                         "a98e6b799accea8eb8e4c32d26303e87f93933c825680b52429d15f59bab74c7")
        for file, digest in self.plan["pins"].items():
            self.assertEqual(digest, sha256((win.ROOT/file).read_bytes()).hexdigest())
        self.assertEqual(self.report["ids"], [r["id"] for r in self.rows])
        self.assertEqual(self.report["inputs"], self.plan["pins"])
        self.assertEqual(len(self.grid), 30)
        self.assertEqual(len(self.report["bounds"]), 10)

    def test_browser_needs_only_derived_data(self):
        js = (win.ROOT / "indoor-window-view.js").read_text()
        self.assertIn(sha256(win.OUTPUT.read_bytes()).hexdigest(), js)
        self.assertIn("outputs/indoor-windows.json", js)
        self.assertIn("verifyHistogram", js)
        for key in ("worker", "view", "copy", "core"):
            self.assertTrue(public_path(f"indoor-window-{key}.js"))
        self.assertTrue(public_path("outputs/indoor-windows.json"))
        self.assertFalse(public_path("research/indoor-sources.json"))

    def test_precision_rules(self):
        for v in (False, -1, 1.1, 10001):
            with self.assertRaises(ValueError):
                win.transform(v, "cut")
        with self.assertRaises(ValueError):
            win.transform(1500, "missing")
        for x in range(10001):
            self.assertEqual(win.transform(x, "exact"), x)
            self.assertEqual(win.transform(x, "cut"), x if x >= 2500 else 0)
            self.assertEqual(win.transform(x, "hundredth"), 100*(x//100 + int(x % 100 >= 50)))

    def test_coverage_and_windows(self):
        for index, row in enumerate(self.rows):
            source = self.data["records"][index]
            prefix = win.support(source)
            self.assertEqual(prefix, row["paired"])
            self.assertEqual(prefix, len(source["camera"]) - (19 if index == 21 else 0))
            for key, bounds in self.report["bounds"].items():
                lo, hi = bounds[index]
                if key == "whole":
                    self.assertEqual((lo, hi), (0, row["scheduled"]))
                    continue
                self.assertEqual(hi-lo, int(key[-2:]))
                self.assertTrue(all(source["sensor"][i] for i in range(lo, hi)))
                if key.startswith("first"):
                    self.assertEqual(lo, 0)
                elif key.startswith("last"):
                    self.assertEqual(hi, prefix)
                else:
                    self.assertIn(prefix-hi-lo, (0, 1))
        for idx in (0, 21):
            for field in ("sensor", "camera"):
                example = deepcopy(self.data["records"][idx])
                example[field][2] = None
                with self.assertRaises(ValueError):
                    win.support(example)
        bad = deepcopy(self.data["records"][21])
        bad["sensor"][-1] = [0]*6
        with self.assertRaises(ValueError):
            win.support(bad)

    def test_scores_ranks_and_signs(self):
        pos = [(i, row) for i, row in enumerate(self.rows) if row["material"]]
        neg = [(i, row) for i, row in enumerate(self.rows) if not row["material"]]
        self.assertEqual((len(pos), len(neg)), (24, 9))
        for case, item in self.grid.items():
            before = self.grid["whole.exact"]["scores"]
            self.assertEqual(len(item["scores"]), 4)
            for mode, sig in item["scores"].items():
                self.assertEqual(len(sig), 33)
                self.assertTrue(all(type(k) is int for k in sig))
                self.assertEqual(item["marked"][mode], [sum(sig[i] >= 0 for i, _ in x) for x in (pos, neg)])
                for section in ("all", "omitBlank"):
                    total = Fraction()
                    for group, day in enumerate((4, 10)):
                        ids = [(i, j) for (i, p), (j, n) in product(pos, neg)
                               if p["day"] == n["day"] == day and (section == "all" or n["condition"] != "blank")]
                        def compare(series):
                            return [(series[i] > series[j]) - (series[i] < series[j]) for i, j in ids]
                        pairs = compare(sig)
                        table = item["ranks"][mode][section]
                        self.assertEqual(table["days"][group], [pairs.count(k) for k in (1, 0, -1)])
                        self.assertEqual(table["changed"][group], sum(x != y for x, y in
                                         zip(pairs, compare(before[mode]), strict=True)))
                        total += Fraction(sum(1+x for x in pairs), 4*len(pairs))
                    if section == "all":
                        self.assertEqual(240*total, item["ranks"][mode]["units"])
                if mode == "duration" and not case.startswith("whole"):
                    self.assertEqual(set(sig), {0})
                if mode in ("S", "duration"):
                    self.assertEqual(sig, self.grid[case.split(".")[0]+".exact"]["scores"][mode])
            self.assertEqual(item["delta"], item["ranks"]["C+S"]["units"]-item["ranks"]["C"]["units"])
        self.assertEqual(self.grid["whole.exact"]["delta"], 16)
        self.assertEqual(self.grid["first35.exact"]["delta"], 48)
        for mode, values in self.grid["whole.exact"]["scores"].items():
            self.assertEqual(values, [r["scores"][mode] for r in self.rows])

    def test_diagnostic(self):
        for span, table in self.report["diagnostic"].items():
            case = self.grid[span+".exact"]
            for mode, values in table.items():
                hist = dict(values["histogram"])
                self.assertEqual(sum(hist.values()), 2310)
                observed = case["delta"] if mode == "delta" else case["ranks"][mode]["units"]
                self.assertEqual(observed, values["observed"])
                self.assertEqual(hist[observed], values["equal"])
                self.assertEqual(sum(v for k, v in hist.items() if k >= observed), values["atLeast"])
            self.assertEqual(table["delta"]["atLeast"], 550 if span == "whole" else 275)
        self.assertEqual(self.report["diagnostic"]["first35"]["duration"]["histogram"], [[120, 2310]])

    @skipUnless(find_spec("numpy"), "Requires NumPy")
    def test_entire_frozen_grid(self):
        self.assertEqual(win.base.clock.encode(win.evaluate()), win.OUTPUT.read_bytes())
