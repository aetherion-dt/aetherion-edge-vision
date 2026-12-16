"""Checks for height bands on the two-view reference set."""
from copy import deepcopy
from decimal import Decimal
import json
from unittest import TestCase

from research import scale_strata as bins


class Boundaries(TestCase):
    def test_original_units(self):
        self.assertEqual([bins.group(n) for n in (
            Decimal(".1"), 20, 20.001, Decimal(40), Decimal("40.01"), 60, 61)],
            [0, 0, 1, 1, 2, 2, 3])
        for v in (0, -1, float("nan"), float("inf")):
            with self.assertRaises(ValueError):
                bins.group(v)

    def test_pairs_and_equal_totals(self):
        h = [0]*16
        h[0] = 1
        h[1] = 2
        h[2] = 2
        h[4] = 2
        h[15] = 3
        self.assertEqual(bins.summary(h), [10, 5, 5, 5, 3, 2, 2, 2, 2])
        for value in (False, .01, -2, 48):
            with self.assertRaises(ValueError):
                bins.summary(h[:15]+[value])

    def test_keep_larger_box_in_assignment(self):
        # The prediction fits both references. It belongs to the larger one.
        big = [500, 100, 550, 222]
        small = [500, 110, 550, 220]
        boxes = [(True, small), (False, big)]
        outputs = dict(full=[(.35, big)], halves=[(.349, small)],
                       squares=[(.35, small)], grid=[(.45, big), (.4, small)])
        hist = bins.count(boxes, [2, 3], outputs)
        self.assertEqual(sum(map(sum, hist)), 1)
        self.assertEqual(hist[2][12], 1)
        with self.assertRaises(ValueError):
            bins.count(boxes, [3, 2], outputs)
        with self.assertRaises(ValueError):
            bins.count(boxes, [2, 3], {})

    def test_preselected_sizes(self):
        p = bins.protocol()
        self.assertEqual(p['countsByCamera'], {'17': [26, 10, 1], '24': [20, 18, 7]})
        self.assertEqual(bins.HEIGHTS[24], [19, 19, 7])
        self.assertEqual(bins.group(Decimal("20.000000000000001")), 1)
        self.assertEqual(bins.group(float("20.000000000000001")), 0)


class Saved(TestCase):
    @classmethod
    def setUpClass(cls):
        cls.primary = bins.base.derive()
        cls.supplement = json.loads(bins.SAVED.read_bytes())

    def test_size_and_direction(self):
        rows, controls = bins.unpack(self.supplement, self.primary)
        self.assertEqual((len(rows), len(controls)), (18, 18))
        for row in rows+controls:
            self.assertEqual(len(row), len(bins.COLUMNS))
            n, full, halves, overlap, tiles, add, drop, same_add, same_drop = row[4:]
            self.assertEqual(overlap-full, add-drop)
            self.assertEqual(overlap-halves, same_add-same_drop)
            self.assertLessEqual(max(full, halves, overlap, tiles), n)

    def test_drift_and_extra_fields_rejected(self):
        cases = []
        for k in ("sourceSHA256", "planSHA256", "codeSHA256"):
            cases.append({**self.supplement, k: "0"*64})
        cases.append({**self.supplement, "details": []})
        cases.append({**self.supplement, "binary64": self.supplement["records"]})
        fake = deepcopy(self.supplement)
        fake["records"][0]["positions"] = []
        cases.append(fake)
        fake = deepcopy(self.supplement)
        row = fake["records"][1]["hist"][0]
        i = next(i for i, v in enumerate(row) if v)
        row[i] -= 1
        row[(i+1) % 16] += 1
        cases.append(fake)
        for item in cases:
            with self.assertRaises(ValueError):
                bins.unpack(item, self.primary)
