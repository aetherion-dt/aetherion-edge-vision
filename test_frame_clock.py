"""Recompute the published clock pilot and challenge timing boundaries."""
from copy import deepcopy
from unittest import TestCase

from research import verify_frame_clock as timing


class FrameTime(TestCase):
    @classmethod
    def setUpClass(cls):
        cls.input = timing.read(timing.TRACES)

    def test_replay_and_web_page(self):
        report = timing.derive(timing.TRACES)
        self.assertEqual(report, timing.REPORT.read_bytes())
        result = timing.read(timing.REPORT)
        timing.verify_web(result)
        self.assertEqual(len(result["trials"]), 4)
        self.assertEqual(result["measuredSources"], 44)
        self.assertEqual(result["stale"], 0)
        self.assertEqual(sum(c["updates"] for c in result["channels"]), result["summary"]["updates"])

    def test_reject_stale_extra_or_missing_data(self):
        for field, value in (("stale", 1), ("hidden", 1), ("running", False), ("cleared", False),
                             ("policy", "pose"), ("samples", 0), ("assets", []), ("name", "test")):
            trial = {**self.input["runs"][0], field: value}
            with self.subTest(field=field), self.assertRaises(ValueError):
                timing.verify_trial(trial, 1)
        with self.assertRaisesRegex(ValueError, "source manifest"):
            timing.analyze({**self.input, "sourceSHA256": {}})

    def test_unknown_frame_nonfinite_or_inverted_clocks(self):
        for index, value in ((0, True), (1, -1), (2, 99_000_000), (3, 100), (4, float("nan")),
                             (5, 70_000_000), (6, -90_000_000), (7, 60_000_000), (8, "bad")):
            trial = deepcopy(self.input["runs"][0])
            trial["rows"][0][index] = value
            with self.subTest(index=index), self.assertRaises(ValueError):
                timing.verify_trial(trial, 1)

    def test_clock_pairs_and_threshold(self):
        def row(frame, media, segment=0, slot=1):
            return dict(channel=4, segment=segment, slot=slot, frameUS=frame, playheadUS=media,
                        capturedUS=100, completedUS=400, shownUS=350, kind="building")
        rows = [row(0,25000), row(0,30000), row(0,0,segment=1), row(0,0,slot=2),
                row(None,1,slot=2)]
        s = timing.statistics(rows)
        self.assertEqual((s["paired"], s["unavailable"], s["halfFrameOrMore"]), (4,1,2))
        self.assertEqual((s["distinctFramesWithinSegments"],s["repeatedWithinSegments"]), (3,1))
        self.assertEqual(s["completionToDomUS"]["p50"], -50)
        self.assertEqual(s["absoluteDifferenceUS"]["p50"], 0)
        self.assertEqual(s["absoluteDifferenceUS"]["p95"], 30000)
        gaps = timing.gap_sensitivity([row(0,0), row(550000,560000), row(1150000,1110000),
                                       row(0,0,segment=1), row(None,1,segment=1)])
        self.assertEqual((gaps["eligiblePairs"], gaps["breakPlayheadOnly"],
                          gaps["breakFrameOnly"], gaps["missingFramePairs"]), (2,1,1,1))
