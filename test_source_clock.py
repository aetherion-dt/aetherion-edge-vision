"""Offline checks. No archive, source media or publisher request required."""
import copy
from fractions import Fraction as F
import json
from pathlib import Path
import tempfile
import unittest
from unittest.mock import patch
import zlib

from research import field_archives as archive, source_clock as clock


class Audit(unittest.TestCase):
    def test_public_reconstruction(self):
        with patch.object(archive, "urlopen", side_effect=AssertionError):
            doc = clock.verified()
        self.assertEqual((doc["candidates"], doc["registered"], doc["quietMS"]), (8, 0, 0))
        self.assertEqual(doc["excluded"], ["park"])
        self.assertEqual(sum(doc["archive"]["namedMP4"]), 42)
        rows = {x["result"]["key"]: x["result"] for x in doc["sources"]}
        self.assertEqual(rows["walkway"]["packets"], 600)
        self.assertEqual(rows["walkway"]["spanUS"], 19_987_000)
        self.assertEqual(rows["walkway"]["fromAverage"]["endUS"], -19_967_033)
        self.assertEqual(rows["walkway"]["fromRate"]["endUS"], -367)
        self.assertEqual(rows["concourse"]["fromAverage"]["worstUS"], -860265)
        self.assertEqual(rows["tunnel"]["fromAverage"]["worstUS"], 0)
        self.assertEqual([rows["factory"+str(i)]["from24"]["endUS"] for i in range(1, 5)],
                         [448483, 498333, 331487, 349349])
        self.assertEqual(rows["factory4"]["maxGapUS"], 68984)

    def test_clocks_and_fields(self):
        doc = clock.verified()
        source = doc["sources"][0]["input"]
        for key, wrong in (("gaps", []), ("gaps", [False]), ("base", "0/1"),
                           ("avg", "1/0"), ("rate", "unknown"), ("height", 720),
                           ("codec", "vp9"), ("ceilingMS", 9), ("private", "x")):
            with self.subTest(key=key), self.assertRaises(ValueError):
                clock.derive(dict(source, **{key: wrong}), 0)
        for item in doc["sources"]:
            self.assertEqual(set(item), {"result", "input"})
        self.assertNotRegex(clock.encode(doc).decode(), r'"(?:url|pts|id|user|path|file|track)"\s*:')
        doc["sources"][0]["result"]["spanUS"] += 1
        with tempfile.TemporaryDirectory() as folder:
            target = Path(folder).resolve() / "changed.json"
            target.write_bytes(clock.encode(doc))
            with patch.object(clock, "REPORT", target), self.assertRaises(ValueError):
                clock.verified()

    def test_maximum_not_necessarily_endpoint(self):
        times = [F(0), F(1, 30), F(1, 10)]
        self.assertEqual(clock.deviation(times, F(20)),
                         dict(ordinal=1, worstUS=16667, endUS=0))
        with self.assertRaises(ValueError):
            clock.deviation(times, F(0))

    def test_select_only_singleton_hashes_in_training(self):
        spec = dict(seed="example:", classPrefixes=list("0347"), folder="train")
        def row(i, digest, name="train"):
            return ([name, i], None, ".mp4", digest, 10)
        rows = [row(k, k*64) for k in "0347"]
        spec["digest"] = clock.DIGEST([x[3] for x in rows])
        other = [row("0", "a"*64), row("3", "a"*64, "test"), row("7", "f"*64, "test")]
        self.assertEqual(clock.training(list(reversed(rows+other)), spec), rows)
        with self.assertRaises(ValueError):
            clock.training(rows + [row("0", "0"*64, "test")], spec)

    def test_no_unknown_or_extra_source(self):
        plan = copy.deepcopy(clock.design())
        plan["production"]["digest"] = clock.DIGEST([x*64 for x in "3021"])
        with tempfile.TemporaryDirectory() as temp:
            directory = Path(temp).resolve()
            for name in [x*64 for x in "0123"] + [s["sha256"] for s in plan["other"]]:
                (directory / name).touch()
            self.assertEqual([p.name[0] for p in clock.originals(directory, plan)[:4]], list("3021"))
            with self.assertRaises(ValueError):
                clock.check_bytes(directory / ("0"*64), None, None)
            (directory / "extra").touch()
            with self.assertRaises(ValueError):
                clock.originals(directory, plan)

    def test_browser_pin(self):
        pin = clock.sha256(clock.REPORT.read_bytes()).hexdigest()
        self.assertIn(pin, (clock.ROOT / "source-clock.js").read_text())


def header(payload):
    data = bytes([len(payload)]) + payload
    return zlib.crc32(data).to_bytes(4, "little") + data


def fake(name=b"example.mp4"):
    member = header(bytes([2, 2, 4, 0, 8, 0, 0, 0, len(name)])+name)
    return b"Rar!\x1a\x07\x01\x00" + header(bytes([1, 0, 0])) + member + b"stub" + header(bytes([5, 0, 0]))


class HeaderChecks(unittest.TestCase):
    def test_count_headers_only(self):
        d = fake()
        self.assertEqual(archive.entries(len(d), lambda a, b: d[a:b]), [("mp4", 4, 8, 0)])
        # No payload CRC claim.
        f = d.replace(b"stub", b"xxxx")
        self.assertEqual(archive.entries(len(f), lambda a, b: f[a:b]), [("mp4", 4, 8, 0)])

    def test_damage_or_wrong_membership(self):
        d = fake()
        for row in (b"bad", d[:-1], d[:-7], d+b"extra",
                    fake(b"file.txt"), d[:9]+b"x"+d[10:]):
            with self.assertRaises(ValueError):
                archive.entries(len(row), lambda a, b: row[a:b])
        with self.assertRaises(ValueError):
            archive.summary([[]]*4)
        with self.assertRaises(ValueError):
            archive.read_range("https://example.invalid/", 1000, 0, 10)

    def test_local_limits(self):
        url = archive.BASE + "public-files/datasets/xjm2czccx9/files/x/file_downloaded"
        with patch.object(archive, "urlopen", side_effect=AssertionError):
            for start, end in [(-1, 2), (0, 2049), (1, 0), (0, 9999)]:
                with self.assertRaises(ValueError):
                    archive.read_range(url, 4000, start, end)


if __name__ == "__main__":
    unittest.main()
