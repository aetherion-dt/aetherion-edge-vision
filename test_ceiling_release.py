"""Release checks need no warehouse frames, browser downloads or neural weights."""
from copy import deepcopy
import json
import unittest

import offline
from quickstart import public_path
from research import ceiling_report as study, verify_ceiling as examples
from research.ceiling_input import ROOT, digest, PIN, unique


def read(name):
    return json.loads((ROOT/name).read_bytes(), object_pairs_hook=unique)


class WarehouseRelease(unittest.TestCase):
    @classmethod
    def setUpClass(cls):
        cls.doc = read("outputs/ceiling.json")
        cls.native = cls.doc["results"]["native"]

    def test_exact_release(self):
        study.verify(self.doc)
        self.assertEqual(PIN, self.doc["plan"])
        self.assertEqual(2, self.doc["runs"])
        self.assertEqual(digest(ROOT/"outputs/ceiling.json"),
                         "acb62f76f38334e07c861167f046d9c242fdcb337b5461f44ee5856461ff9eee")
        self.assertIn(digest(ROOT/"outputs/ceiling.json"), (ROOT/"ceiling-study.js").read_text())
        for group in self.doc["results"].values():
            keys = set()
            def visit(q):
                if type(q) is list:
                    for v in q:
                        visit(v)
                elif type(q) is dict:
                    for key, v in q.items():
                        keys.add(key)
                        visit(v)
                else:
                    self.assertTrue(type(q) is int and q >= 0)
            visit(group)
            self.assertFalse(keys.intersection({"id", "person", "path", "name", "file", "track",
                                                "joints", "score", "bbox", "location", "coordinates"}))

    def test_registered_primary_and_crop_control(self):
        evidence = self.native["arms"]["newppe"]
        self.assertEqual((self.native["frames"], self.native["slots"], self.native["alignment"]["usable"]),
                         (72, 136, 122))
        self.assertEqual({"helmet": 66, "noHelmet": 59}, self.native["labels"])
        for rule in ("band", "axis"):
            arm = evidence["focus"][rule]
            self.assertEqual([arm["noHelmet"][stage] for stage in study.STAGES], [23, 16, 11, 11, 10, 10])
            self.assertEqual(arm["states"], {"helmet": 69, "noHelmet": 17, "conflict": 1, "absent": 49})
            self.assertEqual(arm["helmet"]["hit"], 43)
            self.assertEqual(arm["helmet"]["extra"], 26)
        self.assertEqual(evidence["full"]["band"]["noHelmet"]["hit"], 2)
        self.assertEqual(evidence["full"]["band"]["helmet"]["hit"], 51)
        paired = self.native["paired"]["newppe"]
        self.assertEqual(paired["orientation"]["noHelmet"],
                         dict(both=10, gain=0, loss=0, neither=49, extraA=7, extraB=7))
        self.assertEqual(paired["crop"]["noHelmet"],
                         dict(both=2, gain=8, loss=0, neither=49, extraA=1, extraB=7))
        self.assertEqual(paired["crop"]["helmet"]["loss"], 8)
        self.assertEqual(self.native["paired"]["rf"]["orientation"]["noHelmet"]["gain"], 2)
        self.assertEqual(self.native["paired"]["rf"]["direction"]["noHelmet"]["both"], 41)
        self.assertEqual([x["rf"]["orientation"]["noHelmet"]["gain"] for x in self.native["blocks"]],
                         [0, 1, 0, 0, 1, 0])

    def test_reject_wrong_totals(self):
        for path in ["blocks.1.newppe.orientation.helmet.gain", "arms.newppe.focus.axis.noHelmet.raw",
                     "paired.newppe.orientation.noHelmet.loss", "alignment.usable"]:
            modified = deepcopy(self.native)
            cur = modified
            for k in path.split(".")[:-1]:
                cur = cur[int(k) if k.isnumeric() else k]
            cur[path.split(".")[-1]] += 1
            with self.assertRaises(ValueError):
                study.check_summary(modified)


class BrowserExamples(unittest.TestCase):
    def test_scene_controls(self):
        rows = list(examples.table())
        self.assertEqual(len(rows), 672)
        for key in ("bridge", "road", "crew"):
            sample = [q for q in rows if q[0] == key]
            self.assertTrue(sample)
        one = {q[4]: q[6][0] for q in rows if q[:4] == ["bridge", 4, "ppe", "focus"]}
        self.assertEqual(one, {"band": "helmet", "box": "helmet", "axis": "absent", "upright": "absent"})
        self.assertEqual(read("outputs/ceiling-scenes.json")["mode"], "precomputed")

    def test_reference_and_credits(self):
        q = read("outputs/ceiling-reference.json")
        self.assertEqual((q["seconds"], q["frame"], q["width"], q["height"]), (4, 80, 1920, 1080))
        self.assertEqual(q["license"], "CC BY 3.0")
        src = read("media/focus-sources.json")
        bridge, = [r for r in src["sources"] if r["key"] == "bridge"]
        self.assertEqual(q["excerptHash"], bridge["sha256"])
        for key in ("title", "source", "credit", "terms", "license"):
            self.assertEqual(q[key], bridge[key])
        f = public_path("/"+q["path"])
        self.assertEqual(digest(f), q["sha256"])
        self.assertEqual(f.stat().st_size, q["bytes"])
        self.assertIn(digest(ROOT/"outputs/ceiling-reference.json"), (ROOT/"ceiling-local.js").read_text())
        for lang in ("", ".ko", ".ja"):
            self.assertIn("ceiling-bridge-04.png", (ROOT/f"media/SOURCES{lang}.md").read_text())

    def test_runtime(self):
        cache = offline.assets("ceiling")
        self.assertEqual(len(cache), 10)
        self.assertEqual(len([k for k in cache if k.startswith("/plume-runtime/")]), 6)
        for name, (key, size, h) in read("outputs/ceiling-assets.json")["models"].items():
            self.assertEqual(cache["/weights/"+key], (name+".onnx", offline.HF+key, h))
            self.assertGreater(size, 1_000_000)
        for key in ("media/ceiling-bridge-saved.png", "media/focus/bridge-04.png", "work/ceiling/first/meta.json",
                    "work/ceiling/inputs/helmet_dataset_v1.zip", "work/ceiling/decode/gpu-first.json",
                    "work/offline/multi.onnx"):
            self.assertIsNone(public_path("/"+key))
        for name in ("ceiling.html", "ceiling-worker.js", "ceiling-study.js", "outputs/ceiling-scenes.json",
                     "outputs/ceiling-assets.json", "outputs/ceiling.json", "outputs/ceiling-agreement.json"):
            self.assertEqual(public_path("/"+name), ROOT/name)
        self.assertIn('add("ceiling"', (ROOT/"campus-link.js").read_text())
        self.assertIn("/ceiling.html</loc>", (ROOT/"sitemap.xml").read_text())

    def test_pixels(self):
        q = read("outputs/ceiling-agreement.json")
        self.assertEqual(q["tensors"], {"equal": 88, "all": 88})
        self.assertEqual(q["study"], digest(ROOT/"research/ceiling-decode-plan.json"))
        self.assertEqual(digest(ROOT/"outputs/ceiling-agreement.json"),
                         "3907060619ea435e1fbf9ef0ceed11cb110e96d92ed52050305b2b9c08fd4095")
        for name, h in q["source"].items():
            self.assertEqual(h, digest(ROOT/name))
        for engine, config in q["results"].items():
            for model, item in config["results"].items():
                a = item["first"]
                self.assertEqual(a, item["second"])
                self.assertEqual(item["repeated"]["identicalRGB"], 14)
                self.assertEqual(a["cpuFixed"]["matched"], 46)
                self.assertEqual(a["cpuFixed"]["changedWindows"], 0)
                self.assertEqual(a["gpuSessions"], 84 if engine == "gpu" else 0)
                self.assertEqual(a["restarts"], 0)
                for rule in ("band", "axis"):
                    self.assertEqual(a["cpuFixed"][rule]["changes"], 0)
                    for view in ("fixed", "native"):
                        self.assertEqual(item["repeated"][view][rule]["changes"], 0)
                native = a["fixedNative"]
                self.assertEqual(native["matched"], 44 if engine == "webkit" else 45)
                self.assertEqual(native["changedWindows"], 18 if engine == "webkit" else 15)
                self.assertEqual(native["leftOnly"], native["rightOnly"])
                self.assertEqual(a["trigger"]["cpu"], a["trigger"]["fixed"])
                if model == "ppe":
                    self.assertEqual(a["trigger"]["cpu"], ["helmet", "absent"])
                    self.assertEqual(a["trigger"]["native"], ["absent", "absent"])
                rgb = a["bridge4"]
                self.assertEqual(round(rgb["absolute"]/(3*rgb["pixels"]), 2),
                                 8.49 if engine == "webkit" else 1.85)

    def test_language_and_screens(self):
        for suffix, code in (("", "en"), (".ko", "ko"), (".ja", "ja")):
            for name in ("ceiling", "ceiling-pixels"):
                doc = (ROOT/f"docs/{name}{suffix}.md").read_text()
                self.assertIn("ceiling.html?lang="+code, doc)
                other = "ceiling-pixels" if name == "ceiling" else "ceiling"
                self.assertIn(other+suffix+".md", doc)
            for part in ("scene", "study", "lab", "pixels", "phone"):
                image = ROOT/f"docs/images/ceiling/{part}{suffix}.jpg"
                self.assertGreater(image.stat().st_size, 30000)
                self.assertNotIn(b"Exif\x00\x00", image.read_bytes())


if __name__ == "__main__":
    unittest.main()
