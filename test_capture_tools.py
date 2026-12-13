import json
import tempfile
import threading
import unittest
from pathlib import Path
from unittest.mock import patch

from capture_tools import Archive, Latest, Window


class CaptureTests(unittest.TestCase):
    def setUp(self):
        temp = tempfile.TemporaryDirectory()
        self.addCleanup(temp.cleanup)
        self.archive = Archive(Path(temp.name))
        self.uid = "a"*64

    def test_window_and_expiry(self):
        w = Window(self.archive, 3600)
        with patch("capture_tools.time.time", return_value=100):
            for n in range(130):
                w.push(n/20, lambda: b"jpeg", [self.uid] if n == 60 else [])
            result = json.loads(self.archive.read(self.uid))
            self.assertEqual([result[0][0],result[-1][0],len(result)], [1,6,26])
            self.assertIsNone(self.archive.read("../"+self.uid))
        with patch("capture_tools.time.time", return_value=3700):
            self.assertIsNone(self.archive.read(self.uid))
            self.archive.sweep()
            self.assertFalse(list(self.archive.folder.iterdir()))

    def test_no_event_and_end_of_file(self):
        w = Window(self.archive, 3600)
        w.push(0, lambda:b"jpg", [])
        w.close()
        self.assertFalse(list(self.archive.folder.iterdir()))
        w.push(.2, lambda:b"jpg", [self.uid])
        w.close()
        self.assertEqual(len(json.loads(self.archive.read(self.uid))),2)

    def test_backpressure(self):
        done = threading.Event()
        frames = iter(range(30))

        class Camera:
            def read(self):
                val = next(frames, None)
                return val is not None, val

            def release(self):
                done.set()

        latest = Latest(Camera())
        self.assertTrue(done.wait(2))
        self.assertEqual(latest.get()[0],29)
        self.assertEqual(latest.dropped,29)
        self.assertIsNone(latest.get())


if __name__ == "__main__":
    unittest.main()
