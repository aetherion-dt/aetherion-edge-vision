"""Boundary cases for comparing two sets of predictions. No truth labels are used."""

from copy import deepcopy
from pathlib import Path
import json
import unittest

from research import video_input_report as report


def box(x1=0, x2=1, label="CAR", p=.9):
    return [label, x1, 0, x2, 1, p]


def pixels(count, changed, total):
    return dict(pixels=count, changed=changed, l1=total)


class PairedPredictionTests(unittest.TestCase):
    def test_plan_reuses_six_diagnostics(self):
        self.assertEqual(report.PLAN["ticks"], [40, 80])
        cases = report.PLAN["inputs"]
        self.assertEqual(len({e["clip"] for e in cases}), 6)
        for entry in cases:
            src = report.LEDGER["clips"][entry["clip"]]
            self.assertGreater(src["frames"], 82)
            self.assertEqual(len(src["origin"]), 1)
        self.assertEqual(len(report.PLAN["pairs"]), 6)
        pinned = json.loads((Path(__file__).parent/"research/browser-input-plan.json").read_bytes())
        self.assertEqual(pinned["modelSHA256"], [x["sha256"] for x in report.PLAN["detectors"]])

    def test_count_match_and_location_match_are_distinct(self):
        equal = report.compare([box()], [box()], .35)
        self.assertEqual((equal["outcome"], equal["pairs"]), ("matched", [[0, 0, 1]]))
        self.assertEqual(report.compare([box(0, .2)], [box(.7, 1)], .35)["outcome"], "shifted")
        self.assertEqual(report.compare([box()], [box(label="BUS")], .35)["outcome"], "shifted")
        self.assertEqual(report.compare([], [], .35)["outcome"], "empty")
        self.assertEqual(report.compare([box(.7, .7)], [box(.7, .7)], .35)["outcome"], "shifted")

    def test_iou_and_cutoff_are_inclusive(self):
        self.assertEqual(report.iou(box(), box(x2=.5)), .5)
        point = report.compare([box(p=.35)], [box(x2=.5, p=.51)], .35)
        self.assertEqual(point["pairs"], [[0, 0, .5]])
        self.assertEqual(report.compare([box(p=.35)], [box(p=.51)], .51)["outcome"], "countChanged")
        self.assertFalse(report.compare([box()], [box(x2=.499999)], .35)["pairs"])

    def test_greedy_matching_removes_both_sides(self):
        cases = report.compare([box(), box()], [box(x2=.8), box(), box(x2=.2)], .35)
        self.assertEqual(cases["pairs"], [[0, 1, 1], [1, 0, .8]])
        self.assertEqual(cases["rightOnly"], [2])
        self.assertEqual(cases["leftOnly"], [])
        self.assertEqual(cases["outcome"], "countChanged")

    def test_roi_clipping_and_original_indices(self):
        full = [box(0, .2), box(.1, .8), box(.8, 1)]
        result = report.compare(full, [["CAR", .25, .25, .75, .75, .9]], .35, True)
        self.assertEqual((result["left"], result["right"], result["pairs"]), (1, 1, [[1, 0, 1]]))

    def test_pixel_units_and_padding(self):
        report.validate_stats(pixels(8, 1, 765), 8)
        for stats in [pixels(8, 1, 766), pixels(8, 0, 1), pixels(8, 9, 9), pixels(8, 1.2, 3.6)]:
            with self.assertRaises(ValueError):
                report.validate_stats(stats, 8)
        sample = dict(tick=40, smoothing="low", sourceArea=[328.125, 0, 303.75, 540],
                      encodedArea=[328, 0, 304, 540], models={})
        audit = dict(source={"width": 2160, "height": 3840}, exactReplica=True)
        for key, h in (("scale", 360), ("rtv4", 640)):
            regions = [dict(full=pixels(640**2, 0, 0), rect=[219, (640-h)//2, 202, h],
                            viewportContent=pixels(202*h, 0, 0)) if b != "crop" else None
                       for a, b in report.PLAN["pairs"]]
            sample["models"][key] = dict(paths={k: dict(sha256="1"*64, boxes=[]) for k in report.PLAN["branches"]},
                                         diffs=regions)
        report.check_observation(sample, dict(task="Person"), audit, 40)
        invalid = deepcopy(sample)
        invalid["models"]["scale"]["diffs"][0]["full"].update(changed=1, l1=5)
        with self.assertRaisesRegex(ValueError, "equality"):
            report.check_observation(invalid, dict(task="Person"), audit, 40)


if __name__ == "__main__":
    unittest.main()
