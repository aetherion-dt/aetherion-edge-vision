"""Standard-library checks for the fixed still selection and helmet signals."""
import json
from unittest import TestCase
import struct
import zlib

from research import site_inputs as source
from research import site_trial as run
from research import verify_site_trial as review


class Selection(TestCase):
    def test_numeric_lower_middle(self):
        self.assertEqual(source.decide({"Video27": [(4,), (1,)],
                                        "Video5": [(30,), (12,), (9,), (14,)]}),
                         [("Video5", (12,), 4), ("Video27", (1,), 2)])
        with self.assertRaises(ValueError):
            source.decide({"Video1": [(1,), (1,)]})

    def test_entire_label_file_is_skipped(self):
        ok = "0 .8 .8 .15 .111\n"
        self.assertTrue(source.references(ok)[0][0])
        self.assertFalse(source.references("0 .8 .8 .15 .112")[0][0])
        self.assertIsNone(source.references(ok+"1 .1 .1 .09 .09"))
        self.assertIsNone(source.references(ok+"0 .1 .1 .2000000001 .09"))

    def test_mismatched_members(self):
        name = "images/Video2_1.jpeg"
        raw = b"example JPEG member"
        obj = zlib.compressobj(wbits=-15)
        data = obj.compress(raw)+obj.flush()
        header = struct.pack("<4s5H3I2H", b"PK\x03\x04", 20, 8, 8, 0, 0, 0, 0, 0, len(name), 4)
        buf = header+name.encode("ascii")+b"abcd"+data
        read = lambda start, n: buf[start:start+n]
        member = dict(name=name, header=0, size=len(raw), packed=len(data))
        self.assertEqual(source.unpack(member, read), raw)
        with self.assertRaisesRegex(ValueError, "Different image"):
            source.unpack(dict(member, name="images/Video3_1.jpeg"), read)
        with self.assertRaises(ValueError):
            source.partial(source.source.BEGIN-20, 21)
        with self.assertRaises(ValueError):
            source.partial(0, 10_000_000)

    def test_pilot_selection_pins(self):
        items = source.frozen()["examples"]
        self.assertEqual(source.sha(source.CHOICE.read_bytes()), review.CHOICE)
        self.assertEqual(len(items), 9)
        self.assertEqual(sum(x["small"] for x in items), 21)
        self.assertEqual(sum(x["references"] for x in items), 30)
        self.assertEqual([x["candidates"] for x in items], [7, 2, 57, 1, 100, 1, 1, 4, 5])


class Signaling(TestCase):
    def test_uneven_pixel_boundaries(self):
        for v in run.VIEWS:
            self.assertEqual(run.partition(v, 1920, 1080), run.metrics.crops(v))
        self.assertEqual(run.partition("halves", 11, 7)[0], (0, 0, 6, 7, 0, 6))
        self.assertEqual(run.partition("squares", 24, 12)[0], (0, 0, 14, 12, 0, 12))
        self.assertEqual(run.partition("squares", 24, 12)[1], (11, 0, 24, 12, 12, 24))
        grid = run.partition("grid", 31, 38)
        self.assertEqual(len(grid), 9)
        self.assertEqual(sum((x2-x1)*(y2-y1) for x1, y1, x2, y2, _, _ in grid), 31*38)

    def test_signal_boundaries(self):
        refs = [(10, 10, 30, 60)]
        for x, y, n in [(10, 10, 1), (30, 10, 0), (10, 30, 0), (20, 25, 1), (5, 19, 0)]:
            result = run.assign_signal(refs, [(.35, [x-2, y-2, x+2, y+2])])
            self.assertEqual(len(result[1][0]), n)
            self.assertEqual(result[1][1], 1-n)
            self.assertEqual(result[2], (set(), 0))

    def test_same_class_cannot_reuse_a_reference(self):
        refs = [(0, 0, 20, 100)]
        hits = [(.46, (8, 10, 12, 18)), (.84, (7, 11, 13, 19))]
        answer = run.assign_signal(refs, hits)
        self.assertEqual(answer[1], ({0}, 1))
        self.assertEqual(answer[2], ({0}, 0))

    def test_nearest_box_and_order_tie(self):
        refs = [(0, 0, 20, 50), (10, 0, 30, 50)]
        item = (.55, (17, 5, 21, 13))
        self.assertEqual(run.assign_signal(refs, [item])[0], ({1}, 0))
        self.assertEqual(run.assign_signal(refs[::-1], [item])[0], ({0}, 0))
        twin = [refs[1], refs[1]]
        self.assertEqual(run.assign_signal(twin, [item])[0], ({0}, 0))

    def test_conflict_and_absence_remain_separate(self):
        labels = [(i != 3, (i*20, 0, i*20+10, 50)) for i in range(4)]
        example = lambda i: (.7, [20*i, 0, 20*i+8, 10])
        preds = {v: [[example(0), example(2), example(5)],
                     [example(1), example(2)]] for v in run.VIEWS}
        cell = run.summarize(labels, preds, True)[0][1]
        self.assertEqual(cell["groups"], [[1, 1, 1, 0], [1, 1, 1, 1]])
        self.assertEqual(cell["unassigned"], [1, 0])
        self.assertEqual(cell["candidates"], [3, 2])
        review.verify_signal(cell, [3, 4])
        cell["candidates"][1] += 1
        with self.assertRaises(ValueError):
            review.verify_signal(cell, [3, 4])

    def test_equal_totals_can_hide_different_people(self):
        labels = [(True, (0, 0, 10, 30)), (True, (20, 0, 30, 30))]
        a, b = (.65, labels[0][1]), (.65, labels[1][1])
        preds = {v: [[b if v == "squares" else a], []] for v in run.VIEWS}
        cells = run.summarize(labels, preds, False)
        self.assertEqual(cells[2][1]["groups"][0], [1, 1, 1, 1, 1])
        self.assertEqual(cells[0][1]["groups"][0], [1, 0, 0, 0, 0])
        ref = {"references": 2, "small": 2}
        row = dict(scene=1, counts=cells, durationUS=[[3, 4, 5]]*4)
        review.verify_sample(row, 1, ref, False)
        row["counts"][2][1]["groups"][0][1] += 1
        with self.assertRaisesRegex(ValueError, "changes"):
            review.verify_sample(row, 1, ref, False)


class PublicSiteResults(TestCase):
    def test_report_matches_saved_counts(self):
        result = review.derive()
        self.assertEqual(review.encoded(result), review.REPORT.read_bytes())
        self.assertEqual(result["measurements"], 1890)
        self.assertEqual(len(result["rows"]), 160)
        self.assertEqual(sum(len(r["perScene"]) for r in result["rows"]), 1440)
        for r in result["rows"]:
            self.assertEqual(r["references"], 21 if r["subset"] == "small" else 30)
            self.assertFalse(set(r) & {"accuracy", "precision", "violation", "errorRate"})
            if r["model"] in run.EQUIPMENT:
                self.assertEqual(sum(r[key] for key in run.SIGNALS), r["references"])
                self.assertNotIn("matched", r)

    def test_license_and_sources(self):
        self.assertEqual(json.loads(review.REPORT.read_bytes())["license"], "CC BY-SA 4.0")
        self.assertEqual(len(run.models()), 5)
