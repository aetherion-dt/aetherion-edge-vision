"""Recheck the overhead comparison independently of any ground-truth overlay."""

import base64
import json
import os
import unittest
import zlib
from pathlib import Path

import cv2
import numpy as np

MEDIA = Path(__file__).resolve().parent / "media/industry"
DOC = json.loads((MEDIA / "tray.json").read_text())
TRIALS = DOC["trials"]
ROOT = os.environ.get("RGBD_DATA")


def depth(i, case):
    raw = (MEDIA / f"tray-{i}.bin").read_bytes()
    grids = []
    offset = 0
    for size in case["blocks"]:
        chunk = zlib.decompress(raw[offset : offset + size])
        grid = np.frombuffer(chunk, "<u2").reshape(-1, 2 * 192 * 108)
        grids.append(np.cumsum(grid, axis=1, dtype=np.uint16))
        offset += size
    assert offset == len(raw)
    return np.vstack(grids).reshape(-1, 2, 108, 192)


class ReceiverTests(unittest.TestCase):
    def test_pixel_counts_match_masks(self):
        self.assertEqual(DOC["outcomes"], ["success", "success", "failure", "success"])
        self.assertEqual(len(TRIALS), 4)
        self.assertEqual(cv2.imread(str(MEDIA / "tray.jpg")).shape, (1920, 960, 3))
        for case in TRIALS:
            x, y, w, h = case["roi"]
            u, v = case["crop"]
            self.assertTrue(u <= x and v <= y and x + w <= u + 480 and y + h <= v + 480)
            self.assertEqual(case["area"], w * h)

            def mask(encoded, w=w, h=h):
                bits = np.unpackbits(
                    np.frombuffer(base64.b64decode(encoded), dtype=np.uint8)
                )
                return bits[: w * h].reshape(h, w).astype(bool)

            fresh, blank, obstruction, *levels = map(mask, case["masks"])
            self.assertEqual(fresh.sum(), case["newDark"])
            self.assertEqual((~blank).sum(), case["paired"])
            self.assertEqual(obstruction.sum(), case["obstruction"])
            a, b = (
                np.frombuffer(base64.b64decode(s), "<u2")
                .reshape(h // 2, w // 2)
                .astype(int)
                for s in case["surface"]
            )
            invalid = (a == 0) | (b == 0)
            np.testing.assert_array_equal(blank[1::2, 1::2], invalid)
            self.assertEqual([r["mm"] for r in case["levels"]], [10, 15, 30])
            self.assertEqual(len(levels), 3)
            for z, d in zip(levels, case["levels"]):
                self.assertEqual(z.sum(), d["near"])
                self.assertFalse(np.any(z & blank))
                self.assertEqual(np.sum(z & fresh), d["both"])
                np.testing.assert_array_equal(
                    z[1::2, 1::2], ~invalid & ((a - b) >= 2 * d["mm"])
                )

    def test_dual_view_clock(self):
        count = 0
        for i, case in enumerate(TRIALS):
            a, b = case["movie"]
            rows = [r["row"] for r in case["frames"] if r["row"] >= a]
            self.assertEqual(rows, list(range(a, b + 1, 2)))
            self.assertEqual(b, case["starts"][2] + 12)
            self.assertEqual(case["starts"][1] - case["starts"][0], 18)
            self.assertFalse(any("outcome" in f for f in case["frames"]))
            cap = cv2.VideoCapture(str(MEDIA / f"tray-{i}.mp4"))
            try:
                self.assertEqual(cap.get(cv2.CAP_PROP_FPS), 15)
                self.assertEqual(cap.get(cv2.CAP_PROP_FRAME_WIDTH), 960)
                self.assertEqual(cap.get(cv2.CAP_PROP_FRAME_HEIGHT), 1080)
                self.assertEqual(cap.get(cv2.CAP_PROP_FRAME_COUNT), len(rows))
                for _ in rows:
                    self.assertTrue(cap.grab())
                self.assertFalse(cap.grab())
            finally:
                cap.release()
            z = depth(i, case)
            self.assertEqual(z.shape, (len(rows), 2, 108, 192))
            self.assertTrue(np.all((z == 0) | ((z >= 140) & (z <= 970))))
            count += len(rows)
        self.assertEqual(count, 266)

    @unittest.skipUnless(ROOT, "Set RGBD_DATA to a local copy")
    def test_original_depth_colour_and_regions(self):
        from research.industry_rgbd import depth_grid, stream
        from research.industry_tray import regions, sample, source

        root = Path(ROOT) / "cable"
        for i, case in enumerate(TRIALS):
            for k, v in regions(sample(root, i, False), sample(root, i, True)).items():
                self.assertEqual(case[k], v, k)
            for k, v in source(root, i).items():
                self.assertEqual(case[k], v, k)
            a, b = case["movie"]
            rows = [{"row": j} for j in range(a, b + 1, 2)]
            measured = depth(i, case)
            for plane, cam in enumerate(("bottom", "top")):
                expected = depth_grid(root, i, cam, rows).reshape(-1, 108, 192)
                np.testing.assert_array_equal(measured[:, plane], expected)
                video = cv2.VideoCapture(str(MEDIA / f"tray-{i}.mp4"))
                original = cv2.VideoCapture(str(stream(root, i, cam)))
                try:
                    original.set(cv2.CAP_PROP_POS_FRAMES, a)
                    for j in range(len(rows)):
                        if j:
                            self.assertTrue(original.grab())
                        ok, rgb = original.read()
                        self.assertTrue(ok)
                        ok, combined = video.read()
                        self.assertTrue(ok)
                        patch = combined[plane * 540 : (plane + 1) * 540]
                        ref = cv2.resize(rgb, (960, 540), interpolation=cv2.INTER_AREA)
                        self.assertLess(cv2.absdiff(ref, patch).mean(), 10, (i, cam, j))
                finally:
                    video.release()
                    original.release()


if __name__ == "__main__":
    unittest.main()
