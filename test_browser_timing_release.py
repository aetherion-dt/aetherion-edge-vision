"""Offline integrity tests on the browser timing data release."""
import csv
import gzip
import json
from pathlib import Path
import tempfile
import unittest
from unittest.mock import patch

from research import verify_browser_timing as timing


class TimingReleaseTests(unittest.TestCase):
    def test_reproduce_all(self):
        rebuilt = timing.verify()
        self.assertEqual(len(rebuilt), 5)
        index = list(csv.DictReader(rebuilt["trace-index.csv"].decode().splitlines()))
        self.assertEqual(len({r["sha256"] for r in index}), 70)
        self.assertEqual(sum(int(r["updates"]) for r in index), 385193)
        self.assertEqual(sum(int(r["seconds"]) for r in index), 12150)
        minutes = list(csv.DictReader(rebuilt["minute-totals.csv"].decode().splitlines()))
        self.assertEqual(sum(int(r["updates"]) for r in minutes), 268187)
        # The 11th minute of WASM repeat 1 is linked from the timing demo.
        moment = next(r for r in minutes if (r["trial"], r["channel"], r["minute"]) == ("1", "4", "11"))
        self.assertEqual(round(int(moment["visible"]) / int(moment["eligible"]) * 100, 1), 41.3)

    def test_changed_bytes_and_extra_gzip_member(self):
        name = "regression/01.json.gz"
        raw = (timing.BASE / name).read_bytes()
        with self.assertRaisesRegex(ValueError, "SHA-256"):
            timing.decode_trace(raw[:-1], timing.digest(raw), name)
        joined = raw + gzip.compress(b"extra", mtime=0)
        with self.assertRaisesRegex(ValueError, "gzip"):
            timing.decode_trace(joined, timing.digest(joined), name)

    def test_unexpected_fields(self):
        name = "regression/01.json.gz"
        entry = json.loads(gzip.decompress((timing.BASE / name).read_bytes()))
        entry["extra"] = []
        raw = gzip.compress(json.dumps(entry).encode(), mtime=0)
        with self.assertRaisesRegex(ValueError, "schema"):
            timing.decode_trace(raw, timing.digest(raw), name)

    def test_missing_and_unexpected_trial(self):
        suite = "regression"
        source = timing.BASE / suite
        report = json.loads((timing.ROOT / "outputs/cadence.json").read_bytes())
        with tempfile.TemporaryDirectory() as temp:
            root = Path(temp).resolve()
            manifest = root / "manifest.json"
            manifest.write_bytes((source / manifest.name).read_bytes())
            with self.assertRaisesRegex(ValueError, "trace"):
                timing.read_manifest(root, suite, report)
            for name in source.glob("*.json.gz"):
                (root / name.name).touch()
            self.assertEqual(len(timing.read_manifest(root, suite, report)), 10)
            (root / "99.json.gz").touch()
            with self.assertRaisesRegex(ValueError, "trace"):
                timing.read_manifest(root, suite, report)
            data = json.loads(manifest.read_bytes())
            data["jobs"].reverse()
            manifest.write_text(json.dumps(data))
            with self.assertRaisesRegex(ValueError, "trial order"):
                timing.read_manifest(root, suite, report)

    def test_changed_table_and_qa_file(self):
        with tempfile.TemporaryDirectory() as temp, patch.object(timing, "calculate") as calc:
            root = Path(temp).resolve()
            with patch.object(timing, "BASE", root):
                (root / "all-channels.csv").write_bytes(b"changed")
                calc.return_value = {"all-channels.csv": b"original"}
                with self.assertRaisesRegex(ValueError, "table differs"):
                    timing.verify()
                calc.return_value = {}
                (root / "quality-checks.csv").write_bytes(b"changed")
                with self.assertRaisesRegex(ValueError, "QA record"):
                    timing.verify()


if __name__ == "__main__":
    unittest.main()
