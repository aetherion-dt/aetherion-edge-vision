"""Ensure the moving excerpt keeps the entire clock and stays out of independent evaluation."""
from hashlib import sha256
import json
from pathlib import Path
from unittest import TestCase
from quickstart import public_path
from unittest.mock import patch
from research import field_intake, field_exposure, site_excerpt as sample


class MovingExcerpt(TestCase):
    def test_geometry_and_time(self):
        doc = sample.audit()
        sequence = doc['ptsMS']
        self.assertEqual((len(sequence), sequence[0], sequence[-1]), (250, 0, 9986))
        self.assertEqual(set(b - a for a, b in zip(sequence, sequence[1:])), {40, 41})
        self.assertEqual(doc["originOffsetMS"], 14999)
        self.assertEqual(doc["stillMS"], 8503)
        self.assertEqual(doc["durationMS"], 10027)
        self.assertEqual(doc["cropXYWH"], [550, 110, 960, 540])
        self.assertEqual(doc["license"], "CC BY 4.0")
        self.assertEqual(doc["doi"], "10.17632/ww7rt2rnk6.1")
        self.assertTrue(set(doc["assets"]) < set(json.loads((sample.ROOT/'public-files.json').read_bytes())))
        self.assertFalse(set(doc["assets"]) & field_exposure.snapshot()["assets"].keys())

    def test_narrow_routes(self):
        for name in sample.FILES:
            self.assertEqual(public_path('/' + name), sample.ROOT/name)
        for name in ['other.mp4', 'slab.mp4.part', 'source.jpg', '..%2Fslab.mp4']:
            self.assertIsNone(public_path('/media/field/' + name))

    def test_never_unseen(self):
        doc = sample.audit()
        active = field_intake.current_history()
        for digest in [doc['originSHA256']] + [v['sha256'] for v in doc['assets'].values()]:
            self.assertIn(digest, active[1])
            with self.assertRaisesRegex(ValueError, "Previously used"):
                field_intake.inspect_source(Path('missing'), digest, active)
        with patch.object(field_exposure, 'EXCERPT', 'wrong'), self.assertRaises(ValueError):
            field_intake.current_history()
        with patch.object(sample, 'STOP', 621), self.assertRaises(ValueError):
            sample.audit()

    def test_crop_design(self):
        doc = sample.recipe()
        plan = json.loads((sample.ROOT/'research/crop-stability-plan.json').read_bytes())
        for path, digest in plan["pins"].items():
            self.assertEqual(sha256((sample.ROOT/path).read_bytes()).hexdigest(), digest)
        self.assertEqual(plan["source"]["frames"], len(doc["ptsMS"]))
        self.assertEqual(plan["source"]["sample"], sample.MOVIE)
        self.assertEqual(plan["source"]["doi"], doc["doi"])
        self.assertEqual(plan["views"]["crop"], [320, 180, 320, 180])
        self.assertEqual(plan["shifts"], [[0,0], [4,0], [-4,0], [0,4], [0,-4]])
