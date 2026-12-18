"""Invariants for choosing an extra crop. No model, network or raw video required."""
from __future__ import annotations

from importlib.util import find_spec
import json
from pathlib import Path
from unittest import TestCase, skipUnless

from research import zoom_measure as detector, zoom_source as z


ROOT = z.HERE.parent
NUMPY = find_spec("numpy") is not None
CV = find_spec("cv2") is not None


class ExtraCrop(TestCase):
    def test_manifest(self):
        self.assertEqual(len(z.INPUTS), 168)
        self.assertEqual(sum(f["size"] for f in z.INPUTS.values()), 20599966625)
        self.assertEqual([len(pair["cameras"]) for pair in z.SETS], [19, 20, 19, 18])
        self.assertEqual(z.MANIFEST["prefix"], "MTMC_Tracking_2026/train/")
        self.assertEqual(z.MANIFEST["license"], "CC BY 4.0")
        names = {z.movie(*key) for key in z.keys()}
        self.assertEqual(len(names), 152)
        self.assertEqual(names, {k for k in z.INPUTS if k.endswith(".mp4")})
        self.assertEqual(tuple(range(300, 9000, 600)), z.FRAMES)
        self.assertEqual(tuple(f-15 for f in z.FRAMES), z.DECODE[::2])
        self.assertEqual(z.FRAMES, z.DECODE[1::2])
        self.assertEqual(len(names)*len(z.FRAMES)*16*2, z.PLAN["runs"]["forwardsPerRun"])
        self.assertEqual(detector.CUTS, (350000, 500000))
        self.assertEqual(detector.SIDE, 480)
        for pair in z.SETS:
            for name in ("calibration", "ground_truth"):
                self.assertEqual(len({z.INPUTS[pair[r]+"/"+name+".json"]["sha256"]
                                      for r in z.RENDERS}), 1)
        for invalid in ("Warehouse_026/ground_truth.json", "Warehouse_020/calibration.json",
                        "Warehouse_000/../Warehouse_000/ground_truth.json"):
            with self.assertRaises(ValueError):
                z.path(ROOT, invalid)
        with self.assertRaises(ValueError):
            z.movie(0, 18, 0)

    def test_grid_order_and_center_tie(self):
        self.assertEqual(detector.WINDOWS[7], (720, 300))
        self.assertEqual(detector.WINDOWS[14], (1440, 600))
        self.assertEqual(detector.choose([0]*15), 7)
        a = [0]*15
        a[11] = a[3] = a[4] = 2
        self.assertEqual(detector.choose(a), 3)
        with self.assertRaises(ValueError):
            detector.choose(a[:-1])

    @skipUnless(NUMPY and CV, "Input motion requires NumPy and OpenCV")
    def test_luma_and_activity(self):
        import numpy as np
        a = np.zeros((1080, 1920, 3), dtype=np.uint8)
        b = a.copy()
        b[::2] = 255
        self.assertEqual(np.unique(detector.luma(b)).tolist(), [128])
        self.assertEqual(detector.totals(detector.motion(a, b)), [72*72*63]*15)
        b[:] = [0, 0, 255]
        self.assertEqual(np.unique(detector.luma(b)).tolist(), [77])
        b[:] = 14
        b[24:30, 24:30] = 15
        b[18:24, 24:30] = 255  # Ignored 24 px rim.
        self.assertEqual(detector.totals(detector.motion(a, b)), [1]+[0]*14)

    @skipUnless(NUMPY, "Block tests require NumPy")
    def test_mask_uses_block_centers(self):
        import numpy as np
        activity = np.ones((180, 320), dtype=np.int32)
        boxes = [[9000, 9000, 21000, 21000, 350000], [0, 0, 80000, 90000, 349999]]
        result = detector.without_boxes(activity, boxes, 350000)
        self.assertEqual(np.count_nonzero(result == 0), 16)
        self.assertEqual(result[0, :6].tolist(), [0, 0, 0, 0, 1, 1])
        self.assertTrue(activity.all())
        near = [[9001, 9001, 21001, 21001, 500000]]
        self.assertEqual(detector.without_boxes(activity, near, 500000)[1, :6].tolist(),
                         [1, 0, 0, 0, 0, 1])

    @skipUnless(NUMPY, "Numeric outputs require NumPy")
    def test_corners_and_top_class_order(self):
        import numpy as np
        raw = np.array([[[0, 140, 640, 500, .35, 0], [2, 150, 200, 400, .8, 1]]],
                       dtype=np.float32)
        self.assertEqual(detector.unpack([raw], 0), [([0, 0, 1920000, 1080000, 350000], 0)])
        self.assertEqual(detector.unpack([raw], 0, 1),
                         [([360000, 105000, 840000, 375000, 350000], 0)])
        centers = np.full((1, 100, 4), .5, dtype=np.float32)
        logits = np.zeros((1, 100, 91), dtype=np.float32)
        # Among 100 tied pairs, person appears at flattened indices 1 and 92.
        want = [1560000, 720000, 1800000, 960000, 500000]
        self.assertEqual(detector.unpack([centers, logits], 1, 14), [(want, 0), (want, 1)])
        logits[0, 55, 1] = 4.
        self.assertEqual(detector.unpack([centers, logits], 1)[0],
                         ([480000, 270000, 1440000, 810000, 982014], 55))
        logits[0, 40, 1] = np.nan
        with self.assertRaises(ValueError):
            detector.unpack([centers, logits], 1)


class Recount(TestCase):
    def test_retain_existing_and_boundaries(self):
        from research import zoom_rules as q
        a = [0, 0, 100000, 100000, 350000]
        b = [0, 0, 100000, 100000, 970000]
        c = [50000, 0, 100000, 100000, 500000]  # Exactly 0.5, keep.
        bad = [420000, 10000, 478000, 100000, 600000]
        good = [420000, 10000, 477999, 100000, 550000]
        slots = [[a], [b, bad, good, c], *[[] for _ in range(14)]]
        self.assertEqual(q.merge(slots, 0, 350000), [(a, 0, 0), (good, 1, 2), (c, 1, 3)])
        self.assertEqual(q.merge(slots, -1, 350000), [(a, 0, 0)])
        self.assertTrue(q.touches(bad, 0))
        self.assertFalse(q.touches(good, 0))
        self.assertFalse(q.touches(b, 0))
        self.assertFalse(q.duplicate(a, c))
        self.assertTrue(q.duplicate(a, b))

    def test_expected_count_uses_the_same_location_in_both_renders(self):
        from research import zoom_rules as q
        box = [60000, 60000, 78000, 94000, 600000]
        methods = [[[], 0, [[], [box], *[[] for _ in range(14)]]]]
        view = [[], [], 0, methods]
        ref = [[60, 60, 78, 94]]
        row = [0, 1, 300, ref, [view, view]]
        r = q.single(row, 0)
        self.assertEqual(r[0][:6], [0, 0, 0, 15, 15, 0])
        self.assertEqual(r[2][:6], [1, 0, 0, 14, 14, 0])
        self.assertEqual(r[4][:6], [15, 0, 0, 0, 0, 0])
        self.assertEqual(q.rate_diff(r), [14, 15, 0])
        self.assertEqual(q.masks(ref), [1, 0, 0, 1])
        row[3] = []
        self.assertEqual(q.single(row, 0)[2][-6:], [1]*6)

    def test_swapping_does_not_change_the_underlying_detections(self):
        from research import zoom_rules as q
        a = [[[], 0, [[], [[0, 0, 6000, 21000, 800000]], *[[] for _ in range(14)]]]]
        b = [[[], 7, a[0][2]]]
        row = [0, 1, 300, [[0, 0, 6, 21]], [[[], [], 7, a], [[], [], 7, b]]]
        r = q.single(row, 0)
        self.assertEqual(r[4][:4], [0, 15, 0, 0])
        self.assertEqual(r[5][:4], [0, 0, 15, 0])
        self.assertEqual(r[6][:4], [15, 0, 0, 0])
        self.assertEqual(r[6][18:22], [0, 0, 0, 0])

    def test_prior_examples(self):
        from research import zoom_score as t, zoom_rules as q
        p = ROOT / "outputs" / t.DEMO
        self.assertEqual(z.src.digest(p), t.GALLERY)
        data = json.loads(p.read_bytes())
        self.assertTrue(data["synthetic"])
        self.assertEqual(data["plan"], z.PLAN_HASH)
        self.assertEqual(len(data["examples"]), 12)
        for ex in data["examples"]:
            self.assertIn(ex["frame"], (75, 225))
            self.assertIn(ex["camera"], (0, 3, 16))
            self.assertEqual(detector.choose(ex["motion"]), ex["choice"])
            for m, method in enumerate(ex["methods"]):
                slots = [r["boxes"] for r in method["views"]]
                t.validate_method([method["sums"], method["choice"], slots], ex["motion"])
                for v in method["views"]:
                    self.assertEqual(len(v["masks"]), len(v["boxes"])*m)
                if (ex["camera"], ex["frame"], ex["render"], m) == (3, 75, 0, 1):
                    result = q.hits(ex["references"], slots, 500000, 50)
                    self.assertEqual(len(ex["references"]), 19)
                    self.assertEqual([(result[j][0].bit_count(), result[j][1]) for j in (-1, 3)],
                                     [(3, 3), (7, 7)])

    def test_costs_apply_choices_in_capture_order(self):
        from research import zoom_score as t
        def view(x):
            return [[], [], x, [[[], x], [[], x]]]
        rows = [[0, 0, n, [], [view(1), view(3)]] for n in z.FRAMES]
        times = []
        for i in range(2):
            for _ in z.FRAMES:
                v = [1000000]*17
                v[2+i*2] = 10000000
                times.append([2000000, v, v])
        r = t.costs(dict(rows=rows), [times])[0][1]
        self.assertEqual(r["motion"], [11., 11.])
        self.assertEqual(r["residual"], [11., 11.])
        self.assertEqual(r["residualSelection"], [3., 3.])
        self.assertEqual(t.quantiles([1_000_000*n for n in range(1, 21)]), [10.5, 19.0])


class ZoomPublication(TestCase):
    @classmethod
    def setUpClass(cls):
        from research import zoom_export_check as probe
        cls.probe = probe
        cls.examples = json.loads(probe.EXAMPLES.read_bytes())["examples"]
        cls.public = set(json.loads((ROOT / "public-files.json").read_bytes()))

    def test_downloads_and_pins(self):
        import offline
        asset = offline.assets("zoom")
        self.assertEqual(len(asset), 8)
        worker = (ROOT / "zoom-worker.js").read_text()
        for source in detector.MODELS:
            url = source["source"]
            end = url.removeprefix("https://huggingface.co/")
            self.assertEqual(asset["/weights/"+end],
                             (source["key"]+".onnx", url, source["sha256"]))
            for text in (end, source["sha256"], str(source["size"])):
                self.assertIn(text, worker)
        self.assertEqual(z.src.digest(self.probe.EXAMPLES), self.probe.PIN)
        web = (ROOT / "zoom-core.js").read_text()
        for key in (z.PLAN_HASH, self.probe.PIN):
            self.assertIn(key, web)
        self.assertFalse(any(x.endswith((".onnx", ".safetensors")) for x in self.public))
        for file in ("zoom.html", "zoom.css", "worker-runtime.js", "zoom-worker.js", "zoom.js",
                     "zoom-core.js", "zoom-copy.js", "zoom-view.js", "zoom-input.js",
                     "outputs/zoom-examples.json", "media/zoom-preview.jpg"):
            self.assertIn(file, self.public)
        self.assertIn("zoom.html</loc>", (ROOT/"sitemap.xml").read_text())
        self.assertIn('"zoom",', (ROOT / "navigation.js").read_text())

    def test_binary_examples(self):
        import base64
        for ex in self.examples:
            img = "media/warehouse/" + ex["still"]
            self.assertIn(img, self.public)
            self.assertEqual(z.src.digest(ROOT / img), ex["sha256"])
            self.assertEqual(len(base64.b64decode(ex["luma"], validate=True)), 320*180)
            for view in ex["methods"][1]["views"]:
                for mask in view["masks"]:
                    data = base64.b64decode(mask, validate=True)
                    self.assertEqual(len(data), (78*78+7)//8)
                    self.assertEqual(data[-1] & 15, 0)

    def test_upstream_export_check(self):
        probe = self.probe
        doc = json.loads((ROOT / "outputs/zoom-conversion.json").read_bytes())
        self.assertEqual((doc["plan"], doc["examples"]), (z.PLAN_HASH, probe.PIN))
        for key, info in zip(("onnx", "upstream", "config"), (probe.GRAPH, probe.WEIGHTS, probe.CONFIG)):
            self.assertEqual(doc["digests"][key], info["sha256"])
        rows = doc["comparisons"]
        files = {e["still"] for e in self.examples}
        self.assertEqual({(r["file"], r["region"]) for r in rows},
                         {(f, i) for f in files for i in (None, *range(1, 16))})
        self.assertEqual({v["file"] for v in doc["pilComparisons"]}, files)
        for key, part in (("full", rows[:12]), ("crops", rows[12:]),
                          ("both", rows), ("pil", doc["pilComparisons"])):
            self.assertEqual(probe.summary(part), doc[key])
            for row in part:
                self.assertEqual(row["onnx"], row["common"] + row["onnxOnly"])
                self.assertEqual(row["upstream"], row["common"] + row["upstreamOnly"])
        self.assertEqual((doc["full"]["common"], doc["pil"]["common"]), (35, 33))
        self.assertEqual([doc["both"][key] for key in ("passes", "onnx", "upstream", "common",
                                                        "changedBits")], [192, 179, 179, 179, 0])
        self.assertLess(doc["both"]["maxCornerPx"], .021)
        self.assertAlmostEqual(doc["both"]["allQueryMaxCornerPx"], 272.91, places=2)

    def test_browser_sweep(self):
        from research import zoom_devices
        doc = json.loads((ROOT / "outputs/zoom-devices.json").read_bytes())
        src = [{k: v for k, v in d.items() if k != "browser"} for d in doc["checks"]]
        self.assertEqual(zoom_devices.collect(src), doc)
        counted = sum(b[4] >= detector.CUTS[1] for e in self.examples
                      for view in e["methods"][1]["views"] for b in view["boxes"])
        self.assertEqual(counted, 179)
        for record in doc["checks"]:
            for j, result in enumerate(record["results"]):
                self.assertEqual(result["maskPairs"], j * counted)
                self.assertEqual(sum(result[k] for k in
                                     ("boxCount", "matchCount", "position", "maskBits")), 0)

    def test_examples_have_one_camera_and_clock_per_comparison(self):
        from research import zoom_rules as q
        for cam, f, ver, m, raw, rem, match in [
            (3, 75, 0, 1, 5, 5, [(-1, 3, 0), (3, 7, 0), (4, 4, 0), (15, 8, 0)]),
            (3, 75, 0, 0, 5, 5, [(-1, 3, 0), (3, 6, 0)]),
            (16, 225, 0, 1, 7, 6, [(6, 3, 1), (5, 5, 1)]),
        ]:
            e, = [r for r in self.examples if (r["camera"], r["frame"], r["render"]) == (cam, f, ver)]
            method = e["methods"][m]
            self.assertEqual((e["choice"]+1, method["choice"]+1), (raw, rem))
            slots = [view["boxes"] for view in method["views"]]
            hits = q.hits(e["references"], slots, detector.CUTS[m], 50)
            for place, n, extra in match:
                self.assertEqual((hits[place][0].bit_count(), hits[place][1]), (n, n+extra))

    def test_guides(self):
        for suffix in ("", ".ko", ".ja"):
            page = (ROOT / f"docs/zoom{suffix}.md").read_text()
            for s in ("179", "272.91", "384", "RF-DETR Seg Nano", "YOLO26s", "CC BY 4.0",
                      "Apache-2.0", "AGPL-3.0", "outputs/zoom-devices.json",
                      "outputs/zoom-conversion.json", "research/zoom-plan.json"):
                self.assertIn(s, page)
            for kind in ("scene", "phone", "live", "motion"):
                img = f"images/zoom/{kind}{suffix}.jpg"
                self.assertIn(img, page)
                self.assertEqual((ROOT / "docs" / img).read_bytes()[:3], b"\xff\xd8\xff")
            self.assertIn(f"docs/zoom{suffix}.md", (ROOT / f"media/SOURCES{suffix}.md").read_text())
