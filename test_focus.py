"""The public crop comparison needs no private photographs or weights to test."""
import copy
from hashlib import sha256
import json
from pathlib import Path
from unittest import TestCase

from quickstart import public_path
from research import focus_core as c, focus_media as media, focus_report as report
from research import focus_trial as trial


class Geometry(TestCase):
    def test_windows_shift_instead_of_padding(self):
        self.assertEqual(c.window((0, 0, 5, 31), 300, 101), (0, 0, 96, 96, 0, 96))
        self.assertEqual(c.window((195, 90, 200, 100), 200, 100), (104, 4, 200, 100, 104, 200))
        self.assertEqual(c.window((5, 0, 125, 40), 201, 190), (0, 0, 180, 180, 0, 180))
        self.assertEqual(c.window((0, 0, 1, 1), 20, 47, True), (0, 0, 20, 20, 0, 20))
        with self.assertRaises(ValueError):
            c.window((0, 0, 0, 1), 100, 100)

    def test_keep_equal_scores_in_input_order(self):
        rows = [(.35, (x, 0, x+1, 3)) for x in range(5)]
        slots, excess = c.retain([*rows, (.6, (0, 0, 1, 2)), (.349, (0, 0, 1, 2)),
                                  (float("nan"), (0, 0, 1, 1))])
        self.assertEqual((len(slots), excess), (4, 2))
        self.assertEqual(slots[1:], rows[:3])
        self.assertEqual(len(c.tiles([], 480, 201, "full")), 1)
        self.assertEqual(len(c.tiles([], 480, 201, "squares")), 2)
        self.assertEqual(c.tiles([], 480, 201, "focus"), [])
        for mode in ["wide", "focus"]:
            self.assertEqual([i for i, _ in c.tiles(slots, 480, 201, mode)], list(range(4)))

    def test_ownership_conflict_and_absence(self):
        slots = [(.91, (0, 0, 20, 40)), (.7, (10, 0, 50, 40))]
        left, overlap = (1, 2, 8, 6), (10, 0, 14, 4)
        self.assertEqual(c.locate(slots, (19, 2, 21, 4)), [1])
        self.assertEqual(c.locate(slots, (0, 15, 2, 17)), [])
        obs = [(None, 0, .55, left), (0, 0, .94, left), (None, 1, .7, left),
               (1, 1, .9, left), (None, 0, .9, overlap)]
        rows, ambiguous, other = c.associate(slots, obs)
        self.assertEqual((ambiguous, other), (1, 1))
        self.assertEqual(rows[0][0], (.94, left))
        self.assertEqual(list(map(c.state, rows)), [2, 3])
        self.assertEqual(c.labels(1, rows, [left])[0],
                         dict(targets=1, matched=0, extra=0, missed=1))

    def test_match_and_pair_same_number_but_different_boxes(self):
        a, b = (0, 0, 5, 10), (0, 0, 10, 10)
        rows = [[(.5, a), None], [(.9, a), None]]
        self.assertEqual(c.match([b], [r[0] for r in rows]), {1: 0})
        stats, found = c.labels(0, rows, [b])
        self.assertEqual((stats["extra"], found), (1, {0}))
        self.assertEqual(report.delta([{0}, set()], [{1}, {1}]),
                         dict(gained=1, lost=2, imagesMore=0, imagesFewer=1, imagesTied=1))
        self.assertIsNone(report.fraction(0, 0))
        self.assertEqual(report.timing(list(range(1, 21))), dict(medianMS=.011, p95MS=.019))

    def test_eligibility_precedes_signal_count(self):
        boxes = [(0, 0, 50, 80), (10, 10, 35, 56), (100, 0, 150, 50)]
        refs = [(True, boxes[0]), (False, boxes[2])]
        slots = [(1-i/10, b) for i, b in enumerate(boxes)]
        results = c.compare_slots(slots, [[None, None], [(1., boxes[1]), None],
                                          [(1., boxes[2]), None]], refs)
        self.assertEqual(results["small"]["absent"], 1)
        self.assertEqual(results["all"]["helmet"], 1)
        self.assertEqual(results["all"]["matched"], 2)


class FrozenOutputs(TestCase):
    def test_pins(self):
        self.assertEqual(trial.file_hash(trial.PLAN_FILE), trial.HASH)
        data = json.loads(report.DEST.read_bytes())
        self.assertEqual(data["provenance"]["source"], trial.signatures())
        self.assertEqual(data["reporter"], trial.file_hash(Path(report.__file__)))
        self.assertEqual(data["plan"], trial.HASH)
        self.assertFalse(set(data["provenance"]) - {"trace", "source", "cpu", "os",
                                                      "versions", "threads"})
        from research import focus_review
        details = json.loads(Path("outputs/focus-review.json").read_bytes())
        self.assertEqual(details["trace"], data["provenance"]["trace"])
        for kind, views in details["proximity"].items():
            for view, counts in views.items():
                rec = data["results"][kind]["models"]["newppe"][view]["noHelmet"]
                self.assertEqual(counts["matched"], rec["matched"])
                self.assertEqual(sum(counts[x] for x in focus_review.REASONS), rec["missed"])
        self.assertEqual(sum(details["visibility"][x] for x in focus_review.TAGS), 15)

    def test_pre_registered_outcome_and_pairing(self):
        obj = json.loads(report.DEST.read_text())
        groups = obj["results"]
        self.assertEqual([groups[g]["images"] for g in report.TARGETS], [200, 200, 9, 6])
        for g, group in groups.items():
            self.assertEqual(set(group["models"]), set(trial.METHODS))
            for views in group["models"].values():
                for view, rec in views.items():
                    self.assertEqual(sum(rec["states"].values()), group["slots"])
                    self.assertEqual(rec["states"]["absent"]+rec["states"]["conflict"],
                                     rec["abstained"])
                    self.assertEqual(rec["detectorCalls"],
                                     {"full": group["images"], "squares": group["images"]*2}
                                     .get(view, group["slots"]))
                    if g in ("site", "sensitivity"):
                        for band in ("all", "small"):
                            item = rec[band]
                            self.assertEqual(item["matched"]+item["missed"], item["targets"])
                            self.assertNotIn("precision", item)
                            self.assertNotIn("recall", item)
                        continue
                    for label in c.CLASSES:
                        scores = rec[label]
                        self.assertEqual(scores["matched"]+scores["extra"], rec["states"][label])
                        self.assertEqual(scores["matched"]+scores["missed"], scores["targets"])
                        for base in ["full", "wide"]:
                            if view == base or (view != "focus" and base == "wide"):
                                continue
                            pair = scores["vs"+base.title()]
                            self.assertEqual(pair["gained"]-pair["lost"],
                                             scores["matched"]-views[base][label]["matched"])
                            self.assertEqual(pair["imagesMore"]+pair["imagesFewer"]+
                                             pair["imagesTied"], group["images"])
        primary = groups["native"]["models"]["newppe"]
        self.assertEqual([primary[v]["noHelmet"]["matched"] for v in c.VIEWS], [30, 38, 47, 56])
        self.assertEqual(primary["focus"]["noHelmet"]["missed"], 123)
        self.assertEqual(groups["site"]["models"]["newppe"]["focus"]["small"]["abstained"], 14)
        for key in ["stress", "native"]:
            bins = obj["exploratory"][key]["referenceHeight"]
            self.assertEqual(sum(i["targets"] for i in bins), 179)
            for v in ["full", "focus"]:
                self.assertEqual(sum(i[v] for i in bins),
                                 groups[key]["models"]["newppe"][v]["noHelmet"]["matched"])

    def test_only_public_examples_have_geometry(self):
        from research import focus_examples
        ledger = media.manifest()
        media.verify(ledger)
        bad = copy.deepcopy(ledger)
        bad["sources"][0]["license"] = "CC BY-NC 2.0"
        with self.assertRaises(ValueError):
            media.verify(bad)
        for name in ("focus-study", "focus-review"):
            raw = public_path("/outputs/"+name+".json").read_text()
            self.assertNotRegex(raw, r'"(?:box|evidence|people|person|name|coords|file|path|points)"\s*:')
        obj = json.loads(public_path("/outputs/focus-examples.json").read_text())
        self.assertEqual(obj["sources"], media.PIN)
        self.assertEqual(obj["code"], trial.signatures())
        self.assertEqual(obj["generator"], trial.file_hash(Path(focus_examples.__file__)))
        self.assertEqual(set(obj["examples"]), {"road", "bridge", "crew"})
        for item in ledger["sources"]:
            for key in ("path", "thumbnail"):
                self.assertTrue(public_path("/"+item[key]).is_file())
            for n, frame in enumerate(obj["examples"][item["key"]]):
                self.assertEqual(frame["second"], n)
                self.assertEqual((frame["width"], frame["height"]), (item["width"], item["height"]))
                self.assertEqual(c.retain(frame["slots"])[0], frame["slots"])
                self.assertEqual(set(frame["models"]), set(trial.METHODS))
                for views in frame["models"].values():
                    self.assertEqual(set(views), set(c.VIEWS))
                    for row in views.values():
                        self.assertEqual(len(row["evidence"]), len(frame["slots"]))
                        for i, pair in enumerate(row["evidence"]):
                            for box in filter(None, pair):
                                self.assertEqual(c.locate(frame["slots"], box[1]), [i])
        self.assertEqual(len(obj["examples"]["bridge"]), 12)

    def test_offline_constants(self):
        import offline
        spec = public_path("/outputs/focus-assets.json").read_bytes()
        models = json.loads(spec)["models"]
        for key, (path, digest) in trial.PLAN["models"].items():
            self.assertEqual(models[key][:2], [path, digest])
        self.assertIn(sha256(spec).hexdigest(), Path("focus-worker.js").read_text())
        routes = offline.assets("focus")
        for url, h, size in models.values():
            self.assertGreater(size, 1_000_000)
            self.assertEqual(routes["/weights/"+url][2], h)
        for name, h in trial.PLAN["rf"]["files"].items():
            self.assertIn([name, h], [[p.split("/")[-1], v] for p, v, _ in models.values()])

    def test_inaccessible_local_paths(self):
        for url in ("/work/focus-01/private.jsonl", "/work/focus-01/meta.json",
                    "/work/focus-01/visibility.json", "/work/focus/private-review.html",
                    "/media/focus/../provenance.json", "/media/focus/file.mp4", "/weights/scale.onnx"):
            self.assertIsNone(public_path(url))
