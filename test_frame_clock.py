"""Recompute the published clock pilot and challenge timing boundaries."""
from copy import deepcopy
from pathlib import Path
from tempfile import TemporaryDirectory
from unittest import TestCase
from unittest.mock import patch

from research import clock_replay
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

    def test_exact_pilot_revision_uses_archived_file_only(self):
        source = timing.local_source(self.input, "dispatch.js")
        self.assertEqual(timing.sha(source), self.input["sourceSHA256"]["dispatch.js"])
        for revision in [None, "0" * 40]:
            self.assertEqual(timing.local_source({**self.input, "revision": revision}, "dispatch.js"),
                             timing.ROOT/"dispatch.js")
        with TemporaryDirectory() as d:
            modified = Path(d).resolve() / "modified.txt"
            modified.write_bytes(source.read_bytes() + b" ")
            for name in timing.PILOT_INPUTS:
                if name != "dispatch.js":
                    sibling = modified.parent / (name + ".txt")
                    sibling.write_bytes(timing.local_source(self.input, name).read_bytes())
            with patch.object(timing, "PILOT_SCRIPT", modified), self.assertRaisesRegex(ValueError, "Changed pilot"):
                timing.analyze(self.input)
        wrong = {**self.input["sourceSHA256"], "dispatch.js": "0" * 64}
        with self.assertRaises(ValueError):
            timing.analyze({**self.input, "sourceSHA256": wrong})

    def test_replay_workspace_is_separate_and_public(self):
        files, expected = clock_replay.sources()
        self.assertEqual(len(expected), 46)
        self.assertEqual(files["dispatch.js"], timing.PILOT_SCRIPT)
        for key, digest in timing.PILOT_INPUTS.items():
            self.assertEqual(timing.sha(files[key]), digest)
            self.assertEqual(files[key], files["research/clock-v1/" + key + ".txt"])
        self.assertFalse(any(k.startswith(("work/", ".git/")) or k.endswith(".onnx") for k in files))
        self.assertFalse(any(Path(k).is_absolute() or ".." in Path(k).parts for k in files))
        with TemporaryDirectory() as d:
            root = Path(d).resolve()
            for name in [".", "../escape", "work/another", ""]:
                with self.assertRaises(ValueError):
                    clock_replay.stage(name, root)
            # A small fixture exercises copying, exact hashes and the no-replace guarantee.
            chosen = {"dispatch.js": timing.PILOT_SCRIPT}
            pins = {"dispatch.js": timing.PILOT_SHA}
            with patch.object(clock_replay, "sources", return_value=(chosen, pins)):
                path, count = clock_replay.stage(root=root)
                self.assertEqual((path, count), (root/"work/clock-v1", 1))
                self.assertEqual(timing.sha(path/"dispatch.js"), timing.PILOT_SHA)
                with self.assertRaises(ValueError):
                    clock_replay.stage(root=root)
                pins["dispatch.js"] = "0" * 64
                with self.assertRaises(ValueError):
                    clock_replay.stage("wrong", root)
                self.assertFalse((root/"work/wrong").exists())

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
