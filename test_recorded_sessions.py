"""Check published timing summaries against their per-frame and paired counts."""

from hashlib import sha256
import json
from pathlib import Path
from statistics import median
import unittest


class RecordedSessions(unittest.TestCase):
    def setUp(self):
        self.data = json.loads(Path("outputs/browser-endurance.json").read_bytes())
        spec = Path("research/session-age-plan.json").read_bytes()
        self.plan = json.loads(spec)
        self.assertEqual(self.data["planSHA256"], sha256(spec).hexdigest())

    def test_counter_totals(self):
        self.assertEqual(self.data["builds"][1], self.plan["revision"])
        self.assertEqual(len(self.data["longRuns"]), 2)
        for r in self.data["longRuns"]:
            self.assertEqual(r["status"], "complete")
            self.assertEqual(r["missed"] + r["overruns"], 0)
            self.assertTrue(r["cleanStop"])
            self.assertEqual(r["changedFrames"], [])
            self.assertEqual(r["observed"], r["scheduled"])
            self.assertEqual(r["minutes"] * 60, r["scheduled"] * r["cadenceSeconds"])
            seen = {f: cells for f, cells in r["frameCounts"]}
            self.assertEqual(set(seen), set(range(0, 160, 4)))
            self.assertTrue(all(len(cells) == 1 for cells in seen.values()))
            self.assertEqual(sum(cells[0][-1] for cells in seen.values()), r["observed"])
            if r["plan"] == "source":
                self.assertEqual(r["rescored"], r["observed"])
                changed = sum(n for [[a, b, strict, n]] in seen.values() if b != strict)
                self.assertEqual(changed, r["rescoreChanged"])

    def test_matched_recomputations(self):
        blocks = self.data["paired"]
        self.assertEqual(len(blocks), len(self.plan["fresh"]))
        counts = {f: cells[0][:-1] for f, cells in self.data["longRuns"][1]["frameCounts"]}
        for block, target in zip(blocks, self.plan["fresh"]):
            self.assertEqual(block["slots"], target["slots"])
            self.assertEqual(block["order"], target["target"])
            self.assertEqual(len(block["rows"]), 40)
            self.assertEqual(len({row[0] for row in block["rows"]}), 40)
            self.assertEqual(block["changedFrames"], [])
            sign = 1 if block["order"] == "after" else -1
            for i, row in enumerate(block["rows"]):
                self.assertEqual(len(row), len(self.data["columns"]))
                frame = 4 * ((7 * (i + block["slots"][0]) + 2) % 40)
                self.assertEqual(row[0], frame)
                self.assertTrue(0 < sign * row[1] <= 12_000)
                self.assertEqual(row[8:11], counts[frame])
                self.assertEqual(row[11:], counts[frame])
            for n, measure in enumerate(("seekToDisplayMS", "workerAMS", "workerBMS")):
                series = block["measures"][measure]
                aged = [row[2 + 2*n] for row in block["rows"]]
                fresh = [row[3 + 2*n] for row in block["rows"]]
                diffs = [b - a for a, b in zip(aged, fresh)]
                self.assertEqual(series["aged"], median(aged))
                self.assertEqual(series["fresh"], median(fresh))
                self.assertEqual(series["deltaMedian"], median(diffs))
                self.assertEqual(series["deltaMedianExcludingFirst"], median(diffs[1:]))
                self.assertEqual(series["deltaRange"], [min(diffs), max(diffs)])
