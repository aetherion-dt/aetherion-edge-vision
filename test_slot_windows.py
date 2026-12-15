"""Additional sampling analysis and the frozen monitor used by the main study."""

from itertools import combinations
from pathlib import Path
from tempfile import TemporaryDirectory
from unittest import TestCase
from unittest.mock import patch

from research import slot_windows as windows, clock_replay

study = windows.study


class WindowIntegration(TestCase):
    def test_selection_never_treats_same_time_as_a_new_frame(self):
        self.assertEqual(windows.integrate([[0, 4, 4, 8, 12]], 4), [8, 8, 0])
        self.assertEqual(windows.integrate([[0, 2, 4, 6], [0, 2, 4, 6]], 4), [4, 4, 4])
        self.assertEqual(windows.integrate([[], [1], [1, 2], [3, 4]], 4), [0, 0, 0])
        with self.assertRaises(ValueError):
            windows.integrate([[2, 0]], 3)
        for wrong in [0, True, 1.4, -1]:
            with self.assertRaises(ValueError):
                windows.integrate([[0, 10]], wrong)

    def test_exhaustive_single_and_double_start_lengths(self):
        for length in range(1, 9):
            for stamps in combinations(range(8), length):
                for width in [1, 2, 3, 4, 5]:
                    span = max(0, stamps[-1]-stamps[0]-width)
                    half = [stamps[0]+n+.5 for n in range(span)]
                    counts = [sum(lo < value < lo+width for value in stamps) for lo in half]
                    self.assertEqual(windows.integrate([stamps], width),
                                     [span, sum(n >= 1 for n in counts), sum(n >= 2 for n in counts)])

    def test_reset_but_no_cross_loop_windows(self):
        def row(segment, stamp):
            return dict(segment=segment, frameUS=stamp*250000)
        s = [row(1, 0), row(1, 2), row(1, 4), row(1, 6)]
        self.assertEqual(windows.feed(s+s, "frame")[2], [1000000]*3)
        self.assertEqual(windows.feed(s+[row(2, 8)], "frame")[2], [500000]*3)

    def test_secondary_report_and_web(self):
        raw = windows.study.read(windows.OUTPUT)
        self.assertEqual(windows.derive(), windows.OUTPUT.read_bytes())
        windows.verify_web(raw)
        self.assertEqual(len(raw["runs"]), 16)
        self.assertEqual(raw["traceSHA256"], study.sha(study.TRACES))
        for r in raw["runs"]:
            for key in study.CLOCKS:
                self.assertEqual(len(r[key]), 3)
                for series in r[key]:
                    self.assertEqual(len(series), 5)
                    for span, one, two in series:
                        self.assertTrue(0 <= two <= one <= span)
        mismatch = {**raw, "traceSHA256": "0"*64}
        with self.assertRaises(ValueError):
            windows.verify_web(mismatch)


class SlotVersion(TestCase):
    def test_snapshot_only_for_measured_revision(self):
        trace = study.read(study.TRACES)
        for name, digest in study.PANEL.items():
            self.assertEqual(study.sha(study.local_source(trace, name)), digest)
            for other in (None, "0"*40):
                self.assertEqual(study.local_source({**trace, "revision": other}, name), study.ROOT/name)
            with TemporaryDirectory() as d:
                root = Path(d).resolve()
                (root/(name+".txt")).write_text("replacement")
                with patch.object(study, "ARCHIVE", root), self.assertRaisesRegex(ValueError, "snapshot"):
                    study.local_source(trace, name)

    def test_restore_only_public_files_and_required_source_material(self):
        files, pins = clock_replay.slot_sources()
        self.assertEqual(set(pins), study.SOFTWARE)
        self.assertFalse(any(k.startswith(("work/", ".git/", "/")) or ".." in Path(k).parts or
                             k.endswith((".onnx", ".pt", ".env", ".avi")) for k in files))
        for name in pins:
            self.assertEqual(study.sha(files[name]), pins[name])
        self.assertEqual(files["slot-order.js"], files["research/slot-v1/slot-order.js.txt"])
        with TemporaryDirectory() as d:
            chosen = {"slot-order.css": files["slot-order.css"]}
            known = {"slot-order.css": pins["slot-order.css"]}
            with patch.object(clock_replay, "slot_sources", return_value=(chosen, known)):
                root = Path(d).resolve()
                dest, count = clock_replay.stage("trial", root, slots=True)
                self.assertEqual(count, 1)
                self.assertEqual(study.sha(dest/"slot-order.css"), known["slot-order.css"])
                with self.assertRaises(ValueError):
                    clock_replay.stage("trial", root, slots=True)
