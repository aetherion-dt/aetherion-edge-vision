"""Offline tests for source boundaries, exact timing, sparse labels and reproducibility."""
from collections import Counter
from fractions import Fraction
import json
from pathlib import Path
import struct
import tempfile
from unittest import TestCase
import zlib

from research import campus_frames as frames
from research import campus_source as source
from research import campus_trial as trial
from research import verify_campus as report


def example():
    boxes = [(True, [0, 1, 10, 11]), (False, [100, 30, 120, 150])]
    one, two = (item[1] for item in boxes)
    x = (0.97, [300, 300, 340, 370])
    candidates = {"full": [(.35, one), (.56, two), x], "halves": [(.65, one), (.40, one)],
                  "squares": [(.65, two), (.14, one)], "grid": []}
    return trial.encode_counts(boxes, candidates)


class CampusSource(TestCase):
    def test_other_camera_cannot_be_requested(self):
        for cam in [True, 1, "17", 18, 0, -1, 17.0]:
            with self.assertRaises(ValueError):
                source.payload(cam, lambda *_: self.fail("Unexpected read"))

    def test_invalid_archive_range_stops_before_connection(self):
        for i, n in [(-1, 1), (0, 0), (source.SIZE, 1), (0, source.CHUNK+1)]:
            with self.assertRaises(ValueError):
                source.partial(i, n)

    def test_only_exact_member_name_and_header(self):
        start = source.FILES[17][0]
        def block(cam, flags):
            name = source.filename(cam).encode()
            header = struct.pack("<4s5H3I2H", b"PK\x03\x04", 20, flags, 8, 0, 0, 0, 0,
                                 0, len(name), 3)
            return header+name+b"123"
        for cam, flags in [(17, 8), (24, 8), (17, 9)]:
            s = block(cam, flags)
            def get(i, n):
                self.assertTrue(start <= i < i+n <= start+len(s))
                return s[i-start:i-start+n]
            if cam == 17 and flags == 8:
                self.assertEqual(source.payload(17, get), start+len(s))
            else:
                with self.assertRaises(ValueError):
                    source.payload(17, get)

    def test_bounded_inflate_crc_and_tail(self):
        raw = b"local synthetic sample"*500
        obj = zlib.compressobj(wbits=-15)
        body = obj.compress(raw)+obj.flush()
        crc = zlib.crc32(raw)
        with tempfile.TemporaryDirectory() as d:
            folder = Path(d).resolve()
            for k, (blob, n, sig) in enumerate([
                    (body, len(raw), crc), (body, len(raw)-1, crc),
                    (body[:-2], len(raw), crc), (body, len(raw), crc+1),
                    (body+b"x", len(raw), crc)]):
                packet = folder/f"test-{k}"
                out = folder/f"out-{k}"
                source.local.save(packet, blob)
                args = ([(packet, len(blob))], out, n, sig)
                if k == 0:
                    self.assertEqual(source.inflate(*args), source.sha(raw))
                    self.assertEqual(out.read_bytes(), raw)
                else:
                    with self.assertRaises((ValueError, zlib.error)):
                        source.inflate(*args)

    def test_mismatched_pins(self):
        with self.assertRaises(ValueError):
            source.validate_sha(24, "abc", {"videos": {"24": {"sha256": "xyz"}}})


class CampusWindow(TestCase):
    def test_most_common_support_wins_then_earliest(self):
        records = {cam: Counter({t: 3 for t in range(102, 119)}) for cam in frames.VIEWS}
        records[17][103] = 100
        self.assertEqual(frames.choose_window(records), (102, [45, 15]))

    def test_labels_are_manual_not_interpolated(self):
        entries = [(5, 1, [0, 0, 4, 60]), (6, 1, [5, 6, 6, 67]),
                   (7, 0, [1, 4, 6, 40]), (8.5, 1, [6, 7, 9, 14]),
                   (9, 1, [8, 11, 7, 45])]
        picked, refs = frames.select({24: entries, 17: entries})
        self.assertEqual(picked["start"], 5)
        self.assertEqual([sum(k) for k in picked["small"]], [1, 1])
        self.assertEqual([sum(k) for k in picked["all"]], [2, 2])
        self.assertEqual(refs[17][5], [(True, [0, 0, 8, 120])])
        self.assertEqual(refs[17][6], [(False, [10, 12, 12, 134])])
        for t in range(7, 11):
            self.assertEqual(refs[24][t], [])

    def test_tie_uses_earlier_relative_timestamp(self):
        ticks = [-5, 90, 100, 193, 204, 300]
        result = frames.selected_frames(ticks, Fraction(1, 100), 1, 3)
        self.assertEqual([r["pts"] for r in result], [90, 193])
        self.assertEqual([r["errorUS"] for r in result], [-50000, -20000])

    def test_time_gaps_order_and_end(self):
        for ticks in [[0, 940, 1060, 1550], [0, 1000, 1000], [0, 1000, 970], [0, 990]]:
            with self.assertRaises(ValueError):
                frames.selected_frames(ticks, Fraction(1, 1000), 1, 2)


class CampusArithmetic(TestCase):
    def test_filter_after_matching_preserves_unverified(self):
        cells = example()
        report.check_counts(cells, 1, 2)
        self.assertEqual(report.pair(cells[1], "small", 0, 2), [0, 1, 0, 0, 1, 0, 3, 1])
        self.assertEqual(report.pair(cells[1], "all", 0, 2), [0, 1, 0, 1, 1, 0, 3, 1])
        self.assertEqual(report.pair(cells[1], "all", 1, 2), [0, 1, 1, 0, 1, 0, 2, 1])
        self.assertEqual(report.pair(cells[3], "all", 0, 1), [1, 0, 1, 0, 1, 0, 1, 1])

    def test_empty_reference_has_no_implicit_hit(self):
        preds = {v: [(0.66, [1, 1, 22, 55])] for v in trial.LAYOUTS}
        counts = trial.encode_counts([], preds)
        report.check_counts(counts, 0, 0)
        self.assertEqual(report.pair(counts[2], "all", 0, 2), [0, 0, 0, 0, 1, 1, 1, 1])

    def test_invalid_counts_and_denom(self):
        for j in range(4):
            cells = example()
            if j == 0:
                cells[0]["small"][3] += 1
            elif j == 1:
                cells[1]["other"][0] = False
            elif j == 2:
                cells[2]["unverified"][0] += 1
            else:
                cells[3]["unverified"] = [0, 0]
            with self.assertRaises(ValueError):
                report.check_counts(cells, 1, 2)

    def test_inclusive_cutoff_and_overlap(self):
        refs = [(True, [10, 10, 20, 20])]
        detections = {v: [(.35, [10, 10, 15, 20])] for v in trial.LAYOUTS}
        counts = trial.encode_counts(refs, detections)
        self.assertEqual(counts[1]["small"][15], 1)
        self.assertEqual(counts[2]["small"][0], 1)

    def test_symmetric_set_conservation(self):
        cell = example()[0]
        for a, b in report.PAIRS:
            none, only_a, only_b, both, ua, ub, ca, cb = report.pair(cell, "all", a, b)
            self.assertEqual(none+only_a+only_b+both, 2)
            self.assertEqual(ca-ua, only_a+both)
            self.assertEqual(cb-ub, only_b+both)


class PublishedCampus(TestCase):
    def test_arithmetic_and_published_rows(self):
        computed = report.derive()
        self.assertEqual(report.REPORT.read_bytes(), report.encoded(computed))
        self.assertEqual((computed["measuredCalls"], computed["warmupCalls"]), (3780, 6))
        self.assertEqual(len(computed["rows"]), 288)
        for r in computed["rows"]:
            self.assertEqual(r["more"]+r["equal"]+r["fewer"], 15)
            self.assertEqual(r["onlyB"]-r["onlyA"], r["matchedB"]-r["matchedA"])
            self.assertEqual(r["reference"], r["neither"]+r["onlyA"]+r["onlyB"]+r["both"])
            if r["subset"] == "all":
                self.assertEqual(r["candidatesA"]-r["unverifiedA"], r["matchedA"])
                self.assertEqual(r["candidatesB"]-r["unverifiedB"], r["matchedB"])

    def test_paired_inputs_are_the_frozen_choices(self):
        report.check_manifest()
        self.assertEqual(source.pinned()["selection"], json.loads(trial.CHOICE.read_bytes()))
        self.assertEqual(source.sha(source.PLAN.read_bytes()), source.PLAN_SHA)
