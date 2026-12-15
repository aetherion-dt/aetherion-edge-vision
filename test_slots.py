"""Checks for the paired channel-order study and its observation windows."""

from copy import deepcopy
from itertools import combinations
from unittest import TestCase

from research import verify_slots as study


def ticks(series):
    return [{"playheadUS": t, "segment": n}
            for n, sequence in enumerate(series) for t in sequence]


class StartWindows(TestCase):
    def test_exhaustive_discrete_reference(self):
        for n in range(1, 10):
            for selection in combinations(range(9), n):
                width = 4
                span = max(0, selection[-1]-width-selection[0])
                # All endpoints are integers, so the midpoint of each unit
                # interval represents its exact length, excluding measure-zero ties.
                hit = sum(sum(start < t < start+width for t in selection) >= 2
                          for start in (selection[0]+i+.5 for i in range(span)))
                self.assertEqual(study.opportunity([selection], width),
                                 {"spanUS": span, "hitUS": hit})

    def test_overlap_and_cuts(self):
        metric = study.channel(ticks([[0, 500000, 1000000, 1500000, 2000000],
                                      [0, 500000, 1000000]]), "playhead")
        self.assertEqual((metric["spanUS"], metric["hitUS"]), (1000000, 1000000))
        self.assertEqual(metric["gapP95US"], 500000)
        self.assertEqual(study.opportunity([[0, 3], [1, 4]], 4), dict(hitUS=0, spanUS=0))
        for segments in ([[1, 1]], [[2, 1]]):
            with self.assertRaises(ValueError):
                study.opportunity(segments, 1)

    def test_repeated_and_reversed_pts_are_not_two_observations(self):
        metric = study.channel(ticks([[0, 1000000, 1000000, 2000000, 0, 1000000, 2000000]]),
                               "playhead")
        self.assertEqual(metric, dict(hitUS=0, spanUS=2000000, gapP95US=1000000, repeats=1, reversals=1))

    def test_decide_with_unrounded_ratios(self):
        def windows(n, d=10**10):
            return dict(hitUS=n, spanUS=d)
        ref = windows(5000000000)
        for amount, ok in [(4500000000, True), (4499999999, False), (4900000000, True)]:
            self.assertIs(study.contrast(windows(amount), ref)["retained"], ok)
        self.assertEqual(study.contrast(windows(0, 0), ref), {"retained": False, "deltaPP": None})
        self.assertFalse(study.contrast(windows(0), windows(0))["retained"])
        self.assertFalse(study.contrast(ref, windows(0))["retained"])

    def test_both_clocks_and_all_other_inputs_must_pass(self):
        def row(slot, policy, actual, gap=True):
            other = dict(hitUS=40, spanUS=100)
            return dict(slot=slot, policy=policy, timing={"otherGaps": gap},
                        playhead=[other, other], frame=[other, dict(other, hitUS=actual)])
        group = [row(1, "pose", 36), row(2, "deadline", 34), row(3, "round", 40),
                 row(4, "reserve", 42, False)]
        study.compare(group)
        self.assertEqual([r["met"] for r in group], [True, False, True, False])
        self.assertEqual([r["baselineSlot"] for r in group], [3]*4)

    def test_all_thresholds_include_equality(self):
        def row(ch, i, kind="other"):
            t = i*(500000 if ch == 4 else 1500000)
            return dict(channel=ch, segment=0, playheadUS=t, frameUS=t, shownUS=t+4000,
                        capturedUS=t, eligible=int(ch == 4), kind=kind)
        run = dict(slot=1, policy="round", cuts=[0]*4, discards=[0]*4)
        rows = [row(c, i) for c in (1, 2, 3) for i in range(40)]
        rows += [row(4, i, "new" if i < 90 else "reused" if i < 102 else "building")
                 for i in range(120)]
        self.assertTrue(all(study.summary(run, rows)["timing"].values()))
        rows[-120]["kind"] = "building"
        rows[1]["playheadUS"] += 1
        after = study.summary(run, rows)
        self.assertFalse(after["timing"]["new"])
        self.assertFalse(after["timing"]["visible"])


class FourChannelTrial(TestCase):
    @classmethod
    def setUpClass(cls):
        cls.trace = study.read(study.TRACES)
        cls.report = study.read(study.REPORT)

    def test_report_and_embedded_tables(self):
        study.check_design()
        self.assertEqual(study.derive(study.TRACES), study.REPORT.read_bytes())
        study.verify_web(self.report)
        self.assertEqual(len(self.report["runs"]), 16)
        self.assertEqual(self.report["totals"]["updates"],
                         sum(len(r["rows"]) for r in self.trace["runs"]))
        for row in self.report["runs"]:
            base = self.report["runs"][row["baselineSlot"]-1]
            self.assertEqual([base["policy"], base["block"]], ["round", row["block"]])
            self.assertEqual(row["met"], all(row["timing"].values()) and
                             all(row["vehicle"][k]["retained"] for k in study.CLOCKS))

    def test_trials_are_not_interchangeable(self):
        r = self.trace["runs"][0]
        self.assertRaises(ValueError, study.parse, r, 1, "reserve")
        self.assertRaises(ValueError, study.parse, r, 5, "round")
        self.assertRaises(ValueError, study.analyze, {**self.trace, "runs": self.trace["runs"][:-1]})
        self.assertRaises(ValueError, study.analyze, {**self.trace, "sourceSHA256": {}})

    def test_invalid_receipts_and_fields(self):
        original = self.trace["runs"][0]
        for edit in [dict(wrong=1), dict(hidden=1), dict(stale=1), dict(cleared=False),
                     dict(samples=1), dict(person="x"), dict(assets=[])]:
            with self.subTest(edit=edit), self.assertRaises(ValueError):
                study.parse({**original, **edit}, 1, "round")
        for j, val in [(0, 0), (3, None), (3, 123), (7, 60000000), (9, -1), (9, True)]:
            r = deepcopy(original)
            r["rows"][0][j] = val
            with self.assertRaises(ValueError):
                study.parse(r, 1, "round")
        r = deepcopy(original)
        r["rows"][0].append("private")
        with self.assertRaises(ValueError):
            study.parse(r, 1, "round")
        r = deepcopy(original)
        next(t for t in r["rows"] if t[0] == 2)[9] = 1
        with self.assertRaises(ValueError):
            study.parse(r, 1, "round")
