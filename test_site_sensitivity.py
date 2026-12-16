"""Sensitivity counts use the fixed scene rows, including ambiguous rows in the main result."""
import copy
import unittest

from research import site_sensitivity as study


class Sensitivity(unittest.TestCase):
    def test_no_change(self):
        self.assertEqual(study.spread([2]*9, [2]*9),
                         dict(minChange=0, maxChange=0, up=0, same=84, down=0))

    def test_one_influential_scene(self):
        # 56 subsets include a given scene. The other 28 do not.
        for row in range(9):
            a, b = [1]*9, [1]*9
            b[row] += 1
            self.assertEqual(study.spread(a, b),
                             dict(minChange=0, maxChange=1, up=56, same=28, down=0))
            self.assertEqual(study.spread(b, a),
                             dict(minChange=-1, maxChange=0, up=0, same=28, down=56))

    def test_opposite_changes(self):
        a = [2, 0] + [0]*7
        b = [0, 2] + [0]*7
        self.assertEqual(study.spread(a, b),
                         dict(minChange=-2, maxChange=2, up=21, same=42, down=21))

    def test_invalid_counts(self):
        for row in ([0]*10, [0]*8, [0]*8 + [-2], [0]*8 + [True]):
            with self.assertRaises(ValueError):
                study.spread([0]*9, row)


class SavedSensitivity(unittest.TestCase):
    @classmethod
    def setUpClass(cls):
        cls.data = study.trial.derive()

    def test_input_pins_and_groups(self):
        self.assertEqual(study.checked_indices(self.data), (0, 2, 4, 6, 7, 8))
        for key in ("planSHA256", "selectionSHA256", "inputsSHA256"):
            with self.assertRaises(ValueError):
                study.comparisons(dict(self.data, **{key: "0"*64}))
        different = copy.deepcopy(self.data)
        different["scenes"][4]["small"] += 1
        with self.assertRaises(ValueError):
            study.comparisons(different)

    def test_crosscheck(self):
        result = study.comparisons(self.data)
        self.assertEqual(len(result), 320)
        for r in result:
            self.assertEqual(r["references"], 15 if r["subset"] == "small" else 22)
            if r["model"] in ("ppe", "newppe"):
                for side in ("Base", "View"):
                    self.assertEqual(sum(r[k+side] for k in study.STATES), r["references"])
                self.assertNotIn("matchedBase", r)
                self.assertNotIn("up", r)
            else:
                self.assertEqual(r["up"]+r["same"]+r["down"], 84)
                self.assertTrue(0 <= r["matchedView"] <= r["references"])
                if r["layout"] == r["baseline"]:
                    self.assertEqual(r["same"], 84)
                    self.assertEqual(r["matchedBase"], r["matchedView"])
