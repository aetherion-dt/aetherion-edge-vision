"""Independent accounting checks for the canvas audit."""
from copy import deepcopy
from hashlib import sha256
from importlib.util import find_spec
from itertools import combinations
import unittest

from research import decoder_score as verify


class Audit(unittest.TestCase):
    @classmethod
    def setUpClass(cls):
        cls.reference = verify.reference()
        cls.release = verify.load(verify.RELEASE)
        cls.photos = verify.load(verify.FILES[0])

    def test_recompute(self):
        a, b = verify.FILES
        self.assertEqual(verify.compare(a, b if b.exists() else a), self.release)
        self.assertEqual(len(self.release["passes"]), 1 if self.release["identical"] else 2)
        script = (verify.d.ROOT/"pixel-study.js").read_text()
        self.assertIn(sha256(verify.RELEASE.read_bytes()).hexdigest(), script)

    def test_provenance(self):
        record = verify.load(verify.FOLDER / "decoder-runs.json")
        for key in ("revision", "plan", "identical"):
            self.assertEqual(record[key], self.release[key])
        self.assertEqual(record["observations"], self.release["records"])
        self.assertEqual(record["aggregate"], verify.sha(verify.RELEASE.read_bytes()))
        self.assertEqual(record["separateProcesses"], len(record["observations"]))
        self.assertEqual(record["forwardsPerRun"], self.photos["forwards"])
        self.assertEqual(record["browserRequestsPerRun"], self.photos["requests"])
        self.assertEqual(record["browser"], self.photos["browser"])
        self.assertEqual(record["collectorCPUVersions"], self.photos["cpu"])
        self.assertEqual(record["pillow"], self.photos["pillow"])
        for name, digest in record["code"].items():
            self.assertEqual(digest, verify.sha((verify.d.ROOT / name).read_bytes()))
        poster = verify.d.ROOT / "media/hall.jpg"
        self.assertEqual(record["posterSHA256"], verify.sha(poster.read_bytes()))

    def test_paired_counts(self):
        for report in self.release["passes"]:
            studies = report["groups"]
            self.assertEqual([studies[k]["photos"] for k in ("all","icc","plain")], [296,144,152])
            self.assertEqual(studies["all"]["targets"], 469)
            for name, part in studies.items():
                self.assertEqual(len(part["comparisons"]), 10)
                n = part["photos"]
                self.assertGreaterEqual(part["pngChanges"], max(x["photos"] for x in part["lossless"].values()))
                self.assertLessEqual(part["pngChanges"], sum(x["photos"] for x in part["lossless"].values()))
                for a,b in combinations(verify.MODES, 2):
                    row = part["comparisons"][a+"-"+b]
                    for key, totals in part["counts"].items():
                        v = row[key]
                        self.assertEqual(n, v["more"] + v["equal"] + v["fewer"])
                        self.assertLessEqual(v["changedTargets"], row["rgb"]["photos"])
                        self.assertLessEqual(v["equalButChanged"], min(v["equal"],v["changedTargets"]))
                        self.assertEqual(totals[b][3]-totals[a][3], v["gained"]-v["lost"])
                        if name == "all":
                            for metric in v:
                                self.assertEqual(v[metric], sum(studies[g]["comparisons"][a+"-"+b][key][metric]
                                                                for g in ("icc", "plain")))

    def test_reject_corruption_and_extra_fields(self):
        def first_pair(data):
            data["rows"][0][2][0][0] = -1
        def control(data):
            data["rows"][0][3][0][3] = 301
        def intersection(data):
            data["rows"][0][4][2][1][1] = 10000
        def first_reference(data):
            data["rows"][0][4][0][0][0][0] += 1
        for change in (first_pair,control,intersection,first_reference,lambda x:x.update(pixels=[]),
                       lambda x:x.update(requests=1),lambda x:x.update(forwards=1)):
            broken = deepcopy(self.photos)
            change(broken)
            with self.assertRaises(ValueError):
                verify.validate(broken, self.reference)

    def test_unchanged_count_can_hide_a_swap(self):
        s = verify.summarize([((2,1),(2,1),0), ((3,2),(2,2),2), ((0,0),(1,1),0)])
        self.assertEqual(s, dict(fewer=1, equal=1, more=1, changedTargets=2, equalButChanged=1,
                                 gained=2,lost=1))
        with self.assertRaises(ValueError):
            verify.sets(2,2,1,2)

    @unittest.skipUnless(all(find_spec(m) for m in ("cv2","onnxruntime","PIL","numpy")), "Optional CPU stack")
    def test_rgb_is_compared_as_signed_values(self):
        import numpy as np
        from research.decoder_collect import pixels
        a = np.array([[[0,10,1],[1,2,3],[7,100,1]]],np.uint8)
        b = np.array([[[255,8,1],[1,2,3],[5,100,0]]],np.uint8)
        self.assertEqual(pixels(a,b), [2,4,260,255])
        self.assertEqual(pixels(b,a), pixels(a,b))
        self.assertEqual(pixels(a,a), [0,0,0,0])
        with self.assertRaises(ValueError):
            pixels(a,b[:,0:1])
