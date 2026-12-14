"""Check published camera samples and measurement scope without accessing cameras."""

import hashlib
import json
import unittest
from pathlib import Path
from quickstart import public_path


class DispatchTests(unittest.TestCase):
    def test_manifest(self):
        meta = json.loads(Path("media/dispatch.json").read_text())
        self.assertEqual(set(meta), {"deck", "rig", "puri", "gate"})
        for name, row in meta.items():
            self.assertTrue(
                row["source"].startswith("https://commons.wikimedia.org/wiki/File:")
            )
            self.assertTrue(
                row["terms"].startswith("https://creativecommons.org/licenses/")
            )
            clip = public_path("/media/" + name + ".mp4")
            self.assertEqual(
                hashlib.sha256(clip.read_bytes()).hexdigest(), row["sha256"]
            )
            self.assertTrue(public_path("/media/" + name + ".jpg").is_file())
        for f in [
            "dispatch.html",
            "dispatch.js",
            "dispatch-worker.js",
            "media/dispatch.json",
            "outputs/dispatch.json",
        ]:
            self.assertTrue(public_path("/" + f).is_file())

    def test_counts(self):
        report = json.loads(Path("outputs/dispatch.json").read_text())
        self.assertEqual(report["hz"], 5)
        for k, expected in {
            "deck": [0, 0, 45],
            "rig": [44, 0, 45],
            "puri": [0, 0, 12],
            "gate": [0, 43, 2],
        }.items():
            rows = report["rows"][k]
            self.assertEqual(len(rows), 45)
            self.assertTrue(
                all(
                    len(row) == 3 and all(type(n) is int and n >= 0 for n in row)
                    for row in rows
                )
            )
            self.assertEqual([sum(n >= 2 for n in c) for c in zip(*rows)], expected)
