"""Anonymous window and API tests. The optional external package is never installed by tests."""
from copy import deepcopy
from importlib.util import find_spec
import json
from shutil import which
import unittest
import warnings

from research import association_trial as run, tracker_rules as rules, verify_association as check


def toy():
    left = [.7, 42, 25, 71, 184]
    right = [.5, 330, 30, 340, 160]
    return dict(frames=[[left, right] if j != 5 else [right, left] for j in range(6)],
                checks=[[0, 1], [1, 0]], verified=[0, 1])


class Scoring(unittest.TestCase):
    def test_start_missing_is_separate(self):
        x = toy()
        self.assertEqual(rules.count(x, {}, {0: 2, 1: 1}), [2, 2, 0, 2, 0, 0, 0, 0, 0])
        self.assertEqual(rules.count(x, {0: 2, 1: 1}, {}), [2, 2, 2, 0, 0, 0, 0, 0, 2])
        self.assertEqual(rules.count(x, {0: 0, 1: 1}, {0: 0, 1: 1}), [2, 2, 2, 2, 2, 0, 2, 0, 0])
        self.assertEqual(rules.count(x, {0: 0, 1: 1}, {0: 1, 1: 0}), [2, 2, 2, 2, 2, 2, 0, 0, 0])

    def test_missing_reference_and_unverified_link(self):
        x = toy()
        x["checks"][1][1] = None
        x["verified"].remove(0)
        rules.verify_window(x)
        self.assertEqual(rules.count(x, {0: 0, 1: 1}, {0: 0, 1: 1}), [2, 1, 1, 1, 1, 0, 0, 1, 0])

    def test_invalid_link(self):
        for z in [{0: -1}, {11: 3}, {0: True}, {0: 2, 1: 2}]:
            with self.assertRaises(ValueError):
                rules.count(toy(), z, {})

    def test_invalid_window(self):
        for key, val in [("frames", []), ("checks", [[0, 1], [0, 0]]), ("checks", [[False, 0]]),
                         ("verified", [1, 1]), ("secret", 10)]:
            with self.assertRaises(ValueError):
                rules.verify_window(dict(toy(), **{key: val}))
        for score in [.12, .2, float("nan"), 1.2]:
            sample = toy()
            sample["frames"][0][0][0] = score
            with self.assertRaises(ValueError):
                rules.verify_window(sample)

    def test_conservation(self):
        base = [2, 2, 2, 0, 0, 0]
        good = [2, 2, 2, 2, 2, 2, 0, 0, 0]
        check.outcome(good, base, True, False)
        for i, cell in enumerate(good):
            changed = list(good)
            changed[i] = cell+1
            with self.assertRaises(ValueError):
                check.outcome(changed, base, True, False)


@unittest.skipUnless(which("node"), "Requires Node.js")
class LocalRule(unittest.TestCase):
    def test_current_rule_timeout_reset_and_reversed_input_order(self):
        with run.native() as ref:
            a = ref(toy())
            empty = ref(dict(frames=[[] for _ in range(6)], checks=[[None, None]], verified=[]))
            self.assertEqual(ref(toy()), a)
        self.assertEqual(a[0], a[1])
        self.assertEqual([r[5] for r in a[0]], [2, 2, 2, 2, 0])
        self.assertEqual(empty[1][4], [1, 0, 0, 0, 0, 0, 0, 0, 0])


@unittest.skipUnless(find_spec("trackers") and find_spec("supervision"), "Optional tracker package")
class ExternalRule(unittest.TestCase):
    def test_synthetic_startup(self):
        with warnings.catch_warnings():
            warnings.simplefilter("error", RuntimeWarning)
            associate = rules.factory()
            for i, method in enumerate(rules.EXTERNAL):
                x = toy()
                for start in rules.STARTS:
                    for gap in range(5):
                        a, b = associate(x["frames"], method, gap, start)
                        row = rules.count(x, a, b)
                        self.assertEqual(row[2], 0 if i < 3 and start == "direct" else 2, method)
                        self.assertEqual(row[5:7], [row[2], 0], (method, gap, start))
                    missing = [[] for _ in range(6)]
                    self.assertEqual(associate(missing, method, 0, start), ({}, {}))


class Published(unittest.TestCase):
    def test_all_windows(self):
        data = check.derive()
        self.assertEqual(check.REPORT.read_bytes(), check.encoded(data))
        self.assertEqual(len(data["rows"]), 1080)
        self.assertEqual(sum(len(r["windows"]) for r in data["rows"]), 15120)
        self.assertTrue(all(r["reference"] == (32 if r["camera"] == 17 else 29)
                            for r in data["rows"]))

    def test_reject_counts_and_extra_keys(self):
        saved = json.loads(check.SOURCE.read_bytes())
        for mutation in ("key", "start", "paired", "nan", "hash"):
            raw = deepcopy(saved)
            window = raw["runs"][0]["windows"][0][0][0][0]
            if mutation == "key":
                raw["runs"][0]["ids"] = []
            if mutation == "start":
                window[2] = 5000
            if mutation == "paired":
                window[1] = 5000
            if mutation == "nan":
                window[7] = float("nan")
            if mutation == "hash":
                raw["planSHA256"] = "0"*64
            with self.assertRaises(ValueError):
                check.validate(raw)
