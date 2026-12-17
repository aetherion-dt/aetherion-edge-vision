"""No network, decompression or footage needed for these checks."""
from copy import deepcopy
from hashlib import sha256
from pathlib import Path
import tempfile
import unittest

from research import pit_inventory as pit


CFG = pit.plan()["eligibility"]


def synthetic(seq):
    return {"streams": [{"time_base": "1/1000", "start_pts": 0}], "packets": [
        {"dts": i*40-40, "pts": j*40, "flags": "___", "size": "50",
         "data_hash": "SHA256:"+sha256(str(j).encode()).hexdigest()}
        for i, j in enumerate(seq)]}


def row(k, j, tag, **extra):
    sample = dict(archive=k, index=j, media=tag, file=tag, badNAL=0, prior=False, high=True,
                  pixels="1920x1080", durationMS=8020, ordered=True, packetCount=201,
                  spanMS=8000, shift=3, strict=False, reordered=True)
    sample.update(extra)
    return sample


class StreamClock(unittest.TestCase):
    def test_read_and_presentation_order(self):
        meta = synthetic([0, 4, 1, 2, 3])
        self.assertEqual(pit.clock(meta, CFG), dict(strict=False, ordered=True, shift=3,
                                                    reordered=True, spanMS=160))
        dense = pit.clock(synthetic(range(5)), CFG)
        self.assertTrue(dense["strict"] and dense["ordered"])
        self.assertFalse(dense["reordered"])
        self.assertTrue(pit.clock(synthetic([0, 9]+list(range(1, 9))), CFG)["ordered"])
        self.assertFalse(pit.clock(synthetic([0, 10]+list(range(1, 10))), CFG)["ordered"])

    def test_do_not_sort_away_missing_or_invalid_time(self):
        for values in ([0, 2, 1, 1], [0, 2, 1, 21], [0], [0, -1, 1], [0, 1, 2, 3, 6]):
            self.assertFalse(pit.clock(synthetic(values), CFG)["ordered"])
        for k, v in (("flags", "K_D"), ("pts", None), ("dts", -40), ("dts", None)):
            meta = synthetic([0, 2, 1, 3])
            meta["packets"][2][k] = v
            self.assertFalse(pit.clock(meta, CFG)["ordered"])
        meta = synthetic(range(7))
        meta["streams"][0]["time_base"] = "1/120"
        self.assertFalse(pit.clock(meta, CFG)["ordered"])

    def test_packet_hash_scope(self):
        a = synthetic(range(3))["packets"]
        b = deepcopy(a)
        b[1]["pts"] = 42
        self.assertEqual(pit.packet_key(a), pit.packet_key(b))
        self.assertNotEqual(pit.packet_key(a), pit.packet_key(b[::-1]))
        b[0]["size"] = "80"
        self.assertNotEqual(pit.packet_key(a), pit.packet_key(b))
        b[1]["data_hash"] = "bad"
        with self.assertRaises(ValueError):
            pit.packet_key(b)


class Grouping(unittest.TestCase):
    def test_different_containers_and_prior(self):
        items = [row(1, 1, "a"), row(1, 2, "a"), row(2, 1, "a", file="b"), row(2, 2, "c")]
        first, queue = pit.describe(items, CFG)
        pit.verify_aggregate(first)
        self.assertEqual(first["extraFiles"], 1)
        self.assertEqual(first["extraStreams"], 1)
        self.assertEqual(first["repeatedStreams"], 1)
        self.assertEqual(len(queue), 2)
        self.assertEqual((first, queue), pit.describe(list(reversed(items)), CFG))
        items[2]["prior"] = True
        current, queue = pit.describe(items, CFG)
        self.assertEqual(current["gates"]["prior"], 1)
        self.assertEqual([v["media"] for v in queue], ["c"])

    def test_disjoint_screens_and_limits(self):
        cases = [
            {"badNAL": 2, "prior": True},
            {"prior": True, "high": False, "pixels": "320x240"},
            {"high": False, "pixels": "1280x720"},
            {"durationMS": 0}, {"ordered": False}, {"spanMS": 4999},
            {"spanMS": 5000}, {"durationMS": 5000},
        ]
        items = [row(1, i+1, str(i), **v) for i, v in enumerate(cases)]
        report, queue = pit.describe(items, CFG)
        pit.verify_aggregate(report)
        self.assertEqual(list(report["gates"].values()), [1, 1, 1, 1, 1, 1, 2])
        self.assertEqual(len(queue), 1)
        with self.assertRaises(ValueError):
            pit.classify(items+items[:1], CFG)
        report["packets"] = 0
        with self.assertRaises(ValueError):
            pit.verify_aggregate(report)

    def test_wrong_release_never_reaches_unpacker(self):
        with tempfile.TemporaryDirectory() as d:
            folder = Path(d).resolve()
            name = pit.plan()["files"][0][0]
            (folder/name).write_bytes(b"short")
            with self.assertRaises(ValueError):
                pit.headers(folder, pit.plan())
            bad = dict(pit.plan(), files=[[name, 5, "a"*64]])
            with self.assertRaises(ValueError):
                pit.headers(folder, bad)


class StreamPayload(unittest.TestCase):
    def test_exact_packet_boundary(self):
        unit = b"\0\0\0\2ab"
        self.assertTrue(pit.nal_valid(unit+unit, 4))
        self.assertTrue(pit.nal_valid(b"\1a\2ab", 1))
        for invalid in (b"", unit+b"\x01", unit[:-1], b"\0"*4, b"\xff"*4+unit):
            self.assertFalse(pit.nal_valid(invalid, 4))
        with self.assertRaises(ValueError):
            pit.nal_valid(unit, 3)

    def test_decoder_errors_are_confirmed_or_stop(self):
        one = (b"[h264 @ 0xa4] Invalid NAL unit size (-70 > 12).\n"
               b"[h264 @ 0xa4] missing picture in access unit with size 16\n")
        pit.diagnostics(b"", 0)
        pit.diagnostics(one*2, 2)
        for err, count in ((one, 0), (one, 2), (b"", 1), (one+b"other\n", 1), (b"a\nb", 1)):
            with self.assertRaises(ValueError):
                pit.diagnostics(err, count)

    def test_original_packet_bytes(self):
        raw = [b"\0\0\0\2ab", b"\0\0\0\3cd"]
        meta = {"streams": [dict(codec_name="h264", is_avc="true", nal_length_size="4")],
                "packets": [dict(pos=str(6*i), size="6", data_hash="SHA256:"+sha256(x).hexdigest())
                            for i, x in enumerate(raw)]}
        with tempfile.TemporaryDirectory() as tmp:
            path = Path(tmp)/"bytes"
            path.write_bytes(b"".join(raw))
            self.assertEqual(pit.inspect_lengths(path, meta), 1)
            path.write_bytes(raw[0]*2)
            with self.assertRaises(ValueError):
                pit.inspect_lengths(path, meta)
            meta["packets"][1]["pos"] = "0"
            with self.assertRaises(ValueError):
                pit.inspect_lengths(path, meta)

    def test_repeated_or_malformed_groups(self):
        r = row(1, 1, "a", badNAL=1)
        with self.assertRaises(ValueError):
            pit.describe([r, row(1, 2, "a")], CFG)
        report, queue = pit.describe([r, row(2, 1, "b", badNAL=2)], CFG)
        self.assertEqual(queue, [])
        self.assertEqual(report["damagedPackets"], 3)
        self.assertEqual(report["gates"]["damaged"], 2)
        report["damagedPackets"] = 1
        with self.assertRaises(ValueError):
            pit.verify_aggregate(report)



class ReleasedCounts(unittest.TestCase):
    def test_pinned_summary_without_file_or_participant_keys(self):
        report = pit.read(pit.REPORT)
        pit.verify(report)
        digest = sha256(pit.REPORT.read_bytes()).hexdigest()
        self.assertIn(digest, (pit.ROOT/"field-streams.js").read_text())
        self.assertEqual(report["totals"]["packets"], 47201)
        self.assertEqual(report["totals"]["damagedPackets"], 3)
        self.assertEqual(report["totals"]["gates"]["eligible"], 38)
        self.assertEqual(sum(v["candidateLimit"] for v in report["perArchive"]), 3)
        self.assertEqual(report["totals"]["reorderedAndOrdered"], 40)
        markers = ("file", "name", "path", "camera", "time", "person", "pts", "subject", "id",
                   "track", "frame", "hash", "session", "site", "reviewer", "email", "index")
        def scan(obj):
            if type(obj) is dict:
                self.assertTrue(set(k.lower() for k in obj).isdisjoint(markers))
                for value in obj.values():
                    scan(value)
            elif type(obj) is list:
                for value in obj:
                    scan(value)
            elif isinstance(obj, str):
                self.assertRegex(obj, "^[0-9a-f]{64}$")
            else:
                self.assertIs(type(obj), int)
        scan(report)

    def test_disallow_unverified_registrations_and_changed_totals(self):
        for k in ("reviewed", "registered", "reviewedQuietMS", "archiveBytes"):
            report = pit.read(pit.REPORT)
            report[k] += 1
            with self.assertRaises(ValueError):
                pit.verify(report)
        for k in ("damage", "extra"):
            report = pit.read(pit.REPORT)
            if k == "damage":
                report["perArchive"][3]["damagedPackets"] += 1
            else:
                report["totals"]["extraFiles"] += 1
            with self.assertRaises(ValueError):
                pit.verify(report)
