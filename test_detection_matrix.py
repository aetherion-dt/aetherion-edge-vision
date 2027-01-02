"""Replay two ONNX output layouts without model weights or network access."""
import importlib.util
from types import SimpleNamespace
import unittest


@unittest.skipUnless(all(importlib.util.find_spec(m) for m in ('cv2', 'numpy', 'onnxruntime')),
                     'Optional detection runtime unavailable')
class DetectionMatrix(unittest.TestCase):
    def setUp(self):
        import numpy as np
        from research.detect import Detector
        self.np = np
        self.image = np.zeros((360, 640, 3), np.uint8)
        self.detector = Detector.__new__(Detector)
        self.detector.classes = [0, 2]
        self.detector.threshold = .25
        self.detector.names = {0: 'person', 1: 'bicycle', 2: 'car'}

    def run_detector(self, output):
        matrix = self.np.asarray(output, self.np.float32)
        self.detector.net = SimpleNamespace(
            get_inputs=lambda: [SimpleNamespace(name='pixels')],
            run=lambda _, feed: [matrix[None]],
        )
        return self.detector(self.image)

    def test_postprocessed_corners(self):
        got = self.run_detector([
            [32, 158, 160, 320, .71, 2], [32, 158, 160, 320, .93, 1],
            [40, 170, 155, 315, .15, 2], [16, 17, 32, 126, .3, 0],
            [16, 17, 22, 22, 0, 0], [0, 140, 640, 500, .6, 0],
            [160, 370, 88, 372, .99, 2], [0, 160, 45, 204, .77, .1],
            [12, 154, 34, 281, float('nan'), 2],
        ])
        self.assertEqual(got, [['car', .71, .05, .05, .25, .5],
                               ['person', .6, 0, 0, 1, 1]])

    def test_raw_centres_are_suppressed(self):
        got = self.run_detector([
            [96, 96, 96], [239, 239, 239], [128, 128, 128], [162, 162, 162],
            [.01, .02, .12], [.12, .11, .92], [.71, .46, .02],
        ])
        self.assertEqual(len(got), 1)
        self.assertEqual(got[0][:2], ['car', .71])
        self.np.testing.assert_allclose(got[0][2:], [.05, .05, .25, .5], atol=.0001)

    def test_empty_and_unsupported_layout(self):
        self.assertFalse(self.run_detector(self.np.zeros((300, 6))))
        self.assertFalse(self.run_detector(self.np.zeros((7, 0))))
        with self.assertRaises(ValueError):
            self.run_detector(self.np.zeros((200, 11)))
        with self.assertRaises(ValueError):
            self.run_detector(self.np.zeros((5, 7, 32)))
        with self.assertRaises(ValueError):
            self.detector(self.image[:0])
