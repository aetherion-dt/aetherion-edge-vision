"""Offline checks for the indoor camera and physical measurements release."""
from fractions import Fraction
from hashlib import sha256
from importlib.util import find_spec
import json
from pathlib import Path
from shutil import which
from unittest import TestCase, skipUnless

from quickstart import PUBLIC, public_path
from research import indoor_media as films, indoor_score as score


ROOT = score.ROOT


def read(name):
    return json.loads((ROOT / name).read_bytes())


def digest(name):
    return sha256((ROOT / name).read_bytes()).hexdigest()


class IndoorRelease(TestCase):
    @classmethod
    def setUpClass(cls):
        cls.plan, cls.cfg, cls.meta, cls.grid = score.collect.pinned()
        cls.study = read("outputs/indoor-study.json")
        cls.decoded = read("outputs/indoor-traces.json")
        cls.media = read(films.META)
        cls.receipt = read("research/indoor-runs.json")
        cls.agg, = cls.study["passes"]
        cls.rows = cls.agg["sessions"]

    def test_receipts(self):
        receipt = self.receipt
        self.assertEqual(digest("research/indoor-runs.json"), "05379088f459df4e3492b35f2ba920a7cc61a0b6e68df8e32b2f3e59a28d66dc")
        self.assertEqual(receipt["protocolRevision"], self.study["revision"])
        self.assertEqual(receipt["protocolRevision"], score.REVISION)
        self.assertEqual(receipt["plan"], score.collect.PIN)
        self.assertEqual(self.study["plan"], self.media["plan"])
        self.assertEqual(self.media["plan"], score.collect.PIN)
        for filename, expected in receipt["files"].items():
            self.assertEqual(digest(filename), expected)
        self.assertTrue(self.study["identical"])
        self.assertEqual([w["extraction"] for w in receipt["complete"]], [1, 2])
        checks = receipt["complete"]
        self.assertEqual(self.study["records"], [w["traceSHA256"] for w in checks])
        self.assertEqual(self.study["records"], [digest(score.TRACES[0])] * 2)
        self.assertEqual([w["pooled"] for w in checks], [self.decoded["digests"]] * 2)
        self.assertEqual([w["gridSHA256"] for w in checks], [digest(score.clock.GRID)] * 2)
        self.assertEqual([w["excerptsSHA256"] for w in checks], [digest(films.META)] * 2)
        self.assertEqual(sum(w["forwards"] for w in checks), 55008)
        self.assertEqual(self.agg["forwards"], 27504)
        self.assertEqual(self.agg["held"], 0)
        self.assertEqual(self.decoded["cpu"], receipt["reference"])
        self.assertEqual(self.decoded["collector"], digest("research/indoor_collect.py"))
        self.assertEqual(self.study["coverage"], self.plan["coverage"])
        self.assertNotIn("stage", self.study)
        view = (ROOT / "indoor-view.js").read_text()
        for f in ("outputs/indoor-study.json", films.META):
            self.assertIn(digest(f), view)
        self.assertNotIn("layout-check", view)

    def test_all_inputs(self):
        score.validate(self.decoded, self.cfg, self.meta, self.grid)
        missing, signals, offsets = [], 0, []
        for camera, row, src in zip(self.decoded["records"], self.rows, self.grid["series"]):
            self.assertEqual(set(camera), {"id", "camera", "sensor"})
            self.assertEqual(row["id"], camera["id"])
            self.assertEqual(row["start"], src["start"])
            self.assertEqual(row["scheduled"], len(src["slots"]))
            self.assertEqual(row["offsets"], [sum(slot[2][2] == x for slot in src["slots"])
                                               for x in (-1, 0, 1)])
            for j, (slot, values) in enumerate(zip(src["slots"], camera["sensor"])):
                signals += slot[0]
                offsets.append(slot[2][2])
                if values is None:
                    missing.append((camera["id"], j))
        self.assertEqual(missing, [("R22", j) for j in range(51, 70)])
        self.assertEqual([offsets.count(x) for x in (-1, 0, 1)], [2282, 2295, 7])
        self.assertEqual(signals, 1434096)
        self.assertLessEqual(signals, self.plan["coverage"]["sensorRows"])

    def test_split_and_independent_rank_count(self):
        self.assertEqual(len(self.rows), 33)
        self.assertEqual(sum(r["material"] for r in self.rows), 24)
        known = {r["id"]: r["day"] for r in self.rows}
        test = []
        for split in self.agg["folds"]:
            day = split["day"]
            self.assertEqual({k for k, d in known.items() if d == day}, set(split["test"]))
            self.assertEqual({k for k, d in known.items() if d != day}, set(split["train"]))
            test.extend(split["test"])
        self.assertEqual(sorted(test), sorted(known))
        for what, exact in (("sameDay", [1, 15]), ("noBlank", [1, 12])):
            result = self.agg[what]
            changes = []
            self.assertEqual([g["day"] for g in result["dates"]], [4, 10])
            for g in result["dates"]:
                sub = [v for v in self.rows if v["day"] == g["day"] and
                       (what == "sameDay" or v["condition"] != "blank")]
                auc = {}
                for key in ("C", "S", "C+S", "duration"):
                    diffs = [a["scores"][key] - b["scores"][key] for a in sub for b in sub
                             if a["material"] and not b["material"]]
                    table = g["rows"][key]
                    self.assertEqual(len(diffs), table["pairs"])
                    self.assertEqual(diffs.count(0), table["ties"])
                    wins = sum(v > 0 for v in diffs)
                    self.assertEqual(wins, table["wins"])
                    self.assertEqual(sum(v < 0 for v in diffs), table["losses"])
                    auc[key] = Fraction(wins * 2 + diffs.count(0), 2 * len(diffs))
                changes.append(auc["C+S"] - auc["C"])
            self.assertEqual(sum(changes) / 2, Fraction(*exact))
            self.assertEqual(result["exact"], exact)
        results = self.agg["sameDay"]["dates"][1]["rows"]
        self.assertEqual([results[k]["wins"] for k in ("C", "S", "C+S", "duration")],
                         [26, 30, 30, 28])

    def test_contiguous_is_strict(self):
        ids = ["baseline", "dual", "viewer640", "viewer", "lookout"]
        columns = [(0, 2), (3, 4), (8, 9), (6, 7), (5,)]
        for record, session in zip(self.decoded["records"], self.rows):
            for col, key in zip(columns, ids):
                for cut in (1000, 2500, 5000):
                    hits = [max(f[j] for j in col) >= cut for f in record["camera"]]
                    self.assertEqual(session["marks"][str(cut)][key],
                                     [int(any(hits)), int(any(a and b for a, b in zip(hits, hits[1:])))])
        positives = self.agg["presence"]["2500"]["viewer"]
        self.assertEqual([v["marked"] for v in positives["material"]], [22, 21])
        self.assertEqual([v["marked"] for v in positives["control"]], [1, 0])

    @skipUnless(find_spec("numpy"), "Exact refit uses NumPy")
    def test_rebuild(self):
        computed = score.compare(score.TRACES[0], score.TRACES[0])
        self.assertEqual(score.clock.encode(computed), score.OUTPUT.read_bytes())

    def test_narrow_media_paths_and_frame_clocks(self):
        paths = set()
        self.assertEqual(self.media["crop"], films.CROP)
        self.assertEqual(len(self.media["clips"]), len(films.CUTS))
        grid = {row["id"]: row for row in self.grid["series"]}
        for clip, (rid, center, task, detail) in zip(self.media["clips"], films.CUTS):
            self.assertEqual((clip["id"], clip["target"], clip["detail"]), (rid, task, detail))
            x, y = detail
            self.assertTrue(320 <= x <= 960 and 180 <= y <= 540)
            self.assertEqual((clip["fps"], clip["frames"], clip["focus"]), (25, 301, 1))
            self.assertLessEqual(clip["maxDriftTicks"], 360)
            start, end = clip["rangePTS"]
            ticks = self.media["sourceHz"] // clip["fps"]
            self.assertLessEqual(abs(end - start - 300 * ticks), clip["maxDriftTicks"])
            self.assertEqual([a["slot"] for a in clip["samples"]], [center - 1, center, center + 1])
            for a in clip["samples"]:
                stream, pts, offset = grid[rid]["slots"][a["slot"]][2]
                self.assertEqual(stream, clip["source"])
                self.assertEqual(pts, a["pts"])
                self.assertLessEqual(abs(pts - start - a["frame"] * ticks), clip["maxDriftTicks"])
                self.assertEqual(a["second"], grid[rid]["start"] + 5 * a["slot"] + 2 + offset)
            for k, field in (("path", "sha256"), ("poster", "posterSHA256")):
                f = clip[k]
                paths.add(f)
                self.assertEqual(public_path("/" + f), ROOT / f)
                self.assertEqual(digest(f), clip[field])
                data = (ROOT / f).read_bytes()
                self.assertNotIn(b"GPSLatitude", data)
                if k == "path":
                    self.assertEqual(len(data), clip["bytes"])
                    self.assertNotIn(b"soun", data[:data.index(b"mdat")])
                else:
                    self.assertNotIn(b"Exif\0\0", data)
                    self.assertTrue(data.startswith(b"\xff\xd8"))
        self.assertEqual(len(paths), 12)
        self.assertEqual(paths, {p for p in PUBLIC if p.startswith("media/indoor/")})
        for name in ("r01.mp4", "r28.png", "R15.mp4", "r15.csv", "r22.json"):
            self.assertIsNone(public_path("/media/indoor/" + name))
        for name in ("tools", "research/indoor-grid.json", "work/indoor/a.json",
                     "outputs/indoor-repeat.json", "MmodalFire.rar"):
            self.assertIsNone(public_path("/" + name))

    @skipUnless(which("ffprobe"), "Frame validation requires ffprobe")
    def test_video_profile(self):
        for clip in self.media["clips"]:
            films.probe(ROOT / clip["path"], clip["frames"])

    def test_attribution(self):
        for suffix in ("", ".ko", ".ja"):
            for page in (f"media/SOURCES{suffix}.md", f"docs/indoor{suffix}.md"):
                contents = (ROOT / page).read_text()
                for item in (*self.meta["creators"], self.meta["doi"], self.meta["license"]):
                    self.assertIn(item, contents)
            for name in ("replay", "gap", "pairs", "phone"):
                file = f"images/indoor/{name}{suffix}.jpg"
                self.assertTrue((ROOT / "docs" / file).is_file())
                self.assertIn(file, (ROOT / f"docs/indoor{suffix}.md").read_text())
