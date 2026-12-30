"""Frame alignment, ambiguity and low-motion regression tests."""
import json
from pathlib import Path
import shutil
import subprocess
import unittest

try:
    import cv2 as cv
    from research.industry_sort import extract, hold_interval, locate
except ImportError:
    cv = None

ROOT = Path(__file__).resolve().parent / "media" / "industry"
CLIP = ROOT / "sort.mp4"


class SortClip(unittest.TestCase):
    def test_interface(self):
        data = json.loads((ROOT / "sort.json").read_text())
        self.assertEqual((data["fps"], data["start"]), (10, 9))
        self.assertEqual(len(data["frames"]), 150)
        self.assertEqual(len(data["backgroundOffsets"]), 150)
        for x, y, score in data["frames"]:
            if not score:
                self.assertEqual([x, y, score], [None, None, 0])
            else:
                self.assertTrue(0 <= x < 854 and 0 <= y < 480 and 0.5 <= score <= 1)
        self.assertEqual(data["hold"], {"start": 3.8, "confirmed": 4.8, "recovered": 9.2})
        self.assertEqual(data["checks"]["compared"], 11)
        self.assertLessEqual(data["checks"]["maxErrorPx"], 4)

    @unittest.skipUnless(shutil.which("ffprobe"), "FFprobe required")
    def test_silent_fast_start(self):
        streams = json.loads(subprocess.check_output([
            "ffprobe", "-v", "error", "-show_streams", "-of", "json", str(CLIP)
        ]))["streams"]
        self.assertEqual(len(streams), 1)
        video = streams[0]
        self.assertEqual([video[k] for k in ("codec_name", "width", "height", "pix_fmt",
                                              "r_frame_rate", "nb_frames")],
                         ["h264", 854, 480, "yuv420p", "30/1", "450"])
        data = CLIP.read_bytes()
        self.assertLess(data.index(b"moov"), data.index(b"mdat"))


@unittest.skipUnless(cv, "OpenCV and NumPy required")
class SortObservation(unittest.TestCase):
    def test_replay(self):
        actual = extract(CLIP)
        saved = json.loads((ROOT / "sort.json").read_text())
        self.assertEqual(actual["frames"], saved["frames"])
        self.assertEqual(actual["hold"], saved["hold"])
        self.assertEqual([i for i, p in enumerate(actual["frames"]) if not p[2]], [13, 101, 102])

    def test_occlusion_and_competing_patch(self):
        cap = cv.VideoCapture(str(CLIP))
        ok, frame = cap.read()
        cap.release()
        self.assertTrue(ok)
        self.assertTrue(locate(frame)[2])
        # Artificial stress cases on a copy of the decoded image only.
        hidden = frame.copy()
        hidden[175:225, 404:442] = 0
        self.assertEqual(locate(hidden), [None, None, 0])
        duplicate = frame.copy()
        duplicate[175:225, 354:402] = frame[175:225, 404:452]
        self.assertEqual(locate(duplicate), [None, None, 0])

    def test_no_bridge_across_unknown_or_single_spike(self):
        quiet = [(5, 5)] * 11
        move = [(20, 5)] * 2
        self.assertIsNone(hold_interval(quiet[:10] + move))
        self.assertIsNone(hold_interval(quiet + [None] + move))
        self.assertIsNone(hold_interval(quiet + move[:1] + quiet))
        self.assertEqual(hold_interval(quiet + move),
                         {"start": 0, "confirmed": 1, "recovered": 1.2})
