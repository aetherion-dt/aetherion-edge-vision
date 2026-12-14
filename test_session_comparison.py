"""Preserve preselected windows, test counterbalancing and expose disagreements."""

import unittest
from datetime import datetime, timedelta, timezone
import json
from research.compare_sessions import compare_block
from research.run_session_controls import PLAN, schedule


def example(delay):
    stamp = datetime(2026, 1, 1, tzinfo=timezone.utc)
    info = dict(
        browser="test",
        cadenceSeconds=30,
        scheduled=40,
        plan="source",
        cleanStop=True,
        traceSHA256="example",
    )
    first = 40

    def rows(start, shift):
        return {
            i: dict(
                offset=30_000*i,
                frame=4*((7*i+2) % 40),
                elapsed=700+(shift if i!=0 else 30),
                ms=[360+shift, 600+shift],
                hits=[3,4], strictHits=2,
            )
            for i in range(start, start+40)
        }

    old = (info.copy(), stamp, rows(first, 0))
    new = (info.copy(), stamp + timedelta(seconds=first*30+delay), rows(0, -21))
    return old, new, {"target": "before" if delay < 0 else "after", "slots": [40, 79]}


class PairedSessions(unittest.TestCase):
    def test_direction_and_timing(self):
        for gap in (-5, 5):
            d = compare_block(*example(gap))
            self.assertEqual(d["gapMS"], [gap*1000]*2)
            m = d["measures"]["seekToDisplayMS"]
            self.assertEqual(m["deltaRange"], [-21, 30])
            self.assertEqual(m["deltaMedianExcludingFirst"], -21)
            self.assertEqual(m["deltaIQR"], [-21, -21])
            self.assertEqual(d["frameCount"], 40)

    def test_count_differences_are_reported(self):
        a, b, plan = example(5)
        b[2][2]["strictHits"] = 1
        self.assertEqual(compare_block(a, b, plan)["changedFrames"], [b[2][2]["frame"]])

    def test_schedule(self):
        mark = datetime(2026, 1, 1, tzinfo=timezone.utc)
        setup = dict(kind="setup", minutes=450, cadence=30, plan="source", clip="mdina", start=mark.isoformat())
        plan = json.loads(PLAN.read_bytes())
        a, b = schedule(setup, plan, 2.75)
        early, adjusted = schedule(setup, plan, 2.75, 7.5)
        self.assertEqual(early, a)
        self.assertEqual(adjusted, (840, b[1]-4.75, 20))
        self.assertEqual(a, (760, mark.timestamp()+760*30+5-2.75, 20))
        self.assertEqual(b, (840, mark.timestamp()+840*30-5-2.75, 20))
        with self.assertRaises(ValueError):
            schedule(dict(setup, minutes=1), plan, 2.75)

    def test_bad_windows(self):
        for gap in (0, -13, 13):
            with self.assertRaises(ValueError):
                compare_block(*example(gap))
        for issue in ("late", "missing", "wrongFrame", "order", "channel"):
            a, b, plan = example(5)
            if issue == "late":
                b[2][3]["offset"] += 13_000
            if issue == "missing":
                del a[2][61]
            if issue == "wrongFrame":
                b[2][6]["frame"] = 99
            if issue == "order":
                plan["target"] = "before"
            if issue == "channel":
                b[0]["plan"] = "transformer"
            with self.subTest(issue=issue), self.assertRaises(ValueError):
                compare_block(a, b, plan)
