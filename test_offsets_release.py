"""Offline integrity, controls and disclosure checks for the MEVA release."""
import json
from unittest import TestCase

from research import offsets_eval as study, offsets_inputs as source, offsets_media as edit


class ClockRelease(TestCase):
    def document(self, path, pin):
        raw = path.read_bytes()
        self.assertEqual(source.digest(raw), pin)
        return json.loads(raw, object_pairs_hook=source.unique)

    def test_public_counts(self):
        d = self.document(study.RESULT, "b8f437ea7ade93700880e5ed0d2cca88c68f1211131b7adef73dd99999612464")
        study.verify(d, source.plan())
        main = d["results"]["comparison"]["primary"]
        self.assertEqual(main["decisions"], dict(wins=43, losses=2, ties=35))
        self.assertEqual(main["total"]["empty"], 34)
        self.assertEqual(main["total"]["noInput"], 9)
        self.assertEqual(main["leaveDayOut"], [154, 293])
        self.assertEqual(d["reduced"]["actions"], 11181)
        self.assertEqual(d["code"], study.code())
        edits = [
            (main["total"], "filename", 374), (main["total"], "empty", 81),
            (main["days"], next(iter(main["days"])), {}),
            (d["results"]["zero"]["primary"]["total"], "elapsed", 1627),
            (d["results"]["comparison"]["conditions"]["30/0"]["total"], "a", 1920),
            (d, "plan", "0"*64),
        ]
        for target, key, value in edits:
            with self.subTest(key=key):
                original = target[key]
                try:
                    target[key] = value
                    with self.assertRaises((KeyError, ValueError)):
                        study.verify(d, source.plan())
                finally:
                    target[key] = original
        study.verify(d, source.plan())

    def test_two_crops(self):
        d = self.document(edit.DEST, "20ca1c090af14ca922027bb52312c10a7ad0edc048da6cc1b40c6f21e5f4acc4")
        self.assertEqual(d["license"], "CC BY 4.0")
        self.assertEqual(d["plan"], source.PIN)
        self.assertEqual(set(d["views"]), {"a", "b"})
        public = json.loads((source.ROOT/"public-files.json").read_bytes())
        for relative in ("outputs/offsets.json", "outputs/offsets-media.json"):
            self.assertIn(relative, public)
        from quickstart import public_path
        self.assertIsNone(public_path("/media/offsets/private.mp4"))
        for key, v in d["views"].items():
            self.assertEqual(public_path("/"+v["path"]), source.ROOT/v["path"])
            self.assertEqual(v["path"], f"media/offsets/{key}.mp4")
            self.assertIn(v["path"], public)
            b = (source.ROOT/v["path"]).read_bytes()
            self.assertEqual(source.digest(b), v["sha256"])
            self.assertEqual(len(b), v["bytes"])
            self.assertIn(b"ftyp", b[:12])
            for token in (b"GPSLatitude", b"\xa9xyz", b"com.apple.quicktime.location",
                          b"soun", b"location.ISO6709"):
                self.assertNotIn(token, b[:b.index(b"mdat")])
            self.assertEqual(len(v["change"]), v["frames"]//3)
            self.assertIsNone(v["change"][0])
            self.assertTrue(all(type(a) is int and 0 <= a <= 10000 for a in v["change"][1:]))
            self.assertEqual(v["url"], edit.BASE+edit.VIEWS[key]["name"])
        for i in range(160):
            for shift in range(-80, 81):
                self.assertIn(i+80+shift, range(320))

    def test_development_partition(self):
        pin = "35b134fd3d92298324353d4e892aeadc57e352676e9e3794bf27955448f6b10c"
        plan = self.document(source.ROOT/"research/tiles-plan.json", pin)
        self.assertEqual(source.plan()["source"]["revision"], plan["data"]["revision"])
        streams = plan["data"]["streams"]
        self.assertEqual(sum(x["rectangles1Hz"] for x in streams.values()), 3629)
        self.assertEqual(sum(x["rawPersonRows1Hz"] for x in streams.values()), 3866)
        for key, cam in zip(("a", "b"), ("G340", "G424")):
            self.assertEqual(streams[cam]["video"]["sha256"], edit.VIEWS[key]["sourceHash"])
        for suffix in ("", ".ko", ".ja"):
            doc = (source.ROOT/f"docs/tiles{suffix}.md").read_text()
            self.assertIn(pin, doc)
            self.assertIn(plan["core"]["revision"], doc)
            self.assertIn("CC BY 4.0", doc)
            self.assertIn("AGPL-3.0", doc)
            text = (source.ROOT/f"docs/offsets{suffix}.md").read_text()
            self.assertIn(source.PIN, text)
            self.assertIn("**373** | **156** | **77** | **34/80**", text)
            self.assertIn("offsets_media.py --rebuild", text)
            credits = (source.ROOT/f"media/SOURCES{suffix}.md").read_text()
            for v in edit.VIEWS.values():
                self.assertIn(edit.BASE+v["name"], credits)
            self.assertFalse(any(x.endswith((".avi", ".onnx")) for x in
                                 json.loads((source.ROOT/"public-files.json").read_bytes())))
