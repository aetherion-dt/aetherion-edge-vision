import hashlib
import json
import unittest
from collections import Counter
from pathlib import Path
from quickstart import public_path


class SceneTests(unittest.TestCase):
    def test_scenes(self):
        data = json.loads(public_path("/media/scenes.json").read_text())
        self.assertEqual(
            Counter(v["mode"] for v in data.values()), dict(fire=2, ppe=2, fall=3)
        )
        self.assertEqual(len({r["sha256"] for r in data.values()}), 7)
        for name, meta in data.items():
            clip = public_path(f"/media/{name}.mp4")
            self.assertEqual(
                hashlib.sha256(clip.read_bytes()).hexdigest(), meta["sha256"]
            )
            self.assertTrue(public_path(f"/media/{name}.jpg").is_file())
            self.assertTrue(4 < meta["seconds"] <= 9)
            self.assertTrue(
                meta["terms"].startswith("https://creativecommons.org/licenses/")
            )
            for suffix in ["", ".ja", ".ko"]:
                self.assertIn(
                    meta["source"], Path(f"media/SOURCES{suffix}.md").read_text()
                )
