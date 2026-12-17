"""Check model, clip and route isolation without loading any runtime."""
from hashlib import sha256
from html.parser import HTMLParser
import json
from pathlib import Path
from unittest import TestCase

import offline
import quickstart

ROOT = Path(__file__).resolve().parent


class Structure(HTMLParser):
    def __init__(self):
        super().__init__()
        self.ids = []
        self.scripts = []
        self.words = []
        self.files = []

    def handle_starttag(self, tag, attrs):
        a = dict(attrs)
        if "id" in a:
            self.ids.append(a["id"])
        if tag == "script":
            self.scripts.append(a.get("src"))
        for key in ("data-t", "data-label"):
            if key in a:
                self.words.append(a[key])
        if tag == "input" and a.get("type") == "file":
            self.files.append(a["id"])


class Browser(TestCase):
    def test_pins_and_assets(self):
        text = (ROOT/"offsets-core.js").read_text()
        for rel in ("browser-models.json", "outputs/offsets-media.json", "outputs/offsets.json"):
            self.assertIn(sha256((ROOT/rel).read_bytes()).hexdigest(), text)
        plan = json.loads((ROOT/"research/tiles-plan.json").read_bytes())
        paths = offline.assets("offsets")
        self.assertEqual(set(offline.PROFILES["offsets"]), {"vehicle", "scale"})
        self.assertEqual(len(paths), 8)
        self.assertEqual(sum(key.startswith("/plume-runtime/") for key in paths), 6)
        for key, m in plan["models"].items():
            url, digest = offline.MODELS[key]
            self.assertEqual(paths["/weights/"+url], (key+".onnx", m["source"], digest))
            self.assertEqual(digest, m["sha256"])
            self.assertIn(str(m["bytes"]), text)
        self.assertIsNone(quickstart.public_path("/work/offline/scale.onnx"))
        self.assertIsNone(quickstart.public_path("/work/tiles/raw/G340.avi"))

    def test_ui(self):
        structure = Structure()
        structure.feed((ROOT/"offsets.html").read_text())
        self.assertEqual(len(set(structure.ids)), len(structure.ids))
        self.assertEqual(structure.files, ["oFileA", "oFileB"])
        for name in structure.scripts+["offsets.css", "offsets-worker.js", "offsets.html"]:
            self.assertEqual(quickstart.public_path("/"+name), ROOT/name)
        self.assertNotIn("offsets-worker.js", structure.scripts)
        self.assertIn('add("offsets"', (ROOT/"campus-link.js").read_text())
        self.assertIn("/offsets.html</loc>", (ROOT/"sitemap.xml").read_text())
        messages = (ROOT/"offsets-copy.js").read_text()
        for w in structure.words:
            self.assertIn(w+":", messages)
        for suffix in ("", ".ko", ".ja"):
            for name in ("turn", "study", "direct", "phone"):
                image = ROOT/"docs"/"images"/"offsets"/(name+suffix+".jpg")
                self.assertTrue(image.is_file() and image.stat().st_size > 50000)
                self.assertNotIn(b"Exif\0\0", image.read_bytes())

    def test_local_without_storage(self):
        for name in ("offsets.js", "offsets-infer.js", "offsets-worker.js"):
            text = (ROOT/name).read_text()
            for symbol in ("localStorage", "sessionStorage", "indexedDB", "sendBeacon",
                           "getUserMedia", "XMLHttpRequest", "FormData"):
                self.assertNotIn(symbol, text)
        self.assertIn("URL.revokeObjectURL", (ROOT/"offsets.js").read_text())
        self.assertIn("terminate()", (ROOT/"offsets-infer.js").read_text())
