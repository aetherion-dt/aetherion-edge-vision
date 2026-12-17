"""Recompute reported comparisons directly from release counters. No downloads."""
import json
import unittest

from research import tiles_report as report


class Release(unittest.TestCase):
    def setUp(self):
        self.doc = report.read(report.REPORT)
        self.results = self.doc["results"]["scale"]

    def test_integrity(self):
        report.verify(self.doc)
        self.assertEqual(report.PUBLISHED, report.data.digest(report.data.encode(self.doc)))
        self.assertEqual(sum(d["evidence"]["calls"]*len(d["runs"])
                             for r in self.doc["results"].values() for d in r.values()), 54000)
        self.assertEqual(sum(d["evidence"]["verified"] for d in self.results.values()), 137499)

    def test_headline_and_sensitivity(self):
        def row(camera, cap=12):
            return camera["coverage"]["cells"][f"{cap}/50"]

        def change(camera, cap=12):
            values = row(camera, cap)
            return values["F2"]-values["nms"]

        for name, deltas in (("scale", [75, 30, -44]), ("vehicle", [52, 8, -68])):
            samples = self.doc["results"][name]
            self.assertEqual([sum(change(site, c) for site in samples.values())
                              for c in [4, 12, 24]], deltas)
        self.assertEqual({k: change(site) for k, site in self.results.items()},
                         {"G340": -17, "G424": 61, "G423": -14})
        self.assertEqual(report.ranges(self.doc, "scale"),
                         dict(ref=3629, difference=30, gained=171, lost=141, dropOneCamera=[-31, 47]))
        self.assertEqual([sum(row(site)[k] for site in self.results.values())
                          for k in ("whole", "tiles", "nms", "F2", "F3", "nmsOut", "F2Out")],
                         [1477, 1959, 1916, 1946, 1927, 8534, 7696])

    def test_same_detection_opportunities(self):
        def pooled(case):
            rows = [item["motion"]["counts"]["nms/"+case]["all"] for item in self.results.values()]
            return list(map(sum, zip(*rows)))

        self.assertEqual(sum(item["motion"]["windows"] for item in self.results.values()), 625)
        self.assertEqual(sum(item["motion"]["pairs"] for item in self.results.values()), 3132)
        self.assertEqual(pooled("sparse/oc"), [2285, 192, 48, 6, 8, 593])
        self.assertEqual(pooled("sparse/arc"), [2285, 0, 107, 23, 27, 690])
        self.assertEqual(pooled("full/oc"), [2285, 34, 20, 5, 10, 778])
        self.assertEqual(pooled("full/arc"), [2285, 0, 21, 4, 13, 809])

    def test_invalid(self):
        study = self.results["G340"]
        cases = [
            (study["coverage"]["cells"]["12/50"], "F2Gain", 9),
            (study["coverage"]["groups"]["b0"], "ref", 0),
            (study["coverage"]["cells"]["4/30"], "F3Out", 1201),
            (study["motion"]["counts"]["nms/full/arc"], "all", [0, 0, 0, 0, 0, 0]),
            (study["evidence"], "calls", 4500.0),
            (study["runs"], 1, "0"*64),
            (study["costs"][0]["sections"]["F2"], "n", 0),
        ]
        for obj, k, value in cases:
            before = obj[k]
            self.assertNotEqual(type(before) == type(value) and before == value, True)
            obj[k] = value
            with self.subTest(field=k), self.assertRaises(ValueError):
                report.verify(self.doc)
            obj[k] = before
        with self.assertRaises(ValueError):
            json.loads('{"ref": 1, "ref": 1}', object_pairs_hook=report.unique)
        study["tracks"] = []
        with self.assertRaises(ValueError):
            report.verify(self.doc)


if __name__ == "__main__":
    unittest.main()
