"""Display-time reconstruction tests with small synthetic sequences."""
from copy import deepcopy
from hashlib import sha256
from pathlib import Path
from unittest import TestCase
from zipfile import ZipInfo
from zlib import crc32
from research import site_clock as site, site_frames as stills
from research import field_exposure as exposure, field_intake as register
from unittest.mock import patch


def member(name, offset, size):
    item = ZipInfo(name)
    item.header_offset = offset
    item.file_size = size
    return item


class SiteClock(TestCase):
    def test_directory_and_bytes(self):
        rows = [member("__MACOSX/x.mp4", 1, 3), member("202501-a.mp4", 13, 6),
                member("q/202501-b.MOV", 2, 6), member("202502-2.mp4", 6, 3),
                member("q/202501-c.mp4", 18, 7), member("README", 8, 8)]
        self.assertEqual([tuple(row[:4]) for row in site.select(rows)],
                         [("202501", 3, 6, 1), ("202502", 1, 3, 2)])
        with self.assertRaises(ValueError):
            list(site.select([*rows, member("202406-z.mp4", 2, 8)]))
        raw = b"fixture"
        valid = dict(bytes=len(raw), crc32=f"{crc32(raw):08x}", sha256=sha256(raw).hexdigest())
        self.assertEqual(site.verify(raw, valid), raw)
        for wrong in [dict(bytes=0), dict(crc32="12345678"), dict(sha256="")]:
            with self.assertRaises(ValueError):
                site.verify(raw, {**valid, **wrong})

    def test_half_open_ranges_and_ends(self):
        pts = [0, 100, 200, 300, 400, 650, 750, 900]
        frames = [100, 200, 650, 750]
        runs = site.ranges(pts, frames)
        self.assertEqual(runs, [[0, 1], [3, 5], [7, 8]])
        self.assertEqual(site.recover(pts, runs), frames)
        m = site.metrics(pts, frames, 1030)
        self.assertEqual((m["unavailableMS"], m["maxPacketStepMS"], m["maxFrameStepMS"]),
                         (580, 250, 450))
        self.assertEqual(m["over250MS"], 2)
        self.assertEqual((m["peakIndex"], m["peakNumerator"]), (2, 3140))

    def test_irregular_intervals_are_not_missing_packets(self):
        pts = [0, 250, 400, 850]
        m = site.metrics(pts, pts, 1000)
        self.assertEqual((m["missing"], m["unavailableMS"], m["peakNumerator"]), (0, 0, 400))
        for delta, count in ((250, 0), (251, 1)):
            v = [0, 500 + delta]
            self.assertEqual(site.metrics(v, v, 1000)["over250MS"], count)

    def test_refuse_ambiguous_timebases(self):
        for pts, decoded in [([0, 2], [0, 1]), ([0, 2], [0, 0]), ([0, 2], [2, 0]),
                             ([0, 2, 1], [0, 1]), ([0, 1], [0, True]), ([1, 2], [1, 2])]:
            with self.assertRaises(ValueError):
                site.metrics(pts, decoded, 10)
        with self.assertRaises(ValueError):
            site.metrics([0, 10], [0, 10], 10)
        for runs in [[[0, 1], [1, 2]], [[0, 4]], [[True, 2]], [[1, 1]], [[0, 2], [1, 2]]]:
            with self.assertRaises(ValueError):
                site.recover([0, 40, 80], runs)

    def test_reproduce_all_public_timelines(self):
        receipt = site.spec()
        doc = site.stored()
        self.assertEqual(sum(x["listed"] for x in receipt["samples"]), 108)
        self.assertEqual([x["key"] for x in doc["samples"] if x["summary"]["missing"]],
                         ["S03", "S04", "S11"])
        self.assertEqual(doc["totals"], dict(packets=11542, decoded=11055, missing=487,
                         over250MS=881, unavailableMS=20493, filesWithGaps=3, filesWithErrors=3, listed=11))
        example = doc["samples"][3]
        self.assertEqual((example["summary"]["peakNumerator"], example["summary"]["peakIndex"]),
                         (10786050, 820))
        for mutate in [lambda x: x["samples"].reverse(), lambda x: x["samples"][3]["missingRuns"].pop(),
                       lambda x: x["totals"].update(over250MS=882),
                       lambda x: x["samples"][1].update(probeErrors=1),
                       lambda x: x["samples"][3]["packetMS"].__setitem__(2, 0)]:
            copy = deepcopy(doc)
            mutate(copy)
            with self.assertRaises(ValueError):
                site.audit(copy, receipt)

    def test_transcriptions_and_images(self):
        a = stills.audit()["samples"]
        self.assertEqual([x["displayElapsed"] for x in a["S04"]["shots"]], [0, 38, 140, 170])
        self.assertEqual([x["displayElapsed"] for x in a["S09"]["shots"]], [0, 17, 27, 33])
        for key in a:
            for row in a[key]["shots"]:
                self.assertIn(row["sha256"], exposure.snapshot()["assets"].values())
        with self.assertRaisesRegex(ValueError, "display"):
            stills.seconds("24:00:00")
        with patch.object(stills, "PIN", "bad"), self.assertRaisesRegex(ValueError, "checksum"):
            stills.audit()

    def test_receipt_and_output_checksum(self):
        with patch.object(site, "PIN", "bad"), self.assertRaisesRegex(ValueError, "receipt"):
            site.spec()
        with patch.object(site, "OUTPUT_PIN", "bad"), self.assertRaisesRegex(ValueError, "checksum"):
            site.stored()


class AdditionalExclusions(TestCase):
    def test_existing_snapshot_and_live_gate(self):
        original = register.history()
        active = exposure.supplement(original)
        self.assertEqual((len(original[1]), len(original[2]), len(original[3])), (348, 36, 1))
        self.assertTrue(original[1] < active[1])
        self.assertEqual((len(active[1]), len(active[2]), len(active[3])), (2012, 36, 3))
        self.assertEqual(register.run("history")["previouslyUsed"], active[0])
        self.assertEqual(active[0]["additionalFullSHA256"], 1664)
        self.assertEqual(active[0]["groupSizesBeforeUnion"]["indoor"], 28)
        self.assertEqual(active[0]["groupSizesBeforeUnion"]["indoorExcerpts"], 12)
        self.assertEqual(active[0]["groupSizesBeforeUnion"]["torsoValidation"], 296)
        self.assertEqual(active[0]["reusableAsUnseen"], 0)
        for group in exposure.inventory(exposure.snapshot()).values():
            self.assertTrue(group and group <= active[1])
            with self.assertRaisesRegex(ValueError, "Previously used"):
                register.inspect_source(Path("missing"), min(group), active)
        for item in site.spec()["samples"]:
            self.assertIn(item["sha256"], active[1])
        self.assertTrue(all(h not in active[1] for _, h in active[3]))

    def test_fail_closed_on_changes(self):
        with patch.object(exposure, "PIN", "bad"), self.assertRaisesRegex(ValueError, "exclusions"):
            register.current_history()
        data = exposure.snapshot()
        data["groups"]["smoke"][0] = data["groups"]["smoke"][1]
        with self.assertRaisesRegex(ValueError, "Repeated"):
            exposure.inventory(data)
        data = exposure.snapshot()
        data["prefixes"][0]["bytes"] = -1
        with patch.object(exposure, "snapshot", return_value=data), self.assertRaisesRegex(ValueError, "prefixes"):
            register.current_history()
        with self.assertRaisesRegex(ValueError, "set changed"):
            exposure.recheck("flame", [])
