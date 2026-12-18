"""Independent checks for staged camera transfer, using public aggregates only."""
from __future__ import annotations

from base64 import b64encode
from copy import deepcopy
from importlib.util import find_spec
import json
from pathlib import Path
import shutil
import subprocess
from unittest import TestCase, skipUnless

from research import zoom_transfer as z, zoom_transfer_browsers as web

ROOT = Path(__file__).resolve().parent
OUT = ROOT/"outputs"


class TransferChoices(TestCase):
    def test_three_camera_grid(self):
        cfg = z.fixed()
        self.assertEqual(cfg["revision"], "e56aa93d41ac24de300a2876895c7ca6b42369ae")
        self.assertEqual(list(cfg["inputs"]["cameras"]), ["G340", "G424", "G423"])
        self.assertEqual(list(map(len, z.inp.BLOCKS)), [59, 60, 60, 60, 60])
        self.assertEqual([s for b in z.inp.BLOCKS for s in b], list(range(1, 300)))
        self.assertEqual((len(z.WINDOWS), len(z.SLOTS), len(z.POLICIES)), (15, 17, 11))
        self.assertEqual(z.CUTS, (50, 30, 70))
        self.assertEqual(z.POLICIES, tuple(cfg["fit"]["choices"]))

    @skipUnless(find_spec("cv2") and find_spec("numpy"), "OpenCV for padding")
    def test_extend_only_bottom_edge(self):
        import numpy as np
        frame = np.zeros((1072, 1920, 3), dtype=np.uint8)
        frame[-1, 9] = [123, 4, 78]
        result = z.inp.expand(frame)
        self.assertEqual(result.shape, (1080, 1920, 3))
        self.assertTrue(np.array_equal(result[:1072], frame))
        self.assertTrue(np.all(result[1072:] == frame[1071]))
        self.assertIs(z.inp.expand(result), result)
        with self.assertRaises(ValueError):
            z.inp.expand(result[:1071])

    def test_balanced_swap_retains_both_changes(self):
        # Matched counts stay equal. The reference indices change.
        labels = [[42, 61, 61, 95], [392, 39, 412, 83]]
        slots = [[] for _ in range(16)]
        for i, box in enumerate(labels):
            slots[1+i] = [[*(v*1000 for v in box), 350000]]
        choices = [7, 0, 0, 1, 2, 3, 1]
        rows = z.case(labels, [3, 0, 0, 2], slots, 0, 50, choices)
        self.assertEqual(rows[1][:4], [1, 0, 0, 0])
        self.assertEqual(rows[2][:4], [1, 0, 0, 1])
        self.assertEqual(rows[1][4:8], [0, 0, 1, 1])
        self.assertEqual(rows[2][4:8], [1, 1, 0, 0])
        self.assertEqual(rows[-1][:4], [2, 0, 0, 1])
        self.assertEqual(z.pick(rows), 0)
        self.assertTrue(all(sum(v) == 0 for v in z.case(labels, [3, 0, 0, 2], slots, 1, 50, choices)))

    def test_height_and_overlap_boundary(self):
        ref = [[100, 80, 120, 127], [200, 10, 210, 58], [104, 108, 126, 203], [231, 20, 255, 116]]
        self.assertEqual(z.rules.masks(ref)[:3], [1, 6, 8])
        slots = [[[100000, 80000, 110000, 127000, 500000]]] + [[] for _ in range(15)]
        values = [z.case(ref, [1, 6, 8, 0], slots, 1, q, [7]*7)[0] for q in z.CUTS]
        self.assertEqual([(a[0], a[-1]) for a in values], [(1, 0), (1, 0), (0, 1)])

    def test_independent_motion_mask(self):
        maps = b64encode(b"\1"*(180*320)).decode("ascii")
        self.assertEqual(web.totals(maps, [], 0), [72*72]*15)
        # At the upper left, a two-cell square becomes four cells after padding.
        boxes = [[30000, 30000, 42000, 42000, 500000]]
        expected = [72*72-16] + [72*72]*14
        self.assertEqual(web.totals(maps, boxes, 500000), expected)
        self.assertEqual(web.totals(maps, boxes, 500001), [72*72]*15)
        with self.assertRaises(ValueError):
            web.totals(b64encode(b"\xff"*57600), [], 0)

    def test_empty_frames_and_changes_do_not_cross_cameras_or_time_gaps(self):
        rows = []
        for c, t, pos in [(0, 1, 1), (0, 2, 2), (0, 4, 3), (1, 5, 4)]:
            counts = [[0]*9 for _ in z.SLOTS]
            counts[pos+1][-1] = 1
            decision = [[7, 0, 1, 2, 3, 4, pos], counts]
            rows.append([c, t, [0]*4, decision, decision])
        ds = z.summary(rows, 1, 0)
        self.assertEqual([ds[k] for k in ("images", "unlabeled", "agreement", "adjacent")], [4, 4, 1, 1])
        self.assertEqual(ds["moves"]["full"], 1)
        self.assertEqual(ds["values"]["full"][8:], [60, 60])
        self.assertEqual(ds["values"]["uniform"][8:], [4, 4])
        self.assertEqual(ds["values"]["hindsight"][8:], [0, 0])

    def test_repeat_comparison_preserves_input_and_output_drift(self):
        rows = [[[1, "a", 0], [2, "b", 0]], [[1, "c", 1]]]
        next_rows = [[[1, "a", 0], [2, "d", 0]], [[1, "c", 2]]]
        self.assertEqual(z.compare_runs(rows, next_rows), [[0, 2, 1, 0], [1, 1, 0, 1]])
        self.assertEqual(z.changes(rows[0], next_rows[0]), [[2, "d", 0]])
        with self.assertRaises(ValueError):
            z.compare_runs(rows, next_rows[:-1])


class RecountFromPublishedFiles(TestCase):
    @classmethod
    def setUpClass(cls):
        cls.report = json.loads((OUT/z.REPORT).read_bytes())
        cls.data = json.loads((OUT/z.DATA).read_bytes())
        cls.rows = cls.data["seconds"]
        cls.photos = json.loads((OUT/web.examples.SAMPLES).read_bytes())

    def test_primary_and_repeat(self):
        z.check_public(OUT)
        self.assertEqual(self.report["runtime"]["source"], z.digest(ROOT/"research/zoom_transfer_measure.py"))
        self.assertEqual(len(self.rows), 897)
        for doc in [self.data, self.report, self.photos]:
            self.assertNotIn("layoutTest", doc)
            self.assertIn("CC BY 4.0", doc["source"])
        for tables in self.report["tables"]:
            for table in tables:
                ds = table["overall"]
                self.assertEqual([ds[k] for k in ("images", "adjacent", "unlabeled")], [897, 894, 221])
                self.assertEqual((sum(ds["refs"][:3]), ds["refs"][0]), (3611, 1074))
                self.assertEqual(ds["moves"]["position"], 0)
                for v in ds["picks"].values():
                    self.assertEqual(sum(v), 897)
                for c, cam in enumerate(table["cameras"]):
                    omit = table["omitted"][c]
                    self.assertEqual(cam["adjacent"], 298)
                    self.assertEqual(omit["adjacent"], 596)
                    self.assertEqual([b["images"] for b in table["blocks"][c]], [59, 60, 60, 60, 60])
                    for method, values in cam["values"].items():
                        for k, v in enumerate(values):
                            self.assertEqual(ds["values"][method][k], v+omit["values"][method][k])
                            self.assertEqual(v, sum(b["values"][method][k] for b in table["blocks"][c]))
                for method, values in ds["values"].items():
                    self.assertGreaterEqual(values[8], values[9])
                    for i, base in enumerate(("residual", "position")):
                        self.assertEqual(values[4+2*i] - values[5+2*i], values[0]-ds["values"][base][0])
                    if method not in ("all", "baseline"):
                        self.assertLessEqual(values[0], ds["values"]["hindsight"][0])

    def test_all_decisions_use_same_inputs_for_three_overlap_cuts(self):
        for tables in self.report["tables"]:
            for key in ("picks", "moves", "agreement", "refs"):
                self.assertTrue(all(q["overall"][key] == tables[0]["overall"][key] for q in tables))
        for row in self.rows:
            # Only integer counts and region choices in the per-second file.
            self.assertEqual(len(row), 5)
            for choices, *cuts in row[3:]:
                self.assertEqual(len(choices), 7)
                for matrix in cuts:
                    self.assertEqual(len(matrix), 17)
                    self.assertTrue(all(len(v) == 9 and all(type(n) is int for n in v) for v in matrix))

    def test_damage_rejected(self):
        for index in range(4):
            with self.subTest(index=index):
                altered = [deepcopy(self.rows[0]), *self.rows[1:]]
                if index == 0:
                    altered[0][1] += 1
                elif index == 1:
                    altered[0][3][0][6] = 15
                elif index == 2:
                    altered[0][4][2][16][4] += 1
                else:
                    altered[0][3][3][0][8] += 1
                with self.assertRaises(ValueError):
                    z.validate_seconds(altered)

    def test_fixed_teaching_images(self):
        meta = json.loads((OUT/"tiles-frames.json").read_bytes())["frames"]
        self.assertEqual([(e["camera"], e["second"]) for e in self.photos["examples"]], list(z.ANCHORS))
        self.assertEqual(self.photos["seconds"], self.report["secondsSHA256"])
        for i, e in enumerate(self.photos["examples"]):
            self.assertEqual(e["file"], "media/tiles/"+z.ORDER[i].lower()+".png")
            self.assertEqual(e["sha256"], z.digest(ROOT/e["file"]))
            self.assertEqual(e["references"], meta[e["camera"]]["boxes"])
            row = self.rows[299*i + e["second"]-1]
            for m, item in enumerate(e["methods"]):
                self.assertEqual(len(item["expected"]), 16)
                ranking, counts = web.recompute(e, m, item["slots"], item["residual"], self.report["refit"][m]["full"])
                self.assertEqual(ranking["choice"], row[3+m][0][6])
                for j, reference in counts.items():
                    public = row[3+m][1][j+1]
                    self.assertEqual([len(reference[0]), reference[1]], [sum(public[:3]), public[8]])

    @skipUnless(shutil.which("node"), "Node for the independent browser recount")
    def test_javascript_recount_and_guards(self):
        src = """
        const a=require("node:assert/strict");
        const api=require("./camera-transfer-core.js");
        const report=require("./outputs/zoom-transfer.json");
        const data=require("./outputs/zoom-transfer-seconds.json");
        (async()=>{
          a.deepEqual((await api.verify(data,report)).first, report.tables);
          const fail=async()=>a.rejects(()=>api.verify(data,report));
          report.tables[0][0].overall.values.full[8]++;
          await fail();
          report.tables[0][0].overall.values.full[8]--;
          data.seconds[0][3][0][2]=-1;
          await fail();
        })().catch(e=>{console.error(e);process.exitCode=1});
        """
        subprocess.run(["node", "-e", src], check=True, cwd=ROOT)

    def test_alignment_manifest(self):
        audit = json.loads((OUT/"zoom-transfer-alignment.json").read_bytes())
        self.assertEqual(audit["plan"], self.report["plan"])
        self.assertEqual(audit["primaryRun"], self.report["measurement"][0])
        checks = audit["checks"]
        self.assertEqual([r["camera"] for r in checks], list(z.ORDER))
        for row, camera in zip(checks, self.report["tables"][0][0]["cameras"], strict=True):
            self.assertEqual(row["images"], 299)
            self.assertEqual(row["images"], row["currentMatches"])
            self.assertEqual(row["images"], row["previousMatches"])
            self.assertEqual(row["primarySHA256"], row["ffmpegSHA256"])
            for key in ("primarySHA256", "geometrySHA256"):
                self.assertRegex(row[key], r"^[0-9a-f]{64}$")
            self.assertEqual(row["raw"] - row["merged"], row["references"])
            self.assertEqual(sum(camera["refs"][:3]), row["references"])
            self.assertLessEqual(row["framesAt80"], row["pairsAt80"])
        keys = ("raw", "clipped", "merged", "references", "keyframes", "pairsAt80", "framesAt80")
        self.assertEqual([sum(r[key] for r in checks) for key in keys],
                         [3848, 0, 237, 3611, 339, 116, 99])

    def test_overlap_threshold_does_not_merge_distinct_boxes(self):
        from research.zoom_transfer_alignment import overlap
        self.assertTrue(overlap((0, 0, 9, 10), (1, 0, 10, 10)))
        self.assertFalse(overlap((0, 0, 9, 10), (2, 0, 11, 10)))
        self.assertFalse(overlap((0, 0, 9, 10), (9, 0, 18, 10)))

    def test_browser_records(self):
        saved = json.loads((OUT/web.FILE).read_bytes())
        self.assertEqual(web.collect(saved["inputs"]), saved)
        self.assertEqual(sum(sum(q["paths"].values()) for q in saved["summary"]), 324)
        damaged = deepcopy(saved["inputs"])
        damaged[0]["trials"][0]["selected"]["ranking"]["scores"][0] += 1
        with self.assertRaisesRegex(ValueError, "inconsistent choice"):
            web.collect(damaged)
        invalid = deepcopy(saved["inputs"])
        invalid[0]["trials"][0]["all"]["counts"][0][1] += 1
        with self.assertRaisesRegex(ValueError, "Sweep differs"):
            web.collect(invalid)

    def test_multilingual_evidence(self):
        for lang, suffix in [("en", ""), ("ko", ".ko"), ("ja", ".ja")]:
            guide = ROOT/"docs"/("transfer"+suffix+".md")
            text = guide.read_text()
            for item in [z.DATA, z.REPORT, web.FILE, web.examples.SAMPLES, "zoom-transfer-alignment.json"]:
                self.assertIn("../outputs/"+item, text)
            self.assertIn("transfer.html?lang="+lang, text)
            for item in ["camera", "phone", "run", "study", "detail", "card"]:
                image = f"images/transfer/{item}{suffix}.jpg"
                self.assertIn(image, text)
                self.assertEqual((guide.parent/image).read_bytes()[:3], b"\xff\xd8\xff")
            readme = (ROOT/("README"+suffix+".md")).read_text()
            self.assertIn("docs/transfer"+suffix+".md", readme)
            self.assertIn("docs/images/transfer/camera"+suffix+".jpg", readme)
            self.assertIn("docs/images/transfer/card"+suffix+".jpg", readme)

    def test_static_summary(self):
        from html.parser import HTMLParser

        class Summary(HTMLParser):
            def __init__(self):
                super().__init__()
                self.meta = {}
                self.alternates = []

            def handle_starttag(self, tag, attrs):
                info = dict(attrs)
                if tag == "meta" and info.get("property"):
                    self.meta[info["property"]] = info["content"]
                if tag == "link" and info.get("hreflang"):
                    self.alternates.append((info["hreflang"], info["href"]))

        markup = (ROOT/"transfer.html").read_text()
        idx = Summary()
        idx.feed(markup)
        idx.close()
        site = "https://vision.atrn.ai/"
        self.assertEqual(idx.meta["og:image"], site+"docs/images/transfer/card.jpg")
        self.assertEqual(idx.meta["og:image:width"], "1200")
        self.assertEqual(idx.meta["og:image:height"], "630")
        self.assertEqual(idx.alternates, [(v, site+"transfer.html?lang="+v) for v in ("en", "ko", "ja")])
        text = markup.split("<body>")[1].split("</noscript>")[0]
        for suffix in ("", ".ko", ".ja"):
            self.assertIn("/docs/transfer"+suffix+".md", text)
        overall = json.loads((OUT/z.REPORT).read_bytes())["tables"][0][0]["overall"]
        for v in [overall["images"], overall["refs"][0], overall["values"]["residual"][0]//15,
                  overall["values"]["full"][0]//15]:
            self.assertGreaterEqual(text.count(f"{v:,}"), 3)
