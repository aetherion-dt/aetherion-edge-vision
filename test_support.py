"""The default suite reads aggregate counts and three released peak lists only."""
import copy
from fractions import Fraction
import unittest

from research import support_report as report
from research import support_stats as stats
from research import support_sample as source
from research import support_cases as cases
from research import support_campus as campus


class Evidence(unittest.TestCase):
    def test_timing(self):
        a = (Fraction(7, 8), 2, None)
        b = (Fraction(9, 8), 3, None)
        self.assertEqual(source.closest(a, b, 1), a)
        self.assertEqual(source.closest(a, b, Fraction(11, 10)), b)
        self.assertEqual(source.annotate_clock(2, 97, Fraction(39, 20), Fraction(1, 50)),
                         [2, 97, 39, 20, 1, 50])
        with self.assertRaises(ValueError):
            source.annotate_clock(2, 97, Fraction(1949, 1000), Fraction(1, 50))

    def test_registry(self):
        self.assertEqual(len(source.CAMS), 8)
        reg = campus.design()["inputs"]["campus"]["archive1"]
        self.assertGreater(reg["bytes"], 2**32)
        self.assertEqual(set(reg["members"]), {campus.file(i) for i in (1, 2, 12)})
        for v in (3, 0, 13, True, "1"):
            with self.assertRaises(ValueError):
                campus.file(v)
        with self.assertRaises(ValueError):
            report.run.filename("first", "F1C3", "vehicle")

    def test_bounds_and_contributions(self):
        doc = report.report.read(cases.FILE)
        cases.verify(doc)
        t = doc["cases"]["G424"]["scale"][0]
        m = stats.scores(t)
        self.assertGreater(m["F3"], 128)
        self.assertIsNone(m["omit"])
        self.assertLess(m["floor"], m["aligned"])
        self.assertLessEqual(m["aligned"], t["probability"])
        for key, bad in [("probability", 0), ("cover", -.1), ("numerator", float("inf")),
                         ("support", 0), ("support", .0001)]:
            with self.assertRaises(ValueError):
                stats.scores({**t, key: bad})

    def test_positive_coverage_can_still_exceed_one(self):
        # A synthetic low but positive analytic coverage. Rejecting just zero
        # coverage leaves the unbounded score untouched.
        p = dict(numerator=.12, support=.2, probability=.6, cover=.03,
                 row=[.12/(.03+stats.EPS), 30, 40, 60, 80])
        sc = stats.scores(p)
        self.assertGreater(sc["omit"], 1)
        self.assertEqual(sc["omit"], sc["F3"])
        self.assertLessEqual(sc["aligned"], .6)
        self.assertEqual(stats.tallies([p])["both"], 0)

    def test_switch(self):
        orders = {"F3": [0, 1, 2], "aligned": [1, 0, 2], "floor": [0, 2, 1], "omit": [1]}
        row = stats.switch(orders, 2)
        report.order(row, 1, 2, 2)
        self.assertEqual((row["alignedLead"], row["alignedSet"], row["alignedOrder"]), (1, 0, 1))
        self.assertEqual((row["floorLead"], row["floorSet"], row["floorOrder"]), (0, 1, 1))
        self.assertEqual((row["omitAdded"], row["omitRemoved"]), (0, 1))
        with self.assertRaises(ValueError):
            report.order({**row, "alignedLead": 2}, 1, 2, 2)

    def test_no_peaks(self):
        t = stats.Tally()
        t.update([], dict(trace={k: [] for k in stats.LEVELS},
                          variants={k: {m: [] for m in stats.METHODS} for k in ("orders", "ranks")}))
        report.validate_table(t.record(), 1, 0)


class Release(unittest.TestCase):
    @classmethod
    def setUpClass(cls):
        cls.data = report.report.read(report.FILE)

    def test_replay_digests(self):
        self.assertEqual(report.digest(self.data), report.PUBLISHED)
        report.verify(self.data)
        self.assertEqual(set(self.data["sources"]), set(source.CAMS))
        for model in report.MODELS:
            for cam in source.CAMS:
                d = self.data["results"][model][cam]
                self.assertEqual(d["runs"][0], d["runs"][1])

    def test_groups(self):
        meva = report.summary(self.data, "scale", report.data.CAMERAS)
        self.assertEqual([meva["F3/12"][k] for k in ("aboveFrames", "frames", "above", "boxes")],
                         [109, 900, 137, 7605])
        self.assertEqual([meva["12/50"][k] for k in ("F3", "aligned", "alignedGain", "alignedLoss")],
                         [1927, 1944, 18, 1])
        campus2 = report.summary(self.data, "scale", ("F2C17", "F2C24"))
        self.assertEqual((campus2["12/50"]["F3"], campus2["12/50"]["aligned"]), (545, 544))
        for bad in ((), ("G340", "G340"), ("G340", "F2C17"), ("F1C8",)):
            with self.assertRaises(ValueError):
                report.summary(self.data, "scale", bad)

    def test_compare_versions_after_verification(self):
        def seal(d):
            for model in report.MODELS:
                for cam, r in d["results"][model].items():
                    fields = {k: d[k] for k in report.COMMON}
                    record = dict(fields, camera=cam, model=model, source=d["sources"][cam],
                                  table=r["table"], trigger=r["trigger"], proof=r["proof"])
                    r["runs"] = [report.digest(record)]*2
        self.assertTrue(report.compare(self.data, self.data))
        newer = copy.deepcopy(self.data)
        newer["python"] = "3.12.12"
        with self.assertRaises(ValueError):
            report.compare(self.data, newer)
        seal(newer)
        self.assertFalse(report.compare(self.data, newer))
        newer["results"]["scale"]["G424"]["proof"]["outputs"] = "a"*64
        seal(newer)
        with self.assertRaises(ValueError):
            report.compare(self.data, newer)

    def test_export_rows(self):
        import csv
        import io
        buf = io.StringIO()
        report.export_csv(self.data, buf)
        rows = list(csv.DictReader(io.StringIO(buf.getvalue())))
        self.assertEqual(len(rows), 8*2*3*3*3)
        for row in rows:
            self.assertEqual(int(row["after"])-int(row["before"]),
                             int(row["gained"])-int(row["lost"]))
        self.assertEqual(len({tuple(row[k] for k in ("camera", "model", "limit", "iou", "variant"))
                              for row in rows}), len(rows))

    def test_tampering(self):
        for k in ("source", "evidence", "ranks", "subgroup", "blocks", "duplicate", "trigger"):
            d = copy.deepcopy(self.data)
            r = d["results"]["scale"]["G424"]
            c = r["table"]["counts"]
            if k == "source":
                d["sources"]["F1C1"]["video"] = "1"*64
            elif k == "evidence":
                r["proof"]["candidates"] = "0"*64
            elif k == "ranks":
                c["order/4"]["alignedRemoved"] += 1
            elif k == "subgroup":
                c["rest"]["ref"] += 1
            elif k == "blocks":
                c["b1/F3"]["aboveFrames"] += 1
            elif k == "duplicate":
                r["runs"].append(r["runs"][0])
            else:
                r["trigger"]["peak"]["F3"] += 1
            with self.assertRaises(ValueError, msg=k):
                report.verify(d)


if __name__ == "__main__":
    unittest.main()
