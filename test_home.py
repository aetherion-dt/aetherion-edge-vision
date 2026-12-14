"""Visible truck extent, independently read from 240 x 135 frames before scoring."""
import hashlib
import json
import unittest
from pathlib import Path

ROOT = Path(__file__).parent
DATA = json.loads((ROOT / 'outputs/home-compare.json').read_text())
# Frame numbers from zero. Ignore the conveyor behind the bed.
TRUCK = {
    0: (69,54,156,95), 16: (70,54,158,96), 32: (73,54,161,95),
    48: (74,55,161,96), 64: (76,58,164,100), 80: (82,60,174,102),
    96: (89,58,181,101), 112: (95,56,188,100), 128: (103,54,197,100),
    144: (110,53,210,99)
}


def hit(box, truth):
    label, _, l, t, r, b = box
    if label != 'truck':
        return False
    l, t, r, b = l*240, t*135, r*240, b*135
    x, y, u, v = truth
    inter = max(0, min(u,r)-max(l,x))*max(0, min(v,b)-max(t,y))
    return inter >= 0.5*((u-x)*(v-y)+(r-l)*(b-t)-inter)


def series(model):
    frames = DATA['tipper']['frames']
    return [int(any(hit(box, truth) for box in frames[n//4][model]))
            for n, truth in TRUCK.items()]


class HomeTest(unittest.TestCase):
    def test_assets(self):
        public = json.loads((ROOT/'public-files.json').read_text())
        for k, d in json.loads((ROOT/'media/roads.json').read_text()).items():
            path = f'media/{k}.mp4'
            self.assertIn(path, public)
            self.assertEqual(hashlib.sha256((ROOT/path).read_bytes()).hexdigest(), d['sha256'])
            self.assertEqual(len(DATA[k]['frames']), 40)

    def test_demo_uses_the_original_annotations(self):
        truth = json.loads((ROOT / "outputs/truck-reference.json").read_text())
        self.assertEqual(truth['clip'], 'tipper')
        self.assertEqual(truth['size'], [240, 135])
        self.assertEqual(truth['fps'], 20)
        self.assertEqual(truth['stride'], 4)
        self.assertEqual(truth['class'], 'truck')
        self.assertEqual(truth['cutoff'], .25)
        self.assertEqual(truth['iou'], .5)
        self.assertEqual(truth['boxes'], [[n, *box] for n, box in TRUCK.items()])
        self.assertEqual(series(0), [1] * 10)
        self.assertEqual([n for n, hit in zip(TRUCK, series(1)) if not hit],
                         [48, 112, 144])

    def test_pairs(self):
        self.assertEqual(sum(len(v['frames']) for v in DATA.values()), 260)
        for k, v in DATA.items():
            for pair in v['frames']:
                self.assertEqual(len(pair), 2)
                for boxes in pair:
                    for label, score, *_ in boxes:
                        self.assertGreaterEqual(score, .25)
                        self.assertEqual(label == 'person', k in ('crowd','mdina'))


if __name__ == '__main__':
    print(series(0), series(1))
    unittest.main()
