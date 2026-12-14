"""Public pilot reproducibility checks. No weight downloads."""

import json
from pathlib import Path
import unittest


def read(name):
    return json.loads(Path("outputs", name + ".json").read_text())


class RangeTests(unittest.TestCase):
    def test_slice(self):
        data = read("range")
        samples = data["samples"]
        ids = {s["id"] for s in samples}
        self.assertEqual(len(ids), 100)
        self.assertTrue(ids.isdisjoint(r["id"] for r in read("vehicle-pairs")))
        self.assertEqual(len(data["models"]), 6)
        for j in range(6):
            counts = [s["scores"][j] for s in samples]
            self.assertEqual(sum(a + c for a, b, c, d, e in counts), 505)
            self.assertEqual(sum(d + e for a, b, c, d, e in counts), 276)
            self.assertEqual(sum(a + c == 0 for a, b, c, d, e in counts), 20)
            self.assertTrue(all(d <= a and e <= c for a, b, c, d, e in counts))
        for s, row in zip(samples, read("precision")["samples"], strict=True):
            self.assertEqual(row["id"], s["id"])
            self.assertEqual(row["dfine"]["counts"], s["scores"][2])
        for frames in data["clips"].values():
            for i, r in enumerate(frames):
                self.assertAlmostEqual(r["t"], i / 5)
                self.assertEqual(len(r["pairs"]), 6)

    def test_filtered(self):
        mon = read("monitor")
        for key, seq in read("signals").items():
            r = mon["flame"][key]
            self.assertEqual(r["raw"], sum(bool(x) for x in seq))
            self.assertEqual(r["stable"], sum(bool(x) for x in r["filtered"]))
            for raw, filtered in zip(seq, r["filtered"], strict=True):
                for box in filtered:
                    self.assertIn(box, raw)
                    self.assertGreaterEqual(box[0], 0.5)
        self.assertEqual([x["skip"] for x in mon["links"]], [0, 0, 1, 1, 2, 2])

    def test_retrieval(self):
        for row in read("moments"):
            self.assertEqual(len({v["clip"] for v in row["peaks"]}), 5)
            for item in row["peaks"]:
                self.assertTrue(Path("media", item["clip"] + ".mp4").is_file())
                self.assertGreaterEqual(item["t"], 0)


class StarterTests(unittest.TestCase):
    def test_public_only(self):
        from quickstart import public_path

        for path in [
            "/work/events.sqlite3",
            "/.git/config",
            "/research/search.py",
            "/media/../work/x.json",
            "/work/file.mp4",
            "/work/foo.js",
        ]:
            self.assertIsNone(public_path(path))
        self.assertEqual(public_path("/?a=2").name, "index.html")
        self.assertEqual(public_path("/media/works.mp4").name, "works.mp4")
