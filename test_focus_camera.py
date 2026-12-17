"""A passing report must be traceable to six complete, distinct runs."""
from copy import deepcopy
from pathlib import Path
from tempfile import TemporaryDirectory
import unittest

from research import verify_focus_camera as camera


class FocusCameraTests(unittest.TestCase):
    @classmethod
    def setUpClass(cls):
        cls.rows = camera.read(camera.TRACES)
        cls.plan = camera.read(camera.ROOT / camera.PLAN_PATH)

    def test_reproducible_summary(self):
        report = camera.verify()
        self.assertEqual(report["runs"], 6)
        self.assertEqual(report["runDurationMS"], 30 * 60 * 1000)
        self.assertEqual(report["reconnected"], 36)
        self.assertEqual(report["stale"], 0)
        self.assertEqual([k["count"] for k in report["interruptions"]], [12, 6, 6, 6, 6])

    def test_excludes_short_duplicate_and_partial_trials(self):
        with self.assertRaises(ValueError):
            camera.analyze(self.rows[:-1])
        rows = deepcopy(self.rows)
        rows[3] = rows[0]
        with self.assertRaisesRegex(ValueError, "Repeated trace"):
            camera.analyze(rows)
        for change in (dict(short=True), {"pass": False}, dict(requests=True),
                       dict(trials=self.rows[0]["trials"][:-1]), dict(browser="n/a"),
                       dict(errors=1), dict(blocked=1), dict(mode="webkit-cpu"),
                       dict(name="unexpected"), dict(runner="0"*64)):
            with self.subTest(change=next(iter(change))), self.assertRaises(ValueError):
                camera.analyze([dict(self.rows[0], **change), *self.rows[1:]])

    def test_bad_timing_and_stale_results(self):
        for change in (dict(elapsedMS=1799999), dict(stale=1), dict(wrongSource=1),
                       dict(unexpected=1), dict(engine={"gpu": 0, "cpu": 0})):
            rows = deepcopy(self.rows)
            rows[1]["summary"].update(change)
            with self.subTest(change=change), self.assertRaises(ValueError):
                camera.analyze(rows)
        for index, change in [(0, dict(atMS=0)), (0, dict(priorUpdates=0)),
                              (1, dict(clearMS=1001)), (2, dict(clearMS=4501)),
                              (3, dict(kind="hidden")), (4, dict(recoverMS=25001)),
                              (5, dict(clearMS=-1)), (5, dict(atMS=1799999)),
                              (1, dict(path="unexpected"))]:
            rows = deepcopy(self.rows)
            rows[0]["trials"][index].update(change)
            with self.subTest(change=change), self.assertRaises(ValueError):
                camera.analyze(rows)

    def test_no_unverified_input_fields(self):
        for index in (0, 3):
            rows = deepcopy(self.rows)
            rows[index]["inputs"]["extra"] = "0"*64
            with self.assertRaises(ValueError):
                camera.analyze(rows)
        with self.assertRaises(ValueError):
            camera.unique([("same", 0), ("same", 1)])
        with TemporaryDirectory() as d:
            with self.assertRaises(ValueError):
                camera.collect("../incoming", Path(d))


if __name__ == "__main__":
    unittest.main()
