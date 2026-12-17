"""Offline regression tests. No weights, provider, network or FIRESENSE media."""
import copy
from hashlib import sha256
import json
from pathlib import Path
import unittest

import offline
from research import plume_score as score, plume_scenes as scenes, verify_plume as audit
from research.plume_fetch import SIZES

ROOT = Path(__file__).resolve().parent
CORE = (ROOT/"plume-core.js").read_text()
ASSETS = ROOT/"outputs/plume-assets.json"


class Release(unittest.TestCase):
    @classmethod
    def setUpClass(cls):
        cls.sample = json.loads(audit.RELEASE.read_bytes())
        cls.examples = json.loads(scenes.DEMO.read_bytes())
        cls.spec = score.plan()
        cls.asset = json.loads(ASSETS.read_bytes())
        cls.summary, cls.rows = audit.verify(audit.RELEASE.read_bytes())

    def test_checksum_and_denominators(self):
        self.assertEqual(self.summary["sha256"], audit.EXPECTED)
        self.assertIn(audit.EXPECTED, (ROOT/"plume-study.js").read_text())
        self.assertEqual({k: v for k, v in self.summary.items() if k != "sha256"}, dict(
            slots=8783, durationMS=1751869, decoded=39614, declared=40184, changed=5,
            held=34, inferences=43745, clips=49, cases=360, comparisons=3600))
        self.assertEqual(self.summary["inferences"], 5*(self.summary["slots"]-self.summary["held"]))
        for r in self.rows:
            self.assertEqual(r["TP"]+r["FN"], r["P"])
            self.assertEqual(r["TN"]+r["FP"]+r["heldN"], r["N"])
            self.assertEqual((r["P"], r["N"]), (11, 16) if r["task"] == "flame" else (13, 9))

    def test_pair_is_by_clip(self):
        for task, expected in [("flame", (11, 2, 13, 1)), ("smoke", (13, 0, 3, 6))]:
            row = self.sample["summary"][task]["primaryPair"]
            p, common, lost, neither = expected
            self.assertEqual(row["pos"], dict(both=p, loss=0, gain=0, neither=0, held=0))
            self.assertEqual(row["neg"], dict(both=common, loss=lost, gain=0, neither=neither, held=0))
        sizes = self.sample["summary"]["flame"]["results"]
        self.assertEqual([sizes[v][r]["FP"] for v in ["viewer640", "viewer"]
                          for r in ["single", "confirm"]], [3, 3, 4, 2])

    def test_phase_changes_answers(self):
        def results(task, model, metric):
            rows = [r for r in self.rows if (r["task"], r["model"], r["hz"], r["threshold"], r["rule"])
                    == (task, model, 1, 2500, "confirm")]
            self.assertEqual([r["phase"] for r in rows], list(range(5)))
            q = [r[metric] for r in rows]
            return min(q), max(q)
        self.assertEqual(results("smoke", "smoke", "TP"), (12, 13))
        self.assertEqual(results("smoke", "smoke", "FP"), (0, 1))
        self.assertEqual(results("flame", "fire", "FP"), (12, 15))
        self.assertEqual(results("flame", "viewer", "FP"), (1, 2))

    def test_gaps_and_duration(self):
        gap, = [r for r in self.sample["clips"] if r["held"]]
        self.assertEqual((gap["key"], gap["slots"], gap["decoded"], gap["held"]), ("S+02", 548, 514, 34))
        row, = [r for r in self.sample["clips"] if r["key"] == "S-09"]
        self.assertEqual((row["declared"], row["decoded"]), (748, 182))
        for seq, expected in [([-1, 2500, -1], -1), ([2500, -1, 2500], 1), ([0, 0], 0),
                              ([2500, -1, -1, 2500], -1), ([2500, 0, 0, 2500], 0)]:
            self.assertEqual(audit.reference(seq, "confirm", 2500), expected)
        pair = {"pos": [-1], "neg": [-1]}
        self.assertEqual(audit.count(pair), dict(P=1, N=1, heldN=1, heldP=1, TP=0, FN=1, TN=0, FP=0))
        self.assertEqual(audit.crossings(pair, pair)["pos"]["held"], 1)

    def test_reject_inconsistent_input(self):
        for field, value in (("name", "x"), ("key", "S-01"), ("truth", "neg"), ("held", 1),
                             ("task", "smoke"), ("slots", True), ("durationMS", 1)):
            sample = copy.deepcopy(self.sample)
            sample["clips"][0][field] = value
            with self.subTest(field=field), self.assertRaises(ValueError):
                audit.verify_input(sample, self.spec)
        for x in (-1, 10001, False, 0.3, "1"):
            sample = copy.deepcopy(self.sample)
            sample["clips"][0]["scores"]["fire"][0] = x
            with self.assertRaises(ValueError):
                audit.verify_input(sample, self.spec)
        with self.assertRaises(ValueError):
            audit.verify(audit.RELEASE.read_bytes().replace(b'{"clips":', b'{"clips":[],"clips":', 1))
        for name in ["", ".s", "a/b", "a..", "../../out", "x"*31]:
            with self.assertRaises(ValueError):
                audit.paths(name)

    def test_examples_are_separate(self):
        self.assertIn(sha256(scenes.DEMO.read_bytes()).hexdigest(), CORE)
        self.assertEqual(scenes.verify(self.examples, self.spec), 3300)
        clips = self.examples["clips"]
        self.assertEqual(sum(v["frames"]//4 for v in clips.values()), 330)
        self.assertEqual({v["license"] for v in clips.values()}, {"CC0", "CC BY 3.0"})
        self.assertEqual(len({v["source"] for v in clips.values()}), 7)
        self.assertTrue(all("truth" not in v for v in clips.values()))
        signals = clips["windsor"]["scores"]
        self.assertEqual([signals[m]["smoke"][15][0] for m in ("smoke", "viewer")], [93, 8215])
        bad = copy.deepcopy(self.examples)
        bad["clips"]["windsor"]["scores"]["viewer"]["smoke"][15][1] = -1
        with self.assertRaises(ValueError):
            scenes.verify(bad, self.spec)

    def test_asset_selection(self):
        self.assertIn(score.PIN, CORE)
        self.assertEqual(sha256(ASSETS.read_bytes()).hexdigest(), offline.PLUME_PIN)
        self.assertIn(offline.PLUME_PIN, CORE)
        self.assertEqual(self.asset["plan"], score.PIN)
        self.assertEqual(self.asset["tasks"], self.spec["tasks"])
        self.assertEqual(tuple(self.asset["scenes"]), scenes.KEYS)
        self.assertEqual(set(self.asset["models"]), set(self.spec["models"]))
        self.assertEqual(len(self.asset["runtime"]), 6)
        for key, graph in self.asset["models"].items():
            spec = self.spec["models"][key]
            for f in ("license", "name", "size", "anchors", "outputs", "graphSHA256", "sourceSHA256"):
                self.assertEqual(graph[f], spec[f])
            self.assertEqual(graph["bytes"], SIZES[key])
            self.assertEqual(bool(graph["path"]), key not in ("viewer640", "viewer"))
            if graph["path"]:
                self.assertEqual(offline.HF+graph["path"], spec["url"])
        self.assertEqual(self.asset["models"]["dual"]["outputs"], ["smoke", "flame"])
        self.assertEqual(self.asset["models"]["viewer"]["outputs"], ["flame", "smoke"])

    def test_scope(self):
        cache = offline.assets("plume")
        self.assertEqual(len(cache), 10)
        self.assertIn(self.asset["version"], offline.PLUME_CDN)
        self.assertTrue(all(entry[1].startswith((offline.PLUME_CDN, offline.HF))
                            and len(entry[2]) == 64 and "viewer" not in entry[0]
                            for entry in cache.values()))
        self.assertFalse(set(offline.assets("all")) & set(cache))
        public = json.loads((ROOT/"public-files.json").read_bytes())
        for name in ("plume.html", "plume-worker.js", "outputs/plume.json",
                     "outputs/plume-scenes.json", "outputs/plume-assets.json"):
            self.assertIn(name, public)
        self.assertFalse(any(name.endswith((".avi", ".onnx", ".pt")) or
                             name.startswith("work/") for name in public))
        self.assertNotRegex(audit.RELEASE.read_text(), r'"(?:name|path|user|file|location|video|box|url)":')


if __name__ == "__main__":
    unittest.main()
