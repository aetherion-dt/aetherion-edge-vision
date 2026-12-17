"""Offline tests. The heavier synthetic adapters are in bands_methods.py."""
from copy import deepcopy
import unittest

from research import bands_inputs as data, bands_methods as methods, bands_preview, bands_score
from research import verify_bands as audit


class Inputs(unittest.TestCase):
    def test_fixed_columns(self):
        self.assertEqual(sum(r-l for l, r in data.COLS), 384)
        self.assertTrue(data.stripe((112, 20, 144, 80)))
        self.assertFalse(data.stripe((112, 20, 143, 80)))
        self.assertFalse(data.intersects((0, 0, 20, 20), (20, 3, 35, 9)))
        self.assertTrue(data.intersects((0, 0, 20, 20), (19, 3, 35, 9)))

    def test_starts_and_ends(self):
        for condition, (period, masked, idle) in data.RULES.items():
            seq = data.schedule(condition)
            known = [t for t, _, skip in seq if not skip]
            self.assertEqual(known, list(range(-6, 7, period)))
            self.assertEqual([t for t, covered, skip in seq if covered and not skip],
                             [t for t in known if masked and 0 < t < 6])
            self.assertTrue(all(not skip for _, _, skip in seq) or idle)
            self.assertEqual(sum(skip for _, _, skip in seq), 6 if idle else 0)

    def test_membership_and_greedy(self):
        box, alt = (128, 1, 150, 80), (144, 20, 222, 170)
        first = {1: (True, box), 2: (False, alt)}
        last = {2: (False, alt), 1: (True, box)}
        self.assertEqual(list(data.pairs(first, last)), [(0, 1, (True, True, True, True))])
        self.assertEqual(data.bind([box, alt], [[.4, *box], [.41, *box], [.349, *alt]]), {0: 1})
        self.assertEqual(data.bind([box], [[.35, *box], [.35, *box]]), {0: 0})
        with self.assertRaises(ValueError):
            bands_score.validate_rows([[.4, *box], [.7, *box]])

    def test_no_lookalike_credit(self):
        results = [methods.classify(a, b, m, {4, 6}) for a, b, m in (
            (None, 6, {}), (1, 6, {}), (1, 6, {1: -1}), (1, 6, {1: 4}),
            (1, 6, {1: 7}), (1, 6, {1: 6}))]
        self.assertEqual(results, list(range(6)))
        self.assertEqual(methods.connect({1: 3, 2: 4}, {0: 4}), {1: -1, 2: 0})
        with self.assertRaises(ValueError):
            methods.connect({0: 1, 1: 1}, {})
        with self.assertRaises(ValueError):
            methods.validate({0: 2, 1: 2}, [1, 2], [0, 1, 2])


class Study(unittest.TestCase):
    def test_publication(self):
        d = audit.verify()
        self.assertEqual((d["frames"], d["masks"], d["crops"]), (2963, 2275, 41904))
        self.assertEqual(bands_preview.verify()["start"], d["start"])
        for key, expected in (("17", (432, 128, 63, 96, 36, 3)), ("24", (279, 125, 84, 104, 22, 2))):
            p = d["cameras"][key]["models"]["scale"]["primary"]
            self.assertEqual(tuple(p[v] for v in ("references", "paired", "oc", "arc", "gain", "loss")),
                             expected)

            j = p["postHocBothStarted"]
            self.assertEqual((j["eligible"], j["oc"], j["arc"]),
                             (92, 63, 77) if key == "17" else (97, 84, 86))
            self.assertEqual(j["arc"]-j["oc"]+j["gainedFromWithheld"]-j["lostToWithheld"],
                             p["delta"])

    def test_denominators_and_gains(self):
        base = audit.read(audit.TRACE)
        for branch in ("clock", "swap", "mask", "primary", "block", "geometry", "fingerprint", "leak"):
            records = deepcopy(base)
            row = records[0]["counts"]
            if branch == "clock":
                q = row["groups"]["all"]["clock3"]["local"]
                q[2] += 1
                q[5] -= 1
            elif branch == "swap":
                row["paired"]["clear6-mask6"]["oc"][0] += 1
            elif branch == "mask":
                q = row["groups"]["all"]["mask3"]["arc"]
                q[1] += 1
                q[2] -= 1
            elif branch == "primary":
                row["primary"][5][5] += 1
            elif branch == "block":
                row["blocks"]["0"][0] += 1
            elif branch == "geometry":
                row["groups"]["multi"]["clear2"]["byte"][0] = -1
            elif branch == "fingerprint":
                records[1]["imagesSHA256"] = "0"*64
            else:
                row["points"] = []
            with self.subTest(branch=branch), self.assertRaises(ValueError):
                audit.derive(records)

    def test_restricted_keys(self):
        with self.assertRaises(ValueError):
            audit.unique([("x", 1), ("x", 2)])
        with self.assertRaises(ValueError):
            audit.counts([True, 1], 2)
        with self.assertRaises(ValueError):
            audit.collect("same", "same", "merged")


if __name__ == "__main__":
    unittest.main()
