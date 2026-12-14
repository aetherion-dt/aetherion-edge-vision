"""Consistency checks for the recorded four-channel playback measurement."""
import json
from pathlib import Path
import unittest


class RecordedChannels(unittest.TestCase):
    @classmethod
    def setUpClass(cls):
        path = Path(__file__).resolve().parent / "outputs/four-streams.json"
        cls.run_data = json.loads(path.read_bytes())

    def test_scope_and_source_manifest(self):
        data = self.run_data
        self.assertEqual(data["durationSeconds"], 35 * 60)
        self.assertEqual(data["playbackRate"], 1)
        self.assertTrue(data["startedAfterFourFresh"])
        self.assertTrue(data["metadataOnly"])
        self.assertFalse(data["webGPU"])
        self.assertTrue(data["cleanStop"])
        self.assertEqual(data["graphCount"], 4)
        self.assertEqual(data["blocked"], 0)
        self.assertEqual(data["pageErrors"], 0)
        expected = [("roof", "fire"), ("tipper", "vehicle"),
                    ("crane", "ppe"), ("forward", "multi")]
        self.assertEqual([(c["clip"], c["model"]) for c in data["channels"]], expected)
        names = {"dispatch-worker.js", "dispatch.js", "dispatch.html", "browser-models.json"}
        names.update(f"media/{clip}.mp4" for clip, _ in expected)
        self.assertEqual(set(data["sources"]), names)
        for digest in data["sources"].values():
            self.assertRegex(digest, r"^[0-9a-f]{64}$")
        self.assertGreater(sum(data["states"].values()), 0)
        for key, count in data["states"].items():
            self.assertEqual(len(key.split("/")), 4)
            self.assertGreater(count, 0)

    def test_minute_totals_and_gap_statistics(self):
        data = self.run_data
        for item in data["channels"]:
            with self.subTest(clip=item["clip"]):
                bins = item["perMinute"]
                self.assertEqual(len(bins) * 60, data["durationSeconds"])
                self.assertTrue(all(isinstance(n, int) and n >= 0 for n in bins))
                self.assertEqual(sum(bins), item["n"])
                self.assertAlmostEqual(item["hz"], sum(bins) / data["durationSeconds"], 3)
                for key in ("workerMS", "updateGapMS"):
                    stats = item[key]
                    self.assertTrue(0 <= stats["p50"] <= stats["p95"] <= stats["max"])
                total_gaps = item["n"] - 1
                self.assertTrue(0 <= item["aboveStaleLimit"] <= item["aboveOneSecond"] <= total_gaps)
                for key, limit in (("aboveStaleLimit", 3500), ("aboveOneSecond", 1000)):
                    self.assertEqual(item[key] > 0, item["updateGapMS"]["max"] > limit)
