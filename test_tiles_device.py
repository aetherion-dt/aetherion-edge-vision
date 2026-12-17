"""CPU and JS parity receipts, public sample scope and negative controls."""
from copy import deepcopy
import unittest

import quickstart
from research import support_campus as campus, tiles_parity as parity

demo = parity.demo
data = parity.data


class Samples(unittest.TestCase):
    def setUp(self):
        self.document = parity.report.read(demo.TABLE)

    def test_reviewed_stills(self):
        demo.verify(self.document)
        self.assertEqual(data.digest(data.encode(self.document)), parity.PICTURES)
        cases = self.document["frames"]
        self.assertEqual({key: item["second"] for key, item in cases.items()},
                         {"G424": 113, "G340": 10, "G423": 207})
        self.assertEqual({v for v in quickstart.PUBLIC if v.startswith("media/tiles/")},
                         {x["file"] for x in cases.values()})
        for c, item in cases.items():
            self.assertEqual(quickstart.public_path("/"+item["file"]), demo.name(c))
            self.assertTrue(0 <= item["selection"] < len(item["boxes"]))
        for name in ["work/tiles/raw/G423.avi", "work/campus-1/F1C12.mp4", "media/tiles/g424.mp4",
                     "media/tiles/../../work/offline/scale.onnx", "outputs/tiles-private.json"]:
            self.assertIsNone(quickstart.public_path("/"+name))

    def test_no_unknown_data_or_changed_geometry(self):
        for k, value in [("selection", 22), ("user", "unsafe"), ("boxes", [[0, 1, 0, 2]]),
                         ("width", 1), ("sha256", "a"*64)]:
            obj = deepcopy(self.document)
            obj["frames"]["G340"][k] = value
            with self.subTest(k=k), self.assertRaises(ValueError):
                demo.verify(obj)
        raw = demo.name("G423").read_bytes()
        with self.assertRaises(ValueError):
            demo.safe_png(raw[:-1], 1920, 1072)

    def test_observed_peak(self):
        trigger = campus.design()["trigger"]
        frame = self.document["frames"][trigger["camera"]]
        score = frame["rankings"][trigger["model"]][trigger["method"]][0][0]
        self.assertGreater(score, 1)
        self.assertAlmostEqual(score, trigger["rankScore"], places=10)
        self.assertAlmostEqual(score, trigger["numerator"]/(trigger["peakCoverage"]+1e-6))
        self.assertLessEqual(trigger["numerator"]/(trigger["support"]+1e-6), trigger["maxInputScore"])
        self.assertEqual(campus.file(12), "F1C12.mp4")
        for n in (True, 0, 6, 18, "12"):
            with self.assertRaises(ValueError):
                campus.file(n)
        with self.assertRaises(ValueError):
            campus.verify_tail(b"no", campus.design()["inputs"]["campus"]["archive1"])


class PortableEvidence(unittest.TestCase):
    def setUp(self):
        self.document = parity.report.read(parity.OUT)

    def test_two_checks(self):
        self.assertEqual(parity.verify(self.document), (120919, 180))
        self.assertEqual(sum(item["frames"] for row in self.document["rankings"].values()
                             for item in row.values()), 1800)
        for trial in self.document["browsers"].values():
            for item in trial["models"].values():
                for cam in item.values():
                    for value in cam["comparison"].values():
                        self.assertLess(value["maxPixel"], .001)
                        self.assertLess(value["maxScore"], .007)

    def test_changed_pixels_or_labels(self):
        for mod in range(6):
            x = deepcopy(self.document)
            trial = x["browsers"]["gpu"]
            result = trial["models"]["scale"]["G424"]
            if mod == 0:
                trial["pixels"]["G424"]["tensors"][0] = "1"*64
            if mod == 1:
                result["comparison"]["F3"]["grid"][4][0] += 1
            if mod == 2:
                result["comparison"]["F3"]["grid"][4][2] = 1
            if mod == 3:
                x["rankings"]["scale"]["G424"]["maxPixel"]["F2"] = 1
            if mod == 4:
                result["engine"] = "wasm"
            if mod == 5:
                result["repeatIdentical"] = False
            with self.subTest(mod=mod), self.assertRaises(ValueError):
                parity.verify(x)
