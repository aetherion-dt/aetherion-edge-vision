"""Recheck the time grid and its assumptions without redistributing the archive."""
from collections import Counter
from hashlib import sha256
from importlib.util import find_spec
import json
from unittest import TestCase, skipUnless
from unittest.mock import patch

from research import indoor_clock as clock


class IndoorClock(TestCase):
    @classmethod
    def setUpClass(cls):
        cls.metadata = clock.sources()
        cls.grid = json.loads(clock.GRID.read_bytes())
        cls.plan = json.loads((clock.HERE / "indoor-plan.json").read_bytes())

    def test_pins(self):
        for name, expected in self.plan["pins"].items():
            self.assertEqual(sha256((clock.HERE / name).read_bytes()).hexdigest(), expected, name)
        self.assertEqual(self.grid["source"], clock.DIGEST)
        with patch.object(clock, "DIGEST", "bad"), self.assertRaises(ValueError):
            clock.sources()

    def test_provenance(self):
        d = self.metadata
        self.assertEqual(d["version"], 1)
        self.assertTrue(d["doi"].endswith(".v1"))
        self.assertEqual(d["license"], "https://creativecommons.org/licenses/by/4.0/")
        self.assertEqual(len({x["sha256"] for x in d["members"].values()}), 100)
        self.assertEqual(len(clock.videos(d)), 28)
        self.assertEqual(len({r[k] for r in d["records"] for k in ("signals", "clock")}), 66)
        self.assertEqual(len({r["rows"] for r in d["records"]}), 33)
        self.assertEqual(sorted(j for s in d["records"] for j in s["tableRows"]), list(range(2, 40)))
        self.assertEqual(Counter(r["material"] for r in d["records"]), {True: 24, False: 9})
        self.assertEqual(Counter((r["day"], r["material"]) for r in d["records"]),
                         {(2, True): 4, (3, True): 8, (4, True): 1, (8, True): 5,
                          (10, True): 6, (4, False): 4, (10, False): 5})

    def test_sessions(self):
        g = self.grid
        streams = g["streams"]
        self.assertEqual(clock.report(g, self.metadata), self.plan["coverage"])
        self.assertEqual(len(streams), 28)
        for idx, v in enumerate(streams):
            self.assertEqual(v["index"], idx)
            self.assertLessEqual(v["spreadTicks"], 2 * clock.TICK)
            self.assertIn(v["inRange"] - v["decoded"], (0, 1))
            self.assertTrue(0 < v["decoded"] <= v["inRange"] <= v["keyFlags"] <= v["packets"])
            self.assertEqual(v["inRange"] < v["keyFlags"], idx == 25)
        source_frames = set()
        counts = Counter()
        dates = set()
        for record, item in zip(self.metadata["records"], g["series"], strict=True):
            self.assertEqual(record["id"], item["id"])
            self.assertEqual(item["start"] % 5, 0)
            self.assertGreaterEqual(item["start"], record["interval"][0])
            self.assertLessEqual(item["start"] + len(item["slots"]) * 5, record["interval"][1])
            for j, (n, ok, frame) in enumerate(item["slots"]):
                t = item["start"] + j * 5
                self.assertNotIn((record["day"], t), dates)
                dates.add((record["day"], t))
                self.assertTrue(n >= 200 if ok else n >= 0)
                if not ok:
                    counts[record["id"]] += 1
                idx, pts, shift = frame
                stream = streams[idx]
                self.assertEqual(stream["day"], record["day"])
                self.assertIn(shift, [-1, 0, 1])
                self.assertTrue(stream["first"] <= t + 2 + shift <= stream["last"])
                self.assertLessEqual(abs((t + 2 + shift - stream["first"]) * clock.TICK - pts),
                                     stream["spreadTicks"])
                self.assertNotIn((idx, pts), source_frames)
                source_frames.add((idx, pts))
        self.assertEqual(len(source_frames), 4584)
        self.assertEqual(counts, {"R22": 19})

    def test_ties_gaps_and_boundaries(self):
        lookup = [(10, 1, 443), (11, 4, 0), (11, 4, 8000), (11, 5, 0), (13, 5, 8000)]
        self.assertIsNone(clock.choose(lookup, 8))
        self.assertEqual(clock.choose(lookup, 9), [1, 443, 1])
        self.assertEqual(clock.choose(lookup, 11), [4, 0, 0])
        self.assertEqual(clock.choose(lookup, 12), [4, 0, -1])
        self.assertIsNone(clock.choose(lookup, 15))

    @skipUnless(find_spec("numpy"), "Optional NumPy stack")
    def test_no_imputation(self):
        import numpy as np
        # A high row count does not rescue a block with one missing second.
        t = np.arange(1_000_001, 23_000_000, 10_000, dtype=np.int64)
        t = t[(t < 12_000_000) | (t >= 13_000_000)]
        start, obs = clock.windows(t, (0, 25))
        self.assertEqual(start, 5)
        self.assertEqual(obs, [(500, True), (400, False), (500, True)])
        with self.assertRaises(ValueError):
            clock.windows(t, (24, 45))

    @skipUnless(find_spec("numpy") and hasattr(__import__("numpy"), "bitwise_count"), "NumPy 2")
    def test_discard_hint_with_uncertain_glyph(self):
        import numpy as np
        masks = np.eye(10, dtype=np.uint8)[:, :, None]
        rows = np.array([[0, 2, 0, 9, 5, 7, 3, 0]])
        white = np.where(np.unpackbits(masks[rows], axis=-1), 9 * 235, 9 * 111)
        for sample in [white, 9 * 255 - white]:
            numbers, valid = clock.read_clock(masks, sample)
            self.assertTrue(valid[0])
            self.assertTrue(np.array_equal(rows, numbers))
        white[0, 2] = 9 * 118
        self.assertFalse(clock.read_clock(masks, white)[1][0])
