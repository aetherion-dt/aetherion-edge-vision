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

    def test_paired(self):
        d = read("drop-eval")
        old = read("locked")
        self.assertEqual(d["tcn"], old["hashes"]["tcn"])
        rows = old["train"] + old["test"] + read("extension")["test"] + d["test"]
        self.assertEqual(len({r["sha256"] for r in rows}), 88)
        self.assertEqual(len(d["test"]), 24)
        for s in (2, 3, 4):
            for label in (0, 1):
                self.assertEqual(
                    sum(r["subject"] == s and r["label"] == label for r in d["test"]), 4
                )
        self.assertEqual(
            {(c["hz"], c["mask"]) for c in d["conditions"]},
            {(5, 0), (5, 0.2), (2.5, 0), (2.5, 0.2)},
        )
        for c in d["conditions"]:
            self.assertEqual(len(c["predictions"]), 24)
            for row in c["predictions"]:
                self.assertEqual(len(row), 3)
                self.assertTrue(all(v is None or isinstance(v, bool) for v in row))

    def test_fusion(self):
        paired = read("drop-eval")
        data = read("fusion")
        self.assertEqual(data["hz"], 5)
        self.assertEqual(len(data["rows"]), 24)
        for row, source, base in zip(
            data["rows"],
            paired["test"],
            paired["conditions"][0]["predictions"],
            strict=True,
        ):
            self.assertEqual(row["id"], source["id"])
            self.assertEqual(len(row["pose"]), len(row["rgb"]))
            self.assertEqual(row["rgb"][row["peak"]], max(row["rgb"]))
            valid = sorted(v for v in row["pose"] if v is not None)
            self.assertGreaterEqual(len(valid), 3)
            self.assertEqual(sum(valid[-3:]) >= 0, base[0])
            self.assertEqual(row["combined"], base[0] and max(row["rgb"]) > 0)
