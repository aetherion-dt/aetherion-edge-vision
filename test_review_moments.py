"""Validate the public examples without needing a GPU or downloaded weights."""
import unittest

from research import review_moments as review


class ReviewMomentsTests(unittest.TestCase):
    @classmethod
    def setUpClass(cls):
        cls.data = review.read(review.DEST)

    def test_published_inputs(self):
        self.assertEqual(self.data["kind"], "precomputed-public-examples")
        self.assertIs(self.data["holdout"], False)
        self.assertEqual(self.data["fps"], 20)
        self.assertEqual(self.data["inputs"], {p: review.digest(p) for p in review.SOURCES})
        self.assertIn(review.digest(review.DEST), (review.ROOT / "incident.js").read_text())
        files = list(review.MEDIA) + [
            "incident.js", "incident-copy.js", "incident-view.js", "incident-board.js",
            "incident.css", "outputs/review-moments.json", "outputs/focus-examples.json",
        ]
        inventory = (review.ROOT / "public-files.json").read_text()
        for name in files:
            self.assertIn('"' + name + '"', inventory)

    def test_only_public_frames(self):
        self.assertEqual(set(self.data), {"kind", "holdout", "fps", "inputs", "schema", *review.CLIPS})
        self.assertEqual(self.data["bridge"], review.bridge())
        self.assertEqual(self.data["backward"], review.pose())
        self.assertEqual(self.data["tipper"], review.truck())
        self.assertEqual([s["frame"] for s in self.data["bridge"]], [180, 120])
        self.assertEqual(self.data["backward"]["frame"], 76)
        self.assertEqual(self.data["backward"]["startsMS"]["instant"], 4200)

    def test_rounding_does_not_change_the_cutoff(self):
        truck = self.data["tipper"]
        rows = truck["models"]
        self.assertEqual(truck["frame"], 112)
        for item in rows:
            self.assertAlmostEqual(item["iou"], review.intersection(truck["reference"], item["box"]))
        self.assertEqual(round(rows[1]["iou"], 2), .5)
        self.assertEqual([sum(r["iou"] >= v for r in rows) for v in (.5, .49)], [1, 2])

    def test_flame_needs_both_location_and_score(self):
        self.assertEqual([r["frame"] for r in self.data["windsor"]], [80, 140])
        for row, expected in zip(self.data["windsor"], (True, False)):
            self.assertEqual(set(row), {"frame", "boxes", "reference"})
            for item in row["boxes"]:
                self.assertEqual(set(item), {"box", "score", "iou"})
                self.assertAlmostEqual(item["iou"], review.intersection(row["reference"], item["box"]))
            best = max(row["boxes"], key=lambda item: item["iou"])
            self.assertGreaterEqual(best["iou"], .5)
            self.assertEqual(best["score"] >= .25, expected)
            self.assertEqual(any(b["score"] >= .25 and b["iou"] >= .5 for b in row["boxes"]), expected)
            self.assertTrue(any(b["score"] >= .25 for b in row["boxes"]))


if __name__ == "__main__":
    unittest.main()
