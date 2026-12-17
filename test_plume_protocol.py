"""Synthetic examples only. Nothing is downloaded. No real footage or model required."""
from fractions import Fraction
from hashlib import sha256
from io import BytesIO
from itertools import product
from pathlib import Path
import tempfile
import unittest

from research import plume_collect as accept, plume_fetch as get, plume_parameters as params
from research import plume_score as study


class SourceTests(unittest.TestCase):
    def test_locked_group_sizes_and_label_order(self):
        data = study.plan()
        self.assertEqual(data["models"]["dual"]["outputs"], ["smoke", "flame"])
        self.assertEqual(data["models"]["viewer"]["outputs"], ["flame", "smoke"])
        self.assertEqual(data["models"]["viewer"]["sourceSHA256"], params.VIEWER)
        self.assertEqual(data["models"]["viewer640"]["sourceSHA256"], params.VIEWER)
        self.assertIn(params.REVISION, data["models"]["viewer"]["url"])
        self.assertEqual(sum(r["positive"]+r["negative"] for r in data["archives"].values()), 49)
        jobs = list(get.sources())
        self.assertEqual(len({x.target for x in jobs}), 9)
        self.assertEqual(sum(not x.url for x in jobs), 2)
        for job in jobs:
            if job.url:
                get.allowed(job.url)
            self.assertTrue(job.target.is_relative_to(get.WORK))
            self.assertEqual(len(job.digest), 64)

    def test_refuse_other_hosts_and_new_artifacts(self):
        for origin in ("http://zenodo.org/a", "https://zenodo.org.invalid/b",
                       "https://example.invalid/file", "file:///test", "https://x@hf.co/x"):
            with self.assertRaises(ValueError):
                get.allowed(origin)
        for bad in (b"", b"hello", b"forbidden"):
            with self.assertRaises(ValueError):
                get.transfer(BytesIO(bad), BytesIO(), get.Artifact("archives", Path("x"), 5, "0"*64))
        with self.assertRaises(PermissionError):
            accept.deny("socket.connect", None)

    def test_local_pin_and_no_overwrite(self):
        raw = b"test"
        with tempfile.TemporaryDirectory() as t:
            path = Path(t).resolve()/"stored"
            art = get.Artifact("onnx", path, len(raw), sha256(raw).hexdigest(), "https://hf.co/")
            self.assertFalse(get.verify(art))
            with path.open("xb") as f:
                get.transfer(BytesIO(raw), f, art)
            self.assertTrue(get.verify(art))
            accept.verified(path, art.digest)
            with self.assertRaises(ValueError):
                params.verified(path)
            path.write_bytes(b"copy")
            with self.assertRaises(ValueError):
                get.fetch(art)
            self.assertEqual(path.read_bytes(), b"copy")
            with self.assertRaises(ValueError):
                accept.verified(path, art.digest)

    def test_inert_tensor_reading(self):
        self.assertEqual(params.record(params.Name("torch Size"), ([2, 4],)), (2, 4))
        with self.assertRaises(ValueError):
            params.record(params.Name("unknown class"), ())
        with self.assertRaises(ValueError):
            params.describe(b"\x80\x05N.")


class ProtocolTests(unittest.TestCase):
    def test_shift_no_lookahead_and_exact_end(self):
        for shift in (0, 1, 9000):
            row = [shift+i for i in (0, 201, 400, 599, 601, 799)]
            self.assertEqual(study.clock(row, Fraction(1, 1000), 1), [0, -1, 2, 3])
        self.assertEqual(study.clock(list(range(60)), Fraction(1001, 30000), 1),
                         [0, 5, 11, 17, 23, 29, 35, 41, 47, 53, 59])
        self.assertEqual(study.clock([0, 1], Fraction(1, 5), 1), [0, 1])
        self.assertEqual(study.clock([0, 1], Fraction(1, 4), 1), [0, -1, 1])

    def test_unsafe_clocks(self):
        for seq, q, d in (([], 5, 1), ([0, 0], 10, 1), ([2, 1], 10, 1),
                          ([1, None], 10, 1), ([0, 3], 10, 1), ([0, 1], 10, 3),
                          ([0, True], 5, 1), ([0], 1, 0)):
            with self.assertRaises(ValueError):
                study.clock(seq, Fraction(1, q), d)

    def test_all_short_windows_against_explicit_pairs(self):
        for length in range(7):
            for row in product((-1, 2499, 2500, 10000), repeat=length):
                pairs = [(a, b) for a in range(length) for b in range(a+1, min(length, a+3))
                         if min(row[a], row[b]) != -1]
                single = -1 if max(row, default=-1) == -1 else int(max(row) >= 2500)
                twice = -1 if not pairs else int(any(min(row[a], row[b]) >= 2500 for a, b in pairs))
                self.assertEqual(study.support(row, "single", 2500), single)
                self.assertEqual(study.support(row, "confirm", 2500), twice)

    def test_keeps_the_gaps_and_sparse_phases(self):
        segments = [{"truth": "pos", "scores": {"a": [5000, 900, 0, 600, 0, 5000, -1]}}]
        self.assertEqual(study.run(segments, "a", 5000, 1, 0, "confirm")["pos"], [0])
        self.assertEqual(study.run(segments, "a", 5000, 5, 0, "confirm")["pos"], [1])
        self.assertEqual(study.run(segments, "a", 5000, 5, 1, "confirm")["pos"], [-1])
        self.assertEqual(study.run(segments, "a", 5000, 5, 4, "confirm")["pos"], [-1])
        with self.assertRaises(ValueError):
            study.run(segments, "a", 5000, 5, 5, "confirm")
        for bad in (-2, 10001, 1.3, True, None):
            with self.assertRaises(ValueError):
                study.support([bad], "single", 2500)

    def test_holds_and_paired_changes(self):
        a = dict(pos=[1, -1, 0, 1], neg=[-1, 0, 1])
        b = dict(pos=[0, 1, 1, 1], neg=[-1, 0, 0])
        self.assertEqual(study.counts(a), dict(P=4, N=3, TP=2, FN=2, FP=1, TN=1, heldP=1, heldN=1))
        self.assertEqual(study.paired(a, b)["pos"], dict(gain=1, loss=1, both=1, neither=0, held=1))
        self.assertEqual(study.paired(b, a)["neg"], dict(gain=1, loss=0, both=0, neither=1, held=1))
        with self.assertRaises(ValueError):
            study.paired(a, {**b, "pos": [1]})

    def test_primary_keeps_the_tasks_separate(self):
        data = study.plan()
        rows = [dict(task=t, truth=g, scores={method: [0, 2500, 2500 if t == "flame" else -1]
                                              for method in part["methods"]})
                for t, part in data["tasks"].items() for g in ("pos", "neg")]
        out = study.summary(data, rows)
        self.assertEqual(out["flame"]["results"]["viewer"]["confirm"]["TP"], 1)
        self.assertEqual(out["smoke"]["results"]["viewer"]["confirm"]["TP"], 0)
        self.assertEqual(out["smoke"]["persistence"]["viewer"]["neg"]["loss"], 1)


class TensorTests(unittest.TestCase):
    def setUp(self):
        try:
            import numpy as np
            import cv2
        except ImportError:
            self.skipTest("This test uses NumPy and OpenCV")
        self.np = np

    def test_color_fit_and_padding(self):
        np = self.np
        rgb = np.full((3, 5, 3), [0, 127, 255], dtype=np.uint8)
        t, area = accept.fit(rgb, 6)
        self.assertEqual(t.shape, (1, 3, 6, 6))
        self.assertEqual(t.dtype, np.float32)
        self.assertEqual(area, (0, 1, 6, 5))
        np.testing.assert_allclose(t[0, :, 1, 0], [1, 127/255, 0])
        np.testing.assert_allclose(t[0, :, 5, 0], [114/255]*3)
        _, area = accept.fit(np.zeros((8, 3, 3), np.uint8), 8)
        self.assertEqual(area, (2, 0, 5, 8))

    def test_intersection_ties_and_flooring(self):
        np = self.np
        a = np.array([[5, 5, 2, 2, .25, .25], [4, 5, 2, 2, .9, .1],
                      [8, 9, 3, 0, 1, 0], [5, 7, 3, 2, .65, .88579]], np.float32).T[None]
        self.assertEqual(accept.reduce_output(a, 0, (5, 5, 10, 10)), 2500)
        self.assertEqual(accept.reduce_output(a, 1, (5, 5, 10, 10)), 8857)
        self.assertEqual(accept.reduce_output(a, 1, (9, 9, 10, 10)), 0)
        a[0, 0, 2] = np.nan
        with self.assertRaises(ValueError):
            accept.reduce_output(a, 0, (5, 5, 10, 10))


if __name__ == "__main__":
    unittest.main()
