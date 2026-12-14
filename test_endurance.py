"""Small generated traces exercise the long-running browser report without models."""

import unittest

from research.summarize_endurance import quantiles, summarize


def trace(n=60):
    setup = dict(kind="setup", minutes=n / 6, cadence=10, clip="mdina", provider="WASM", browser="test")
    samples = [
        dict(
            kind="sample", slot=i, n=i+3, offset=i*10_000, elapsed=400+i,
            frame=((i*7+2)%40)*4, hits=[4, 7], ms=[230, 333], heap=None,
            workers=True, skipped=0, violations=0,
        )
        for i in range(n)
    ]
    end = dict(kind="finish", elapsed=n*10_000, stopped=True, errors=[], blocked=[], skipped=0, violations=0)
    return [setup, *samples, end]


class EnduranceReport(unittest.TestCase):
    def test_visits_and_cost(self):
        a = summarize(trace(), include_samples=True)
        self.assertEqual(a["status"], "complete")
        self.assertEqual(a["seekToDisplayMS"], dict(p50=429.5, p95=456.05, max=459))
        self.assertEqual(a["observed"], 60)
        self.assertEqual(a["distinctFrames"], 40)
        self.assertEqual(len(a["columns"]), len(a["samples"][0]))
        self.assertEqual(a["workerMS"][1], quantiles([333]))
        self.assertIsNone(a["pageHeapBytes"])
        self.assertEqual(a["changedFrames"], [])
        self.assertEqual(sum(p[2] for _, groups in a["frameCounts"] for p in groups), 60)

    def test_partial_and_failed(self):
        records = trace(2)[:-1]
        with self.assertRaises(ValueError):
            summarize(records)
        self.assertEqual(summarize(records, partial=True)["status"], "partial")
        with self.assertRaises(ValueError):
            summarize(records+[{"kind":"failed","name":"TimeoutError"}], partial=True)

    def test_skip_and_late(self):
        records = trace(5)
        del records[2]
        for r in records[2:]:
            r.update(skipped=1, violations=1)
        records[2]["elapsed"] = 10000
        a = summarize(records)
        self.assertEqual(a["status"], "review")
        self.assertEqual((a["missed"], a["overruns"]), (1, 1))
        # An early exit before a final slot is still a missing observation.
        records = trace(5)
        del records[-2]
        self.assertEqual(summarize(records)["missed"], 1)

    def test_source_rescore(self):
        records = trace()
        records[0]["plan"] = "source"
        for sample in records[1:-1]:
            sample["strictHits"] = 6
        a = summarize(records, include_samples=True)
        self.assertEqual(a["rescored"], a["rescoreChanged"])
        self.assertEqual(a["samples"][0][-1], 6)
        self.assertEqual(len(a["columns"]), len(a["samples"][0]))
        records[2]["strictHits"] = 8
        with self.assertRaises(ValueError):
            summarize(records)

    def test_count_drift(self):
        records = trace()
        records[41]["hits"][1] = 8
        report = summarize(records)
        self.assertEqual(report["changedFrames"], [8])
        self.assertEqual(report["status"], "review")

    def test_tamper_detection(self):
        for idx, key, value in (
            (-1, "blocked", ["other"]),
            (-1, "stopped", False),
            (-1, "elapsed", 2000),
            (2, "frame", 8),
            (2, "slot", 0),
            (2, "n", 3),
            (2, "ms", [230]),
            (2, "hits", [4, None]),
            (2, "skipped", 1),
            (2, "workers", False),
        ):
            with self.subTest(key=key):
                rows = trace()
                rows[idx][key] = value
                with self.assertRaises(ValueError):
                    summarize(rows)
