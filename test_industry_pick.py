"""Regression checks for the recorded pick and independent image labels."""
import json
import os
import unittest
from collections import Counter
from pathlib import Path

MEDIA = Path(__file__).resolve().parent / "media" / "industry"
DATA = json.loads((MEDIA / "pick.json").read_text())


class PickReplay(unittest.TestCase):
    def test_missing_observations(self):
        frames = DATA["frames"]
        self.assertEqual((DATA["fps"], len(frames)), (30, 140))
        self.assertEqual([i for i, v in enumerate(frames) if v[0] is None],
                         [51, 52, 126, 127, 131, 132])
        for x, y, area, naive in frames:
            if x is None:
                self.assertEqual((y, area), (None, 0))
            else:
                self.assertTrue(0 <= x < 1280 and 0 <= y < 560 and area > 0)
        x, y, _, naive = frames[44]
        self.assertGreater(abs(naive[0] - x), 120)

    def test_views_belong_to_separate_jobs(self):
        groups = DATA["groups"]
        self.assertNotIn(DATA["id"], groups)
        self.assertEqual(len(groups), 13)
        totals = Counter()
        for job, views in groups.items():
            self.assertEqual(set(views), set("1234"))
            for camera, category in views.items():
                img = MEDIA / f"{job}-{camera}.jpg"
                self.assertTrue(img.read_bytes().startswith(b"\xff\xd8"))
                totals[category] += 1
        self.assertEqual(totals, {"multi_pick": 14, "nominal": 22, "package_defect": 16})
        jobs = [g for g in groups.values() if "multi_pick" in g.values()]
        self.assertEqual((len(jobs), sum(g["2"] != "multi_pick" for g in jobs)), (5, 2))

    @unittest.skipUnless(os.getenv("ARMBENCH_ROOT"), "Optional original recording")
    def test_source_clip(self):
        from research.industry_pick import ID, track
        clip = Path(os.environ["ARMBENCH_ROOT"]) / "arm" / f"{ID}.mp4"
        self.assertEqual(track(clip), DATA["frames"])
