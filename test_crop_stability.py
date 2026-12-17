"""Check the frozen study, paired results and anonymous counts without weights."""
from itertools import product
from unittest import TestCase
from unittest.mock import patch

from quickstart import public_path
from research import verify_crop_stability as trial


class CropStability(TestCase):
    @classmethod
    def setUpClass(cls):
        cls.batch = trial.read(trial.TRACE)
        cls.report = trial.verify()

    def test_sources_and_route(self):
        self.assertEqual(trial.sha(trial.PLAN.read_bytes()), trial.PIN)
        self.assertEqual(self.report['predictions'], 2 * 2 * 5 * 250)
        self.assertEqual(self.report['trace'], trial.sha(trial.TRACE.read_bytes()))
        script = (trial.ROOT / 'camera-study.js').read_text()
        self.assertIn(trial.sha(trial.PUBLIC.read_bytes()), script)
        self.assertIn(self.report['excerpt'], script)
        self.assertIsNone(public_path("/research/crop-stability-runs.json"))
        self.assertEqual(trial.PUBLIC, public_path("/outputs/crop-stability.json"))
        self.assertTrue(all(name in self.batch["code"] for name in trial.FILES))
        self.assertEqual(len(self.batch['rows']), 250)

    def test_results(self):
        for key, expected, blocks in [
            ("fall", (103, 103, 39, 23), (1, 6, 17, 15, 0)),
            ("multi", (15, 15, 8, 0), (0, 0, 8, 0, 0)),
        ]:
            row = self.report["models"][key]
            self.assertEqual(tuple(row[m]["crop"] for m in trial.LEVEL), expected)
            self.assertEqual(tuple(b["gained"] for b in row["blocks"]), blocks)
            self.assertEqual(row["levels"]["wide"], "0"*250)
            for k, n in zip(trial.LEVEL, expected):
                self.assertEqual(row[k], dict(wide=0, crop=n, gained=n, net=n, lost=0, both=0, neither=250-n))
            for view in trial.VIEWS:
                detail = row['byShift'][view]
                self.assertEqual(len(detail["matches"]), 250)
                for i, col in enumerate(zip(*detail["matches"])):
                    self.assertEqual(sum(x>0 for x in col), detail["frameTotals"][i])
                    self.assertEqual(sum(col), detail["pairTotals"][i])

    def test_paired_bidirectional(self):
        self.assertEqual(trial.compare([6, 5, 1, 2, 0], [6, 1, 5, 3, 2], 5),
                         dict(wide=2, crop=2, both=1, gained=1, lost=1, neither=2, net=0))
        with self.assertRaises(ValueError):
            trial.tables([5]*250, [5]*249)

    def test_invalid_counts(self):
        for bad in (True, -1, 1.25, 8401, "1", None):
            with self.assertRaises(ValueError):
                trial.counts([bad], 1)
        for invalid in [
            [[0]*5, [1]*5, [1]*4, [0, 0, 0, 0, 1]],
            [[1]*5, [1]*5, [0]*4, [0]*5],
            [[1]*5, [1]*5, [0]*4, [0, 1, 0, 0, 0]],
            [[2]*5, [1]*5, [2]*4, [0, 0, 0, 0, 1]],
        ]:
            with self.assertRaises(ValueError):
                trial.level(invalid)
        # The totals agree, but one of two torsos needs all four votes.
        with self.assertRaisesRegex(ValueError, "Impossible vote assignment"):
            trial.level([[2]*5, [2]*5, [2, 2, 1, 0], [0, 1, 0, 0, 1]])

    def test_exhaustive_two_torsos(self):
        # Two distinct torsos each have two votes. The frame cannot earn four.
        self.assertEqual(trial.level([[2]*5, [2]*5, [1]*4, [0, 0, 2, 0, 0]]), 4)
        for votes in product((0, 1), repeat=8):
            cols = [a+b for a, b in zip(votes[:4], votes[4:])]
            n = [sum(votes[:4]), sum(votes[4:])]
            hist = [n.count(i) for i in range(5)]
            self.assertEqual(trial.level([[2]*5, [2]*5, cols, hist]), 2+max(n))

    def test_reject_edited_artifacts(self):
        with patch.object(trial, "PIN", "0"*64), self.assertRaises(ValueError):
            trial.verify()
        for changed in [dict(engine="webgpu"), dict(schema=True), dict(threads=2), dict(extra=1),
                        dict(rows=[]), dict(plan="0"*64), dict(code={}), dict(rgba="")]:
            with self.assertRaises(ValueError):
                trial.derive(dict(self.batch, **changed))
        with patch.object(trial, "PUBLIC", trial.TRACE), self.assertRaises(ValueError):
            trial.verify()
