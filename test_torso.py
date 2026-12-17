"""Audit the torso study with and without the optional numerical stack."""
from base64 import b64decode
import copy
import importlib.util
import json
import struct
import unittest
import zlib

from research import torso_data as d, torso_offline, torso_score as score


class Published(unittest.TestCase):
    @classmethod
    def setUpClass(cls):
        cls.records = score.load(score.FILES)
        cls.totals = score.load(score.RELEASE)

    def test_inputs_and_calls(self):
        score.validate(self.records)
        self.assertEqual(self.totals["records"], d.digest(score.FILES.read_bytes()))
        self.assertEqual(self.records["calls"], self.totals["callsPerPass"])
        self.assertEqual(self.totals["counts"], [266, 108, 50, 45])
        self.assertEqual(self.totals["counts"], [sum(g) for g in zip(*self.records["targets"])])
        self.assertEqual(len(d.prior_indices(score.load(d.DESIGN)["data"]["excludedMSB"])), 900)
        with self.assertRaises(ValueError):
            d.prior_indices("ff"*625)
        with self.assertRaises(ValueError):
            d.select(b"bad labels", "00"*625)

    def test_every_table_without_inference(self):
        for condition, bank in self.totals["results"].items():
            for model, summary in bank.items():
                src = self.records["rows"][condition][model]
                rows = score.pool(src)
                labels = self.records["targets"]
                count = sum(a[3] >= 3 for a in rows)
                for key, obj in summary["methods"].items():
                    self.assertEqual(score.group(rows, labels, count, key), obj)
                    self.assertEqual(obj["good"] + obj["unmatched"] + obj["outside"], obj["n"])
                    self.assertLessEqual(obj["strict"], obj["good"])
                    self.assertLessEqual(obj["controlPhotos"], 50)
                    if key != "all":
                        self.assertEqual(obj["n"], count)
                self.assertEqual(summary["ignored"], sum(n for n, _ in src))
                for j, totals in enumerate(summary["byVotes"]):
                    self.assertEqual(score.describe([x for x in rows if x[3] == j], labels), totals)
                for key, effect in summary["paired"].items():
                    for i, field in enumerate(("good", "strict")):
                        x = summary["methods"]["repeat"][field]
                        y = summary["methods"][key][field]
                        self.assertEqual(x-y, effect["delta"][i])
                native_score = summary["paired"]["score"]["interval"][0]
                self.assertLessEqual(native_score[0], 0)
                self.assertGreaterEqual(native_score[1], 0)

    def test_reject_invalid_outcomes(self):
        for kind in ("pair", "rank", "grade", "credit", "extra", "vote"):
            records = copy.deepcopy(self.records)
            items = records["rows"]["native"]["rf"]
            row = next(bucket[0] for _, bucket in items if bucket)
            if kind == "pair":
                items.pop()
            if kind == "rank":
                row[4] = 2800
            if kind == "grade":
                row[0:2] = [0, 2]
            if kind == "credit":
                records["targets"][0][0] += 1
            if kind == "extra":
                row.append("extra")
            if kind == "vote":
                row[2] = 5
            with self.subTest(kind=kind), self.assertRaises(ValueError):
                score.validate(records)

    def test_no_graph_in_the_recipe(self):
        recipe = torso_offline.manifest("outputs/torso-layout.json", torso_offline.LAYOUT)
        ops = recipe["ops"]
        n, checksum, packed = recipe["structure"]
        header = zlib.decompress(b64decode(packed, validate=True), 31)
        self.assertEqual((len(header), d.digest(header)), (n, checksum))
        self.assertEqual(len(ops), 538)
        self.assertEqual(recipe["output"][1], score.load(d.DESIGN)["models"]["rf"]["onnxSHA256"])
        previous = omitted = 0
        for dst, offset, rows, cols in ops:
            length = 4 * rows * max(cols, 1)
            self.assertGreater(dst, previous)
            self.assertEqual(offset % 4, 0)
            self.assertLessEqual(offset + length, recipe["source"][1])
            previous = dst + length
            omitted += length
        self.assertEqual(omitted, 143793720)
        self.assertEqual(omitted+n, recipe["output"][0])
        self.assertLess(n, 1300000)
        assets = torso_offline.assets()
        self.assertEqual(len(assets), 9)
        self.assertEqual(assets["/weights/"+recipe["source"][0]][-1], recipe["source"][2])
        self.assertFalse(any("jpg" in k or "val2017" in k for k in assets))

    def test_only_public_preview_layers(self):
        preview = score.load(d.ROOT / "outputs/torso-preview.json")
        self.assertEqual(set(preview["scenes"]), {"hall", "forward", "site", "slab"})
        self.assertEqual(preview["backend"], "wasm")
        for file, digest in preview["pins"].items():
            self.assertEqual(d.digest((d.ROOT / file).read_bytes()), digest)
        self.assertEqual(preview["schema"], 2)
        layers = set()
        for key, scene in preview["scenes"].items():
            self.assertIn(scene["url"], preview["pins"])
            self.assertEqual(set(scene["models"]), set(score.MODELS))
            for model, obs in scene["models"].items():
                self.assertEqual(set(obs), {"layer","bins","boxes","strong"})
                self.assertEqual(sum(obs["bins"]), obs["strong"])
                self.assertLessEqual(obs["strong"], obs["boxes"])
                if not obs["boxes"]:
                    self.assertFalse(obs["layer"])
                    continue
                self.assertEqual(obs["layer"], f"outputs/pose-layers/{key}-{model}.png")
                self.assertIn(obs["layer"], preview["pins"])
                layers.add(obs["layer"])
                png = (d.ROOT / obs["layer"]).read_bytes()
                self.assertEqual(png[:8], b"\x89PNG\r\n\x1a\n")
                self.assertEqual(struct.unpack(">IIBB", png[16:26]), (1536,864,8,6))
                at = 8
                while at < len(png):
                    n = int.from_bytes(png[at:at+4], "big")
                    tag = png[at+4:at+8]
                    self.assertIn(tag, (b"IHDR", b"IDAT", b"IEND", b"sRGB"))
                    at += n + 12
                self.assertEqual(at, len(png))
        self.assertEqual(len(layers), 9)
        self.assertEqual({p.relative_to(d.ROOT).as_posix() for p in (d.ROOT/"outputs/pose-layers").glob("*.png")}, layers)

    @unittest.skipUnless(importlib.util.find_spec("numpy"), "NumPy required for bootstrap")
    def test_exact_bootstrap_and_ties(self):
        import numpy as np
        self.assertEqual(score.byte_string(score.score(score.FILES)), score.RELEASE.read_bytes())
        rows = [(0,1,2,3,2,1), (0,1,0,4,0,0), (1,1,2,2,1,2), (2,0,0,2,3,3)]
        weights = np.asarray([[2,1,0], [1,2,0], [0,0,3], [0,2,1]], dtype=np.int32)
        results = score.weighted(rows, weights, ("score","minimum"))
        for n, counts in enumerate(weights):
            pooled = [row for row in rows for _ in range(counts[row[0]])]
            repeat = [r for r in pooled if r[3] >= 3]
            for rank, key in enumerate(["score", "minimum"]):
                top = sorted(pooled, key=lambda a:a[4+rank])[:len(repeat)]
                expected = [sum(r[2] >= t for r in repeat)-sum(r[2] >= t for r in top) for t in (1,2)]
                self.assertEqual(results[key][n].tolist(), expected)


@unittest.skipUnless(all(importlib.util.find_spec(m) for m in ["numpy","cv2","onnxruntime"]),
                     "Optional CPU inference stack")
class Geometry(unittest.TestCase):
    def test_duplicates_partial_and_thresholds(self):
        from research import torso_collect as c
        def fake(x):
            return c.Pose((0, 0, 100, 80), ((x, 40, .5),)*17, .45, 1)

        a,b,q = fake(50),fake(60),fake(61)
        views = [[a], [b], [a], [a], [q]]
        self.assertEqual(c.grade(views, ([q],[1],[])), [0, [[1,0,3,-.45,-.5,0]]])
        self.assertEqual(c.grade(views, ([],[],[a.box])), [1, []])
        self.assertEqual(c.grade([[a,b],[a],[b,q],[],[]], ([a],[1],[a.box])),
                         [0,[[1,2,2,-.45,-.5,0],[0,0,1,-.45,-.5,0]]])
        self.assertEqual(c.gate([a,b], 50, 100), [])
        rows = [c.grade(views, ([b],[1],[])), c.grade(views, ([],[],[]))]
        c.ranks(rows, True)
        self.assertEqual(rows[0][1][0], [1,1,3,0,0,0])
        self.assertEqual(rows[1][1][0], [0,0,3,1,1,1])


if __name__ == "__main__":
    unittest.main()
