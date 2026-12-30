"""Check the paired video, calibrated grids, arm states and reference partitions.

Set RGBD_DATA to the directory containing sample/ and cable/ to repeat the
extractions from both public releases. Source media is never fetched by a test.
"""

import json
import os
import tempfile
import unittest
import zlib
from pathlib import Path

import cv2
import numpy as np

MEDIA = Path(__file__).resolve().parent / "media" / "industry"
CUTS = {"lift": (2, 432, 792), "carry": (3, 264, 474), "drop": (2, 802, 1078), "bin": (3, 504, 880)}


def read(key):
    return json.loads((MEDIA / (key + ".json")).read_text(encoding="utf-8"))


def grids(path, scene):
    packed = path.read_bytes()
    frames = []
    start = 0
    for size in scene["blocks"]:
        src = zlib.decompress(packed[start : start + size])
        delta = np.frombuffer(src, dtype="<u2").reshape(-1, scene["stride"])
        frames.append(np.cumsum(delta, axis=1, dtype="<u2"))
        start += size
    if start != len(packed):
        raise ValueError("Extra depth bytes")
    return np.concatenate(frames, axis=0)


class RobotRecording(unittest.TestCase):
    def test_grid_and_camera_pairing(self):
        count = 0
        link = read("linkage")
        self.assertLess(link["maxFkResidualMm"], 0.01)
        for name, (ep, first, last) in CUTS.items():
            s = read(name)
            self.assertEqual((s["episode"], s["sourceHz"], s["fps"]), (ep, 30, 15))
            self.assertEqual([r["row"] for r in s["frames"]], list(range(first, last + 1, 2)))
            self.assertEqual(len(s["frames"]), len(link[name]["poses"]))
            self.assertEqual(link[name]["start"], first)
            depth = grids(MEDIA / (name + ".bin"), s)
            self.assertEqual(depth.shape, (len(s["frames"]), 48672))
            start = 0
            for c in s["cameras"]:
                nx, ny = c["grid"][4:6]
                end = start + nx * ny
                np.testing.assert_array_equal(
                    np.count_nonzero(depth[:, start:end], axis=1),
                    [r[c["camera"] + "Points"] for r in s["frames"]],
                )
                start = end
            self.assertEqual(start, s["stride"])
            cap = cv2.VideoCapture(str(MEDIA / (name + ".mp4")))
            try:
                self.assertEqual(cap.get(cv2.CAP_PROP_FPS), 15)
                for idx, r in enumerate(s["frames"]):
                    ok, frame = cap.read()
                    self.assertTrue(ok)
                    self.assertEqual(frame.shape, (1350, 960, 3))
                    self.assertEqual(len(r["age"]), 4)
                    self.assertTrue(np.isfinite(r["age"]).all())
                    self.assertEqual(len(r["wrench"]), 6)
                    self.assertEqual(len(r["leftRGB"]), 56)
                    self.assertEqual(len(r["rightRGB"]), 56)
                    for j, a in enumerate(link[name]["poses"][idx]):
                        m = np.array(a[24:]).reshape(3, 3)
                        np.testing.assert_allclose(m.T @ m, np.eye(3), atol=3e-6)
                        self.assertTrue(np.isfinite(m).all())
                        self.assertAlmostEqual(np.dot(m[0], np.cross(m[1], m[2])), 1, places=5)
                        # Body lengths are a rendering convention. The tip is
                        # checked against the source FK in the optional rebuild.
                        self.assertLess(np.linalg.norm(np.array(r["xyz"][j])), 1400)
                    count += 1
                self.assertFalse(cap.grab())
            finally:
                cap.release()
        self.assertEqual(count, 615)

    def test_review_decisions_use_separate_attempts(self):
        model = read("wrist")
        short, support = [0, 0, 0], [0, 0, 0]
        for case in model["timing"]:
            review = case["review"]
            self.assertEqual(len(review["pick"]), len(case["closes"]))
            for event in review["pick"] + ([review["handoff"]] if review["handoff"] else []):
                self.assertLessEqual(len(event["scores"]), 5)
                self.assertEqual(len(event["scores"]), len(event["frames"]))
                self.assertEqual(event["frames"], sorted(set(event["frames"])))
                self.assertTrue(all(0 <= x <= 1 for x in event["scores"]))
                if "rise" in event and event["rise"] < 90:
                    self.assertEqual(event["frames"], [])
            for field, truth, stats in [("pick", "picked", short), ("handoff", "passed", support)]:
                if case[truth] is None:
                    self.assertIsNone(review[field])
                    continue
                windows = review[field] if field == "pick" else [review[field]]
                count = sum(sum(v >= 0.70 for v in event["scores"]) >= 3 for event in windows)
                expected = int(case[truth])
                stats[0] += count
                stats[1] += max(0, count - expected)
                stats[2] += max(0, expected - count)
        self.assertEqual(short, [24, 3, 3])
        self.assertEqual(support, [20, 0, 3])

    def test_reference_independence_and_confusion_counts(self):
        phase, model = read("phase"), read("wrist")
        self.assertEqual(model["held"], phase["excludedSample"])
        self.assertEqual(model["training"], phase["sampleTrain"])
        self.assertEqual(len(model["timing"]), 25)
        self.assertEqual(sum(t["picked"] for t in model["timing"]), 24)
        self.assertEqual(sum(t["passed"] is True for t in model["timing"]), 23)
        self.assertEqual(len(model["examples"]), 1200)
        for ids, key in [(model["held"], "evaluation"), (model["training"], "cv")]:
            matrix = np.zeros((2, 2), dtype=int)
            for ep, wrist, row, label, pred in model["examples"]:
                if ep in ids:
                    matrix[label, pred] += 1
            self.assertEqual(model[key]["confusion"], matrix.tolist())
            self.assertEqual(model[key]["correct"], int(matrix.trace()))
        ref = model["torque"]["success"]
        self.assertEqual({x["id"] for x in ref}, set(model["training"]) - {3})
        self.assertEqual(len(ref), 20)
        for x in ref + model["torque"]["held"]:
            self.assertEqual(np.shape(x["readings"]), (15, 6))
            self.assertTrue(np.isfinite(x["readings"]).all())


@unittest.skipUnless(os.getenv("RGBD_DATA"), "Optional original recordings")
class Reproduce(unittest.TestCase):
    @classmethod
    def setUpClass(cls):
        base = Path(os.environ["RGBD_DATA"])
        cls.full, cls.small = base / "cable", base / "sample"

    def test_rebuild_telemetry(self):
        from research.industry_linkage import build
        from research.industry_rgbd import write_clip

        self.assertEqual(json.loads(json.dumps(build(self.full))), read("linkage"))
        with tempfile.TemporaryDirectory() as tmp:
            dest = Path(tmp)
            for key in CUTS:
                write_clip(self.full, dest, key, encode=False)
                original = read(key)
                rebuilt = json.loads((dest / (key + ".json")).read_text())
                np.testing.assert_array_equal(
                    grids(dest / (key + ".bin"), rebuilt), grids(MEDIA / (key + ".bin"), original)
                )
                for data in (original, rebuilt):
                    data.pop("blocks")  # zlib versions may choose different lengths.
                self.assertEqual(original, rebuilt)

    def test_retrain_wrist(self):
        from research.industry_wrist import build

        self.assertEqual(json.loads(json.dumps(build(self.small, self.full))), read("wrist"))

    def test_source_frames(self):
        from research.industry_rgbd import CAMERAS, GRIDS, stream

        for key, (ep, first, last) in CUTS.items():
            for cam, grid in zip(CAMERAS, GRIDS):
                x, y, w, h, _, _, u, v, a, b = grid
                original = cv2.VideoCapture(str(stream(self.full, ep, cam)))
                movie = cv2.VideoCapture(str(MEDIA / (key + ".mp4")))
                try:
                    original.set(cv2.CAP_PROP_POS_FRAMES, first)
                    errors = []
                    for idx in range(first, last + 1):
                        self.assertTrue(original.grab())
                        if (idx - first) % 2:
                            continue
                        src = original.retrieve()[1][y : y + h, x : x + w]
                        frame = movie.read()[1][v : v + b, u : u + a]
                        small = cv2.resize(src, (a, b), interpolation=cv2.INTER_AREA)
                        errors.append(float(cv2.absdiff(small, frame).mean()))
                    self.assertLess(max(errors), 10, (key, cam, max(errors)))
                finally:
                    original.release()
                    movie.release()


if __name__ == "__main__":
    unittest.main()
