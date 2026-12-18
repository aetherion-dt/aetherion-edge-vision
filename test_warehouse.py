"""Independent invariants for the paired synthetic warehouse study. No network."""
from copy import deepcopy
from hashlib import sha256
from html.parser import HTMLParser
from importlib.util import find_spec
import json
from pathlib import Path
from unittest import TestCase, skipUnless

import offline
from quickstart import public_path
from research import warehouse_source as src, warehouse_measure as model
from research import warehouse_score as score

ROOT = src.HERE.parent


def rect(x, y, w, h, ppm=350000):
    return [x*1000, y*1000, (x+w)*1000, (y+h)*1000, ppm]


class WarehouseRules(TestCase):
    def test_overlap_boundaries_and_ties(self):
        a = [0, 0, 20, 20]
        half = rect(0, 0, 10, 20)
        hit = rect(0, 0, 20, 20)
        self.assertEqual(score.assign([a, a], [half, hit]), {0: 0, 1: 1})
        self.assertEqual(score.assign([a], [half], 51), {})
        self.assertEqual(score.assign([a], [rect(20, 0, 20, 20)]), {})
        self.assertEqual(score.assign([], [half]), {})
        self.assertEqual(model.suppress([hit, half, hit]), [hit, half])
        self.assertEqual(model.suppress([hit, rect(0, 0, 11, 20)]), [hit])
        # The closest reference wins even if another one is first.
        self.assertEqual(score.assign([[1, 0, 21, 20], a], [hit]), {1: 0})

    def test_coordinates_omit_associations_and_other_classes(self):
        rows = [{"object type": "Person", "object id": 9412,
                 "2d bounding box visible": {"Camera_0019": [0, 1, 0, 1],
                                              "Camera_0000": [100, 100, 120, 147]}},
                {"object type": "PalletTruck", "2d bounding box visible": {}}]
        view = src.frame_boxes(rows)
        self.assertEqual(list(view), list(src.CAMERAS))
        self.assertEqual(view[19], [[0, 1, 1, 2]])
        self.assertEqual(view[0], [[100, 100, 121, 148]])
        self.assertEqual(sum(map(len, view.values())), 2)
        self.assertNotIn("9412", str(view))
        self.assertEqual([src.band([0, 0, 1, h]) for h in (47, 48, 95, 96)], [0, 1, 1, 2])
        rows[0]["2d bounding box visible"]["Camera_0000"] = [0, 0, 2, 1080]
        with self.assertRaises(ValueError):
            src.frame_boxes(rows)

    def test_switch_with_no_count_change_and_empty_view(self):
        boxes = [[0, 0, 20, 20], [20, 20, 40, 40], [40, 40, 60, 60]]
        first, second, third = [rect(i, i, 20, 20) for i in (0, 20, 40)]
        views = [[[first, second]], [[first, third]]]
        data = [[0, 75, boxes, [], views], [1, 75, [], [], [[[first]], [[]]]]]
        info = score.score_one(data, 0)
        self.assertEqual(info["all"], [1, 1, 1, 0, 3, 2])
        self.assertEqual(info["emptyPredictions"], [1, 0])
        self.assertEqual(info["equal"]["byCamera"][0], [1, 1])
        self.assertEqual(info["interior"], [0, 1, 1, 0])
        self.assertEqual(score.score_one(data, 0, score=350001)["all"], [0, 0, 0, 3, 0, 0])

    def test_inclusive_and_exclusive_edges(self):
        boxes = [[5, 5, 6, 8], [1800, 10, 1920, 102]]
        data = [[0, 75, boxes, [], [[[]], [[]]]]]
        for flag in (True, False):
            info = score.score_one(data, 0, exclusive=flag)
            self.assertEqual(info["all"][3], 2-int(flag))
            self.assertEqual(info["interior"][3], int(not flag))

    def test_routes_and_revision(self):
        self.assertEqual(set(src.INPUTS), {
            *(src.movie(c, v) for c in src.CAMERAS for v in (0, 1)),
            *(f"{name}/{item}.json" for name in src.SCENES for item in ("calibration", "ground_truth"))
        })
        self.assertEqual(src.SOURCE["prefix"], "MTMC_Tracking_2026/val/")
        self.assertEqual(sum(i["size"] for i in src.INPUTS.values()), 4634266328)
        self.assertEqual(src.SOURCE["license"], "CC BY 4.0")
        for name in ("Warehouse_026/videos/Camera_0000.mp4", "../ground_truth.json",
                     "Warehouse_021/videos/Camera_0006.mp4"):
            with self.assertRaises(ValueError):
                src.local(ROOT, name)
        for name in ("/media/warehouse/raw.mp4", "/outputs/camera.avi",
                     "/media/warehouse/c03-226-1.webp", "/work/offline/newcar.onnx"):
            self.assertIsNone(public_path(name))
        for profile in ("warehouse", "warehouse-rt"):
            paths = offline.assets(profile)
            self.assertEqual(len(paths), 9)
            self.assertNotIn(offline.STUDY_ROUTE, paths)
            for item in model.MODELS[:3]:
                values = [v for v in paths.values() if v[0] == item["key"] + ".onnx"]
                self.assertEqual(values[0][1:], (item["source"], item["sha256"]))

    @skipUnless(find_spec("numpy"), "NumPy is optional for recounts")
    def test_decode(self):
        import numpy as np
        raw = np.zeros((1, 84, 8400), dtype=np.float32)
        raw[0, :5, 8] = [320, 320, 100, 60, .5]
        raw[0, :5, 9] = [320, 320, 100, 60, .4]
        raw[0, :6, 10] = [200, 200, 10, 7, .7, .71]
        self.assertEqual(model.decode(raw, "dense", [640, 360, 140]),
                         [[810000, 450000, 1110000, 630000, 500000]])
        raw[0, 0, 3] = float("nan")
        with self.assertRaises(ValueError):
            model.decode(raw, "dense", [640, 360, 140])
        box = np.zeros((1, 300, 6), dtype=np.float32)
        box[0, 0] = [-.25, .25, 1.1, .5, .15, 0]
        self.assertEqual(model.decode(box, "normalized", [640, 640, 0]),
                         [[0, 270000, 1920000, 540000, 150000]])


class WarehouseRelease(TestCase):
    @classmethod
    def setUpClass(cls):
        cls.raw = (ROOT / "outputs/warehouse-study.json").read_bytes()
        cls.study = json.loads(cls.raw)
        cls.public = set(json.loads((ROOT / "public-files.json").read_bytes()))

    def test_recount_and_published_examples(self):
        self.assertIn(sha256(self.raw).hexdigest(), (ROOT / "warehouse.js").read_text())
        score.replay(ROOT / "outputs")
        result = self.study["summary"]
        self.assertEqual(len(result), 11)
        native = result["native"]
        self.assertEqual(len(native), 4)
        self.assertEqual([r["all"] for r in native], [
            [1295, 425, 122, 5912, 1745, 1469],
            [1286, 345, 117, 6006, 1654, 1450],
            [1779, 619, 84, 5272, 2484, 1960],
            [1415, 757, 79, 5503, 2212, 1546]])
        self.assertEqual([r["bands"][0] for r in native], [
            [0, 0, 0, 2757], [0, 1, 0, 2756], [0, 8, 1, 2748], [0, 4, 1, 2752]])
        examples = [r for r in self.study["examples"] if r[:2] == [16, 225]]
        self.assertEqual(len(examples), 1)
        self.assertEqual(score.score_one(examples, 0)["all"][:3], [2, 1, 1])
        self.assertEqual([native[0]["equal"][k] for k in ("positive", "changed")], [390, 22])
        for suffix in ("", ".ko", ".ja"):
            doc = (ROOT / ("docs/warehouse"+suffix+".md")).read_text()
            for number in ("7,754", "2,757", "390", "66.3%"):
                self.assertIn(number, doc)

    def test_reject_record_edits_and_unsampled_views(self):
        rows = json.loads((ROOT / "outputs/warehouse-records.json").read_bytes())
        self.assertNotIn("object id", json.dumps(rows))
        record = deepcopy(rows["rows"][0])
        for i, wrong in ((0, 6), (1, 74), (2, [[0, 0, 0, 0]]), (3, ["", ""])):
            rows["rows"][0] = deepcopy(record)
            rows["rows"][0][i] = wrong
            with self.assertRaises(ValueError):
                score.validate(rows)

    def test_derivatives_and_rgb_anchors(self):
        media = self.study["media"]
        self.assertIs(media["synthetic"], True)
        self.assertEqual([v["camera"] for v in media["views"]], [0, 3, 16])
        expected = {}
        for v in media["views"]:
            expected[v["film"]] = v["sha256"]
            expected[Path(v["film"]).with_suffix(".jpg").name] = v["poster"]
            for still in v["anchors"]:
                example, = [r for r in self.study["examples"]
                            if r[:2] == [v["camera"], still["frame"]]]
                self.assertEqual([s["bgr"] for s in still["views"]], example[3])
                for s in still["views"]:
                    expected[s["file"]] = s["sha256"]
        self.assertEqual(len(expected), 18)
        prefix = "media/warehouse/"
        self.assertEqual({prefix + s for s in expected}, {p for p in self.public if p.startswith(prefix)})
        for file, digest in expected.items():
            route = prefix + file
            self.assertEqual(public_path("/"+route), ROOT / route)
            self.assertEqual(sha256((ROOT / route).read_bytes()).hexdigest(), digest)

    def test_offline_entry(self):
        ids, inputs, scripts = [], [], []

        class Page(HTMLParser):
            def handle_starttag(self, tag, attrs):
                attr = dict(attrs)
                if "id" in attr:
                    ids.append(attr["id"])
                if tag == "input":
                    inputs.append(attr.get("type"))
                if tag == "script":
                    scripts.append(attr.get("src"))

        Page().feed((ROOT / "warehouse.html").read_text())
        self.assertEqual(len(set(ids)), len(ids))
        self.assertNotIn("file", inputs)
        self.assertIn("warehouse.js", scripts)
        for route in scripts + ["warehouse.html", "warehouse.css", "warehouse-worker.js",
                               "warehouse-rescore.js", "outputs/warehouse-records.json",
                               "outputs/warehouse-study.json"]:
            self.assertIn(route, self.public)
            self.assertEqual(public_path("/" + route), ROOT / route)
