"""Small in-memory checks for the aggregate-only site scale audit."""

from collections import Counter
from hashlib import md5, sha256
from io import BytesIO
import json
from pathlib import Path
import tempfile
import unittest

from research.site_scale import distribution, nearest, projection, scalar_metadata, scan, verify


class ScaleTest(unittest.TestCase):
    def test_grouping_is_per_file_and_order_independent(self):
        rows = [
            b"2 ignored person 99 25 20 55 80\n",
            b"3 x helmet 2 3 5 4\n",
            b"2 unused person 78 25 20 55 80\n",
            b"2 unused helmet 25 20 55 80\n",
            b"4 x helmet 2 3 5 4\n",
        ]
        stats, hist = scan(rows)
        self.assertEqual((stats["keys"], stats["keysWithPerson"], stats["keysWithSeveral"]), (3, 1, 1))
        self.assertEqual(stats["decreases"], 1)
        self.assertEqual(stats["duplicates"], {"helmet": 0, "person": 1})
        self.assertEqual(hist, {"helmet": {1: 2, 60: 1}, "person": {60: 2}})
        self.assertNotIn("ignored", json.dumps(stats))
        self.assertNotIn("unused", json.dumps(stats))
        second, _ = scan(rows[:1])
        self.assertEqual(second["duplicates"]["person"], 0)
        reverse, h = scan(rows[::-1])
        self.assertEqual(reverse["keysWithSeveral"], 1)
        self.assertEqual(h, hist)

    def test_rows_and_geometry_have_different_denominators(self):
        stats, hist = scan([
            b"\n",
            b"0 n person 2 -1 30 30 70",
            b"1 x person 4 5 30 6 30",
            b"2 n helmet 0 1 1920 3",
            b"2 n vest 0 1 1919 1079",
        ])
        self.assertEqual(stats["rows"], 4)
        self.assertEqual(stats["excluded"], {"person": 2, "helmet": 1})
        self.assertEqual(stats["keysWithPerson"], 2)
        self.assertEqual(distribution(hist["person"])["rows"], 0)
        self.assertIsNone(nearest(hist["helmet"], 50))

    def test_strict_nonrounded_projection_and_endpoint_sensitivity(self):
        hist = Counter({23: 5, 24: 6, 25: 9})
        self.assertEqual(projection(hist, [640, 1920], [8, 24]), [[5, 20], [0, 5]])
        self.assertEqual(projection(hist, [640, 1920], [8, 24], True), [[0, 20], [0, 0]])
        self.assertEqual([nearest(hist, q) for q in (10, 50, 90)], [23, 24, 25])

    def test_bad_columns_and_empty_members(self):
        for rows in [[], [b"1 a person 1 2 3 4"], [b"1 a helmet 8 4 6 5 4"],
                     [b"-1 b person 0 2 3 4 5"], [b"0 b helmet x y z v"]]:
            with self.subTest(rows=rows), self.assertRaises(ValueError):
                scan(rows)

    def test_version_guard(self):
        with tempfile.TemporaryDirectory() as d:
            f = Path(d) / "example"
            f.write_bytes(b"first")
            spec = dict(name="example", bytes=5, md5=md5(b"first", usedforsecurity=False).hexdigest(),
                        sha256=sha256(b"first").hexdigest())
            verify(f, spec)
            f.write_bytes(b"other")
            with self.assertRaises(ValueError):
                verify(f, spec)

    def test_scalar_fields_only(self):
        import numpy as np

        dest = BytesIO()
        np.savez(dest, frame_count=35, fps=30.0, requested_duration_seconds=2,
                 extraction_complete=False, actor_features=np.array([1.0, 2.0]),
                 relative_path="/never/export")
        summary = scalar_metadata(dest.getvalue())
        self.assertIsNone(summary["decoded_frame_count"])
        self.assertIs(summary["extraction_complete"], False)
        self.assertNotIn("relative_path", summary)
        self.assertNotIn("actor_features", summary)
        bad = BytesIO()
        np.savez(bad, frame_count=[35], fps=30.0)
        with self.assertRaises(ValueError):
            scalar_metadata(bad.getvalue())


if __name__ == "__main__":
    unittest.main()
