"""Small controls for the registered fusion and motion comparison. No camera or weights."""
import copy
from importlib.util import find_spec
import unittest

from research import tiles_inputs as data, tiles_detector as detect, tiles_score as score

Box = data.Reference


class Geometry(unittest.TestCase):
    def test_plan(self):
        d = data.plan()
        self.assertEqual(d["coverage"]["caps"], [4, 12, 24])
        self.assertEqual(d["coverage"]["ious"], [.3, .5, .7])
        self.assertEqual(d["core"]["parameters"]["nc"], 1)
        self.assertIn(detect.DENSE, d["models"]["scale"]["output"])
        self.assertEqual(len(list(data.items("core"))), 3)
        paths = list(data.items("sources"))
        self.assertEqual(len(paths), 10)
        self.assertEqual(len({x[0] for x in paths}), 10)
        self.assertTrue(all(url.startswith("https://") for _, _, url in paths))

    def test_shape(self):
        for h, size in ((1080, 600), (1072, 596)):
            whole, a, b, c, d = detect.views(1920, h)
            self.assertEqual(whole, (0, 0, 1920, h))
            self.assertEqual(a, (0, 0, 1067, size))
            self.assertEqual(b, (853, 0, 1920, size))
            self.assertEqual(c, (0, h-size, 1067, h))
            self.assertEqual(d, (853, h-size, 1920, h))

    def test_kpf(self):
        def segment(key, frame, box, manual=False):
            return "- "+str(dict(geom=dict(g0=box, id0=1, id1=key, keyframe=manual, ts0=frame)))

        fmt = dict(frames=9008, width=12, height=25, rawPersonRows1Hz=3, rectangles1Hz=2)
        typ = ["-"+' '+str(dict(types=dict(cset3={"person": 1.0}, id1=k))) for k in (4, 6)]
        g = [segment(4, 0, "0 0 8 10"), segment(6, 0, "0 0 8 10", True),
             segment(4, 30, "-3 1 21 21"), segment(4, 50, "0 0 2 2"),
             segment(4, 9000, "0 0 2 2")]
        refs = data.annotations(fmt, typ, g)
        self.assertEqual(refs[0], [Box((0, 0, 8, 10), True, None)])
        self.assertEqual(refs[1], [Box((0, 1, 12, 21), False, 4)])
        self.assertFalse(list(score.linked_refs(refs[0], refs[1])))
        for bad in (g[0], segment(6, 60, "1 1 1 20"), "not geometry",
                    segment(1, 0, "1 1 6 14"), segment(6, 9008, "0 0 4 10")):
            with self.assertRaises(ValueError):
                data.annotations(fmt, typ, g+[bad])

    def test_edges(self):
        values = [Box((0, 0, 853, 63), True, 1), Box((841, 0, 880, 64), False, 2),
                  Box((20, 592, 45, 720), True, 3), Box((0, 450, 2, 521), False, None)]
        groups = score.groups(values, (1920, 1080), 298)
        self.assertEqual(groups["edge"], {1, 2, 3})
        self.assertEqual(groups["key"], {0, 2})
        self.assertEqual(groups["small"], {0})
        self.assertEqual(groups["mid"], {1, 3})
        self.assertEqual(groups["high"], {2})
        self.assertEqual(groups["b9"], {0, 1, 2, 3})

    def test_assignment_and_nms(self):
        left = [1, 0, 0, 2, 2]
        right = [1, 0, 0, 1, 2]
        close = [.99, 0, 0, 1.5, 2]
        self.assertEqual(detect.iou(left[1:], right[1:]), .5)
        self.assertEqual(detect.nms([close, right, left]), [right, left])
        refs = [Box(tuple(b[1:]), False, i) for i, b in enumerate((right, left))]
        exact, shared = score.assign(refs, [left], .5)
        self.assertEqual((exact, shared), ({1: 0}, {0, 1}))
        self.assertEqual(score.assign(refs, [left, right], .5)[0], {0: 1, 1: 0})
        inputs = {k: [left] for k in data.MERGES}
        inputs["F2"] = [right, left]
        before = copy.deepcopy(inputs)
        total, strata = score.compare(refs, inputs, .5, 1, {"front": {0}})
        self.assertEqual((total["F2"], total["F2Gain"], total["F2Loss"]), (1, 1, 1))
        self.assertEqual(strata["front"]["F2Loss"], 0)
        self.assertEqual(inputs, before)
        self.assertEqual(score.compare([], inputs, .5, 12, {})[0]["F2Out"], 2)

    def test_matched_timeline(self):
        d = {i: [[i]] for i in range(0, 61, 10)}
        sig = lambda k: [b and b[0][0] if b else None for _, b, _ in score.timeline(d, 1, k)]
        self.assertEqual(sig("full"), [0, 10, 20, 30, 40, 50, 60])
        self.assertEqual(sig("sparse"), [0, 30, 60])
        self.assertEqual(sig("clock"), [0, None, None, 30, None, None, 60])
        self.assertEqual(sig("gap"), [0, 10, 20, 30, None, None, 60])
        with self.assertRaises(ValueError):
            score.timeline(d, 1, "masked")

    @unittest.skipUnless(find_spec("numpy"), "optional numerical backend")
    def test_dense_layouts_and_filter(self):
        import numpy as np
        raw = np.zeros((1, 84, 8400), np.float32)
        raw[0, :5, 0] = [15, 60, 25, 100, .012]
        raw[0, :6, 1] = [15, 60, 25, 100, .012, .013]
        raw[0, :5, 2] = [15, 60, 25, 100, .003]
        raw[0, :5, 3] = [400, 60, 425, 100, .97]
        geometry = ((40, 10, 200, 160), (2., 0, 0), 220, 172)
        one = detect.raw_proposals(raw, "scale", *geometry)
        self.assertEqual(one.shape, (1, 5))
        self.assertEqual(one[0, 1:].tolist(), [47.5, 40, 52.5, 60])
        raw[0, :4, 0] = [20, 80, 10, 40]
        self.assertTrue(np.array_equal(detect.raw_proposals(raw, "vehicle", *geometry), one))
        raw[0, :4, 0] = [15, 60, 25, 100]
        out = np.zeros((1, 300, 6), np.float32)
        out[0, 0, :5] = raw[0, :5, 0]
        self.assertEqual(detect.verify_selected(out, raw), 1)
        out[0, 0, 0] += .01
        with self.assertRaises(ValueError):
            detect.verify_selected(out, raw)
        raw[0, 5, 6] = np.nan
        with self.assertRaises(ValueError):
            detect.raw_proposals(raw, "scale", *geometry)


if __name__ == "__main__":
    unittest.main()
