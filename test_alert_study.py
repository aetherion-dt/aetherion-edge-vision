"""Offline fixtures for event scoring. No private pose files required."""
import json
import unittest
from pathlib import Path

import numpy as np
from research import alert_labels as labels, alert_score as score, alert_study as study

ROOT = Path(__file__).resolve().parent


class TimingLabels(unittest.TestCase):
    def test_common_video_tree(self):
        inventory = {str(i)+".mp4": str(i) for i in range(160)}
        raw = json.dumps(dict(sha="a", truncated=False,
                              tree=[dict(path=k, type="blob", sha=v)
                                    for k, v in inventory.items()]))
        self.assertEqual(labels.video_tree(raw, "a", inventory), {})
        with self.assertRaises(ValueError):
            labels.video_tree(raw, "a", {**inventory, "4.mp4": "other"})
        with self.assertRaises(ValueError):
            labels.video_tree(raw, "b", inventory)
        with self.assertRaises(ValueError):
            labels.read_csv(b"unverified", "0", "0")

    def test_label_rules(self):
        ref = labels.reference
        self.assertEqual(ref("Falling (BW)[1 to 2]; Fall (SW)[ 2 to 3.5]", True, 3200),
                         ((1000, 3200), "fall", 1, 1))
        self.assertEqual(ref("Fall (BW[0.2 to 1.7]", True, 2000)[0], (200, 1700))
        self.assertEqual(ref("Standing [1 to 2]", False, 3000)[1], "daily")
        for s in ("Fall (FW)", "Fall (SW)[1 4]", "Fall (SW) [1 to 2]; Fall (BW)"):
            self.assertEqual(ref(s, True, 5000)[1], "missing")
        for s in ("Fall (BW)[2 to 1]", "Walking [1 to 2]",
                  "Fall (SW)[0 to 1]; Fall (SW)[2 to 3]"):
            with self.assertRaises(ValueError):
                ref(s, True, 4000)
        with self.assertRaises(ValueError):
            ref("Falling (BW)[1 to 2]", False, 3000)


class EventMath(unittest.TestCase):
    def test_one_to_one_and_tie(self):
        self.assertEqual(score.best_match((0, 1000), [(0, 300), (700, 1000)], .3), 0)
        self.assertIsNone(score.best_match((0, 1000), [(0, 299)], .3))
        self.assertEqual(score.best_match((0, 1000), [(0, 300), (600, 1000)], .3), 600)
        self.assertIsNone(score.best_match((1000, 2000), [(0, 1000)], .1))

    def test_merge_does_not_cross_long_break(self):
        end = 1400
        labels = ["fall", "margin", "fall", "daily", "missing", "fall", "fall"]
        ticks = list(range(0, end, 200))
        self.assertEqual(score.merge(ticks, labels, 200, end), [(0, 600), (1000, 1400)])
        counts, delay = score.one((200, 600), end, ticks, labels, 200, .3)
        self.assertEqual((counts["tp"], counts["fp"], delay), (1, 1, -200))
        self.assertEqual(score.merge([0, 500], ["fall"]*2, 200, 700), [(0, 700)])
        self.assertEqual(score.merge([0, 501], ["fall"]*2, 200, 701), [(0, 200), (501, 701)])

    def test_no_decision_and_unobserved(self):
        held = score.one((200, 400), 800, [200, 600], ["warmup", "fall"], 400, .3)
        unseen = score.one((20, 150), 800, [200, 600], ["daily", "daily"], 400, .3)
        report = score.aggregate([held, unseen])
        self.assertEqual((report["fn"], report["unsampled"], report["noDecision"]), (2, 1, 2))
        self.assertEqual((report["noAlarm"], report["lowOverlap"]), (1, 1))
        self.assertEqual(report["holds"]["warmup"], 1)
        self.assertEqual(report["holdRate"], .25)
        self.assertIsNone(report["delayMS"]["median"])

    def test_zero_denominators_and_prefix(self):
        clear = score.one(None, 400, [0, 200], ["daily"]*2, 200, .3)
        no_events = score.aggregate([clear])
        self.assertIsNone(no_events["precision"])
        self.assertIsNone(no_events["recall"])
        alarms = score.one(None, 600, [0, 400], ["fall", "fall"], 400, .3)
        self.assertEqual(alarms[0]["dailyAlarms"], 1)
        positives = score.one((0, 600), 600, [0, 400], ["fall", "fall"], 400, .3)
        self.assertEqual(positives[1], 0)
        out = score.aggregate([clear, alarms, positives])
        self.assertEqual(out["precision"], .5)
        self.assertEqual(out["delayMS"]["nonnegativeMedian"], 0)
        self.assertEqual(score.percentile([0, 200, 400], .9), 360)

    def test_bad_grids(self):
        for grid, states in (([0, 300], ["fall", "fall"]), ([0, 200], ["fall"]),
                             ([0, 200], ["wrong", "daily"])):
            with self.assertRaises(ValueError):
                score.one(None, 400, grid, states, 200, .3)


class Inputs(unittest.TestCase):
    def test_margin_and_tie(self):
        self.assertEqual(study.decide(np.array([0, 0, 0, 0, 0])), "margin")
        self.assertEqual(study.decide(np.array([.05, 0, 0, 0, 0])), "fall")
        self.assertEqual(study.decide(np.array([.01, 0, .1, 0, 0])), "daily")
        with self.assertRaises(ValueError):
            study.decide(np.ones(5)*np.nan)

    def test_geometry_mask_and_reset(self):
        p = [[.5, .78, .9] for _ in range(12)]
        p[0:2] = [[.2, .55, .9], [.25, .55, .9]]
        self.assertIsNone(study.clean(p, .35))
        self.assertEqual(study.geometry(study.clean(p, 0)), "fall")
        batch = [study.sequence([p, p, p, None, None, p, None, p, p],
                                dict(stride=1, phase=0, bottom=0), {})]
        study.tcn(batch)
        first = batch[0][2]["tcn16"]
        self.assertEqual([s if s in ("missing", "warmup") else "decided" for s in first],
                         ["warmup", "warmup", "decided", "missing", "missing",
                          "warmup", "missing", "warmup", "decided"])
        prefix = [study.sequence([p, p, p], dict(stride=1, phase=0, bottom=0), {})]
        study.tcn(prefix)
        self.assertEqual(prefix[0][2]["tcn16"], first[:3])

    def test_public_numbers(self):
        study.integrity()
        report = json.loads((ROOT / "outputs/alert-study.json").read_bytes())
        for name, h in report["files"].items():
            self.assertEqual(study.source.digest(ROOT / "research" / name), h)
        self.assertTrue(report["matchingInputs"])
        self.assertEqual(report["sources"], dict(fall=61, daily=65, missing=2, clipped=1, joined=1))
        for results in report["results"].values():
            for m in report["methods"]:
                loose, base, strict = [results[key][m] for key in ("0.1", "0.3", "0.5")]
                self.assertTrue(loose["tp"] >= base["tp"] >= strict["tp"])
                for row in (loose, base, strict):
                    self.assertEqual(row["tp"]+row["fn"], 61)
                    self.assertEqual(row["fn"], row["noAlarm"]+row["lowOverlap"])
                    self.assertEqual(row["tp"]+row["fp"], base["predictions"])
                    self.assertEqual(sum(row["holds"].values()), base["held"])
        self.assertEqual(report["results"]["full"]["0.3"]["tcn16"]["tp"], 0)
        self.assertEqual(report["retrospective"]["duration"]["full"]["tcn16"]
                         ["shorterThanThirtyPercent"], 48)


if __name__ == "__main__":
    unittest.main()
