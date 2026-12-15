"""Standard-library tests. Fixtures are bytes and geometry, with no sample images."""
from copy import deepcopy
import json
from pathlib import Path
import struct
from tempfile import TemporaryDirectory
from unittest import TestCase
from unittest.mock import patch
import zlib

from research import aerial_inputs as src, aerial_metrics as met, aerial_trial as run
from research import verify_aerial as audit


def header(name, flags=8, method=8):
    return struct.pack("<4s5H3I2H", b"PK\x03\x04", 20, flags, method, 0, 0, 0, 0, 0,
                       len(name), 0) + name.encode()


def pack(data):
    stream = zlib.compressobj(wbits=-15)
    return stream.compress(data) + stream.flush()


def container(bad_crc=False, member="data/frame_000000.jpg", w=1920):
    # A deliberately minimal JPEG outline to exercise the marker parser only.
    data = b"\xff\xd8\xff\xc0" + struct.pack(">HBHH", 7, 8, 1080, w) + b"\xff\xd9"
    packed = pack(data)
    end = struct.pack("<4sIII", b"PK\x07\x08", zlib.crc32(data) ^ int(bad_crc),
                      len(packed), len(data))
    archive = header("data/", 0, 0)+header(member)+packed+end
    return header("data.zip")+pack(archive)


def xml(label="Human", name="frame_000000.PNG", rotation="0"):
    return f"""<annotation><filename>{name}</filename><size><width>1920</width>
        <height>1080</height></size><object><name>{label}</name>
        <attributes><attribute><name>rotation</name><value>{rotation}</value>
        </attribute></attributes><bndbox><xmin>480</xmin><ymin>270</ymin>
        <xmax>1440</xmax><ymax>810</ymax></bndbox></object></annotation>""".encode()


class Acquisition(TestCase):
    def test_descriptor_and_prefix_consistency(self):
        payload = container()
        self.assertEqual(src.first_image(payload, "data.zip")[0], 0)
        with self.assertRaises(src.Incomplete):
            src.first_image(payload[:30], "data.zip")
        for bad in [container(True), container(member="../bad.jpg"), container(w=1900)]:
            with self.assertRaises(ValueError):
                src.first_image(bad, "data.zip")
        with self.assertRaises(ValueError):
            src.first_image(payload, "wrong.zip")

    def test_refuse_unbounded_or_unrelated_requests(self):
        group = src.ARCHIVES[0]
        with patch.object(src, "urlopen") as network:
            for item, span in [(group, None), (group, (-1, 9)), (group, (0, src.MAX_PREFIX)),
                               ({"name": "other.zip"}, (0, 100))]:
                with self.assertRaises(ValueError), src.remote(item, span):
                    self.fail("Expected refusal")
            network.assert_not_called()
            resp = network.return_value.__enter__.return_value
            resp.geturl.return_value = src.API+"/files/"+group["name"]+"/content"
            for resp.status, resp.headers in [(200, {}), (206, {"Content-Range": "bytes 0-3/4"})]:
                with self.assertRaises(ValueError), src.remote(group, (0, 3)):
                    self.fail("Expected refusal")
            resp.read.assert_not_called()

    def test_private_path_and_conflicting_inputs(self):
        with TemporaryDirectory() as tmp, patch.object(src, "ROOT", Path(tmp).resolve()):
            folder = src.workspace("small-2", True)
            for name in ["../a", "", " ", "elsewhere/name", "C:"]:
                with self.assertRaises(ValueError):
                    src.workspace(name, True)
            target = folder / "input"
            src.save(target, b"abc")
            src.save(target, b"abc")
            with self.assertRaises(ValueError):
                src.save(target, b"ab")
            with self.assertRaises(ValueError):
                src.raw_file(target, 2)

    def test_class_and_crop_geometry_in_both_formats(self):
        voc, yolo = xml(), b"0 .5 .5 .5 .5"
        boxes, delta = src.match_labels(voc, yolo, 0)
        self.assertEqual(boxes, [[(480, 270, 1440, 810)], []])
        self.assertEqual(delta, 0)
        for pair in [(voc, b"1 .5 .5 .5 .5"), (voc, b"0 .501 .5 .5 .5"),
                     (voc, b"0 nan 0 1 1"), (voc, b"0 .5 0 -1 -1"),
                     (xml(name="frame_000001.PNG"), yolo), (xml("Other"), yolo),
                     (xml(rotation="1"), yolo), (b"<!ENTITY>"+voc, yolo)]:
            with self.assertRaises(ValueError):
                src.match_labels(*pair, 0)

    def test_manifest_and_input_order(self):
        manifest = audit.load_manifest()
        self.assertEqual([sum(e[key][k] for e in manifest["frames"])
                          for key in ["boxes", "acrossCenter"] for k in [0, 1]], [177, 679, 3, 52])


class CropGeometry(TestCase):
    def test_layout_ownership_and_count(self):
        for spec in src.PLAN["layouts"]:
            crops = met.crops(spec["id"])
            self.assertEqual(len(crops), spec["calls"])
            for x in (0, 639, 640, 959.999, 960, 1080, 1280, 1919):
                for y in (0, 359, 360, 720, 1079):
                    owners = [row for row in crops if row[4] <= x < row[5] and row[1] <= y < row[3]]
                    self.assertEqual(len(owners), 1)
                    self.assertTrue(owners[0][0] <= x < owners[0][2])
        with self.assertRaises(ValueError):
            met.crops("missing")

    def test_center_tie_goes_right(self):
        left, right = met.crops("squares")
        self.assertIsNone(met.restore(left, (900/1080, 0, 1020/1080, 1)))
        self.assertEqual(met.restore(right, (60/1080, -1, 180/1080, 1.5)), (900, 0, 1020, 1080))
        self.assertEqual(met.restore(met.crops("grid")[4], (0, 0, 1, 1)), (640, 360, 1280, 720))
        self.assertIsNone(met.restore(right, (1.1, 0, 1.2, 1)))
        with self.assertRaises(ValueError):
            met.restore(right, (float("nan"), 0, 1, 1))

    def test_stable_confidence_and_iou_inclusive(self):
        a, b = (0, 0, 4, 2), (10, 0, 11, 1)
        half = (0, 0, 2, 2)
        self.assertEqual(met.iou(a, half), .5)
        self.assertEqual(met.assign([a, b], [(.35, a), (.51, half), (.15, b), (.1, b)]),
                         [({0, 1}, 1), ({0}, 1), ({0}, 0), (set(), 0)])
        self.assertEqual(met.assign([a, a], [(.65, a)])[-1], ({0}, 0))
        self.assertEqual(met.assign([], [(.65, a)])[-1], (set(), 1))
        self.assertIsNone(met.ratio(0, 0))

    def test_unchanged_total_can_hide_gains_and_losses(self):
        a, b = (0, 1, 8, 5), (951, 4, 970, 8)
        preds = {view: [[(.52, a)], []] for view in met.VIEWS}
        preds["squares"] = [[(.56, b), (.36, b)], []]
        rows = met.count([[a, b], []], preds)
        self.assertEqual(rows["squares"][0][1], [1, 1, 1, 1, 1, 1])
        self.assertEqual(rows["halves"][0][1], [1, 0, 1, 0, 0, 0])
        self.assertEqual(rows["grid"][1][1], [0]*6)
        totals = met.pool([rows["squares"][0][1]], [rows["full"][0][1]], 2, 1)
        self.assertEqual(totals["winTieLoss"], [0, 1, 0])
        self.assertEqual(totals["deltaFP"], 1)
        self.assertEqual(totals["centerRecall"], 1)

    def test_all_orders_and_repeat_guard(self):
        self.assertEqual([run.order(i, 0)[0] for i in range(1, 5)], met.VIEWS)
        self.assertEqual(run.order(1, 1), run.order(2, 0))

        class Dummy:
            seen = 0

            def predict(self, image, view):
                self.seen += 1
                return [[], []] if self.seen < 5 else [[(.7, (1, 1, 2, 2))], []]

        with self.assertRaisesRegex(ValueError, "changed"):
            run.measure(Dummy(), 1, None, [[], []])


class PublishedParking(TestCase):
    @classmethod
    def setUpClass(cls):
        cls.manifest = audit.load_manifest()
        cls.raw = json.loads(audit.RUNS.read_bytes())

    def test_rebuild_all_counts_and_timings(self):
        report = audit.derive()
        self.assertEqual((audit.encoded(report)+"\n").encode(), audit.REPORT.read_bytes())
        audit.verify_web(report)
        self.assertEqual(len(report["rows"]), 96)
        for cell in report["rows"]:
            tp, fp, fn = (cell[key] for key in ("tp", "fp", "fn"))
            self.assertEqual(tp, sum(cell["frameTP"]))
            self.assertEqual(fp, sum(cell["frameFP"]))
            self.assertEqual(tp+fn, sum(cell["frameReference"]))
            self.assertEqual(cell["deltaFP"], sum(cell["frameFPChanges"]))
            self.assertEqual(cell["gained"]-cell["lost"], sum(cell["frameChanges"]))
            self.assertEqual(sum(cell["winTieLoss"]), 11)
            self.assertEqual(cell["calls"], len(met.crops(cell["view"])))
            runs = next(o["samples"] for o in self.raw["runs"] if o["model"] == cell["model"])
            i = met.VIEWS.index(cell["view"])
            medians = [sorted(run["results"][i]["durationUS"])[1] for run in runs]
            self.assertEqual(cell["medianUS"], sorted(medians)[5])

    def test_reject_changed_measurements_and_fields_that_do_not_belong(self):
        for field, value in (("view", "other"), ("durationUS", [1, 2]), ("durationUS", [1, 1, 0]),
                             ("counts", []), ("coordinates", []), ("image", "file")):
            changed = deepcopy(self.raw)
            changed["runs"][0]["samples"][0]["results"][0][field] = value
            with self.subTest(field=field), self.assertRaises(ValueError):
                audit.validate(changed, self.manifest)
        changed = deepcopy(self.raw)
        changed["runs"][0]["sha256"] = "0"*64
        with self.assertRaises(ValueError):
            audit.validate(changed, self.manifest)
        changed = deepcopy(self.raw)
        changed["runs"][0]["samples"][0]["results"][1]["counts"][0][1][4] = 999
        with self.assertRaises(ValueError):
            audit.validate(changed, self.manifest)

    def test_reject_non_monotone_rows_and_false_seams(self):
        for col in (1, 3):
            changed = deepcopy(self.raw)
            row = changed["runs"][0]["samples"][0]["results"][0]["counts"][0][3]
            row[col] += 999
            with self.assertRaises(ValueError):
                audit.validate(changed, self.manifest)

    def test_tampered_web_copy_is_rejected(self):
        with TemporaryDirectory() as temp, patch.object(audit, "PAGE", Path(temp)/"parking.html"):
            result = audit.derive()
            incorrect = deepcopy(result)
            incorrect["rows"][0]["tp"] += 1
            audit.PAGE.write_text('<script id="parking-data" type="application/json">' +
                                  audit.encoded(incorrect, compact=True) + '</script>', encoding="utf8")
            with self.assertRaises(ValueError):
                audit.verify_web(result)
