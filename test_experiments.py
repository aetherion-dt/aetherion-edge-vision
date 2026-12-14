import unittest
from test_range import read


class Experiments(unittest.TestCase):
    def test_extension(self):
        x, old = read("extension"), read("locked")
        for k in ("approved", "hashes", "train"):
            self.assertEqual(x[k], old[k])
        self.assertEqual(len(x["test"]), 24)
        self.assertEqual(
            len({r["sha256"] for r in old["test"] + x["train"] + x["test"]}), 64
        )
        for row in x["scores"]:
            self.assertEqual(sum(row[k] for k in ("tp", "fp", "tn", "fn", "hold")), 24)

    def test_data(self):
        self.assertEqual(len({i["path"] for i in read("catalogue")["items"]}), 160)
        rows = read("safety")["rows"]
        self.assertEqual(len({r["sha"] for r in rows}), 200)
        self.assertEqual(sum(sum(map(sum, r["matrix"])) for r in rows), 473)
        for k in (0, 1):
            self.assertEqual(
                sum(
                    r["detectors"][k].get("tp", 0) + r["detectors"][k].get("fn", 0)
                    for r in rows
                ),
                179,
            )

    def test_synthetic(self):
        data = read("world")
        self.assertEqual(len(data["frames"]), 120)
        for r in data["frames"]:
            self.assertEqual(len(r["truth"]), 8)
            self.assertEqual(len(r["tracks"]), 2)
            self.assertEqual(
                [b[1:] for b in r["tracks"][0]], [b[1:] for b in r["tracks"][1]]
            )
