"""Regression tests for the offline motor timer and the published excerpts."""
import json
import os
import unittest
from collections import Counter
from datetime import datetime, timedelta
from io import StringIO
from pathlib import Path
from unittest.mock import Mock

from research.industry_events import Row, alarms, build, evaluate, fit, pair, segments

RESULT = Path(__file__).parent / "research" / "industry-events.json"


def row(second, active=(), me=0, he=0, ue=0):
    state = tuple(v for c in range(6) for v in (int(c in active), 0))
    return Row(datetime(2021, 1, 2) + timedelta(seconds=second), state, me, he, ue)


class TimerTest(unittest.TestCase):
    def test_clock_boundaries(self):
        header = ["Timestamp"] + [s+str(c) for c in range(1, 7) for s in ("C", "LS")]
        lines = [",".join(header + ["ME", "HE", "UE"])]
        for t in (0, 60, 60, 59, 120):
            lines.append(str(row(t).time) + ",0"*15)
        path = Mock()
        path.open.return_value = StringIO("\n".join(lines))
        audit = Counter()
        self.assertEqual([len(b) for b in segments(path, audit)], [3, 1, 1])
        self.assertEqual(audit, dict(reversals=1, ties=1, long_gaps=1))

    def test_training_excludes_errors_and_partial_runs(self):
        all_on = range(6)
        sample = [row(0, all_on), row(10), row(11, all_on), row(13),
                  row(14, all_on), row(20, all_on, he=1), row(24), row(25, all_on)]
        self.assertEqual(fit([sample]), ([2]*6, [1]*6))

    def test_cooldown_and_marker_independence(self):
        block = [row(0), row(1, [0, 2]), row(5), row(11, [1]), row(15)]
        kept, suppressed = alarms(block, [3]*6)
        self.assertEqual(suppressed, 1)
        self.assertEqual([entry[0] for entry in kept], [row(4).time, row(14).time])
        self.assertEqual(alarms([r._replace(me=1) for r in block], [3]*6)[0], kept)
        self.assertEqual(alarms(block, [4]*6), ([], 0))

    def test_no_cross_gap_or_marker_reuse(self):
        block = [row(0), row(1, [0]), row(8), row(9, me=1), row(10, me=1),
                 row(11), row(12, me=1), row(13)]
        self.assertEqual(pair(block, alarms(block, [2]*6)[0]), ({3: 0, 6: None}, []))
        _, metrics = evaluate([block[:3], block[3:]], [2]*6)
        self.assertEqual([metrics[k] for k in ("ME_start", "miss", "false")], [1, 1, 1])

    def test_held_out_results_and_excerpt_schema(self):
        self.assertLess(RESULT.stat().st_size, 150000)
        data = json.loads(RESULT.read_text(encoding="utf-8"))
        m = data["metrics"]
        self.assertEqual((m["train_rows"], m["test_rows"]), (104235, 115658))
        self.assertEqual((m["hit"], m["miss"], m["false"], m["ME_start"]), (51, 16, 1074, 12))
        self.assertAlmostEqual(m["precision"], m["hit"]/m["alarms"], places=6)
        self.assertAlmostEqual(m["recall"], m["hit"]/m["flags"], places=6)
        self.assertEqual([c["kind"] for c in data["cases"]], ["hit", "miss", "false", "control"])
        for c in data["cases"]:
            events = c["events"]
            self.assertTrue(1 <= c["channel"] <= 6)
            self.assertEqual(events[0][0], 0)
            self.assertEqual(events[-1][-1], 0)
            self.assertTrue(all(len(r) == 14 for r in events))
            self.assertTrue(all(0 <= b[0]-a[0] <= 60 for a, b in zip(events, events[1:])))
            flags = [r[0] for r in events if r[-1]]
            self.assertEqual(c["flag"], flags[0] if flags else None)
            self.assertEqual(bool(flags), c["kind"] in ("hit", "miss"))
            self.assertEqual(c["alarm"] is not None, c["kind"] in ("hit", "false"))
            if c["alarm"] is not None:
                k = c["channel"] - 1
                rise = next(r[0] for r in events if r[1+2*k])
                self.assertAlmostEqual(c["alarm"], rise+m["thresholds_s"][k])
                self.assertLess(c["alarm"], events[-1][0])

    @unittest.skipUnless(os.getenv("ENAS_CSV"), "Optional original CSV")
    def test_reproduce_from_source(self):
        self.assertEqual(build(Path(os.environ["ENAS_CSV"])), json.loads(RESULT.read_text(encoding="utf-8")))
