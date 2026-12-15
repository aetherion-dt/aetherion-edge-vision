"""Small artificial poses to test the scoring protocol without any recording."""
import unittest
import numpy as np

from research.action_features import DIMS, SHAPE, describe_clip, posture
from research.action_inputs import Clip, PLAN, cache_digest, folds
from research.action_study import K, bootstrap, decide, fit, outcome, paired


def joints(y=.45, x=.50):
    return [[x+dx, y+dy, .9] for dx, dy in
            [(-.05, -.2), (.05, -.2), (-.08, -.1), (.08, -.1), (-.09, .02),
             (.09, .02), (-.04, 0), (.04, 0), (-.04, .16), (.04, .16),
             (-.04, .30), (.04, .30)]]


def matrix(ys, treatment=0):
    p = [posture(joints(y), 0) if y is not None else None for y in ys]
    return describe_clip(p, PLAN["conditions"][treatment])


class ActionTest(unittest.TestCase):
    def test_subject_splits(self):
        data = [Clip(s, i, []) for s in range(1, 11) for i in range(10)]
        assigned = []
        for train, test in folds(data):
            assigned.extend(test)
            self.assertFalse({data[i].subject for i in train} & {data[i].subject for i in test})
            self.assertEqual((len(train), len(test)), (80, 20))
        self.assertEqual(sorted(assigned), list(range(100)))
        with self.assertRaises(ValueError):
            list(folds(data[:-1]))

    def test_missing_and_boundary(self):
        p = joints(.65)
        self.assertIsNone(posture(p, .35))
        p = joints()
        p[0][2] = .299
        self.assertIsNone(posture(p, 0))
        p[0][2] = .3
        self.assertIsNotNone(posture(p, 0))
        masked = posture(p, .35).shape
        self.assertEqual(masked[SHAPE.index("ankles_visible")], 0)
        self.assertEqual(masked[SHAPE.index("flexion_available")], 0)
        self.assertTrue(np.isfinite(masked).all())

    def test_past_only_and_same_shape(self):
        x, count, _ = matrix([.3, .4, .5, .6, .7])
        y, _, _ = matrix([.3, .4, .5])
        np.testing.assert_array_equal(x[:3], y)
        self.assertEqual(count, 5)
        self.assertEqual(x.shape, (5, DIMS["trend"]))
        np.testing.assert_allclose(x[0, :DIMS["instant"]], x[-1, :DIMS["instant"]], atol=1e-8)
        self.assertAlmostEqual(x[-1, -1], 2.5)
        self.assertAlmostEqual(x[0, -1], 0)

    def test_extra_direction_information(self):
        # Same current pose and the same multiset in the window, different order.
        x, _, _ = matrix([.3, .6, .4, .5])
        y, _, _ = matrix([.6, .3, .4, .5])
        np.testing.assert_allclose(x[-1, :DIMS["context"]], y[-1, :DIMS["context"]], atol=1e-8)
        self.assertGreater(x[-1, -1], y[-1, -1])

    def test_550ms_reset_and_age(self):
        x, _, restarts = matrix([.2, None, .4, None, None, .6])
        self.assertEqual(restarts, 1)
        self.assertGreater(x[1, -1], 0)
        self.assertEqual(x[2, -1], 0)
        y, _, _ = matrix([.3]+[.5]*8)
        self.assertAlmostEqual(y[-1, -1], 0)

    def test_phase_uses_original_timestamps(self):
        ys = [.3, .4, .5, .6, .7]
        a, na, _ = matrix(ys, 1)
        b, nb, _ = matrix(ys, 2)
        self.assertEqual((na, nb), (3, 2))
        self.assertAlmostEqual(a[-1, -1], 2.5)
        self.assertAlmostEqual(b[-1, -1], 2.5)
        self.assertEqual(matrix([None]*6)[0].shape, (0, DIMS["trend"]))

    def test_pool_has_no_time_preference_and_no_forced_label(self):
        scores = np.array([[.92, .1, .2, .1, 0]]*3+[[0, 1, 0, 0, 0]])
        self.assertEqual(decide(scores), (0, "decided"))
        self.assertEqual(decide(scores), decide(scores[::-1]))
        self.assertEqual(decide(scores[:2]), (K, "short"))
        self.assertEqual(decide(np.ones((3, K))), (K, "margin"))

    def test_fit_ignores_unseen_clip_and_duration(self):
        data = [Clip(i+1, i % K, []) for i in range(K+2)]
        rng = np.random.default_rng(19)
        x = [rng.normal(size=(11, DIMS["trend"])) for _ in data]
        train = list(range(K+1))
        a, dropped = fit(data, x, train, "trend")
        self.assertEqual(dropped, 0)
        x[-1] *= 1000
        x[0] = np.tile(x[0], (5, 1))
        b, _ = fit(data, x, train, "trend")
        np.testing.assert_allclose(a.mean, b.mean, atol=1e-10)
        np.testing.assert_allclose(a.coefficients, b.coefficients, atol=1e-10)

    def test_augmented_least_squares_matches_centered_solution(self):
        data = [Clip(i, i % K, []) for i in range(K + 1)]
        rng = np.random.default_rng(1)
        x = [rng.normal(size=(5+i, DIMS["trend"])) for i in range(K+1)]
        d = DIMS["instant"]
        head, _ = fit(data, x, list(range(len(data))), "instant")
        raw = np.vstack(x)[:, :d]
        weights = np.concatenate([np.full(len(v), 1 / (K*len(v)*(2 if c.label == 0 else 1)))
                                  for c, v in zip(data, x)])
        target = np.vstack([np.tile(np.eye(K)[c.label], (len(v), 1)) for c, v in zip(data, x)])
        z = np.clip((raw - head.mean)/head.scale, -4, 4)
        norm = np.sqrt(weights)[:, None]
        design = np.column_stack((z, np.ones(len(z))))
        penalty = np.column_stack((np.eye(d), np.zeros(d)))*np.sqrt(PLAN["penalty"])
        params = np.linalg.lstsq(np.vstack((design*norm, penalty)),
                                 np.vstack((target*norm, np.zeros((d, K)))), rcond=None)[0]
        np.testing.assert_allclose(params[:-1], head.coefficients, atol=1e-10)
        np.testing.assert_allclose(params[-1], head.intercept, atol=1e-10)
        with self.assertRaisesRegex(ValueError, "Non-finite"):
            decide(np.full((5, K), np.nan))

    def test_holds_count_against_recall(self):
        truth = np.array([0, 0, 1, 1])
        a, b = np.array([2, 0, 1, 1]), np.array([0, 0, 0, 0])
        result = outcome(truth, a, ["fall", "daily"], 2)
        self.assertEqual(result["accuracy"], .75)
        self.assertEqual(result["decidedAccuracy"], 1)
        self.assertEqual(result["focusRecall"], .75)
        self.assertIsNone(outcome(truth, b, ["fall", "daily"], 2)["metrics"][1]["precision"])
        self.assertEqual(paired(truth, a, b, 2),
                         dict(both=1, gained=1, lost=2, neither=0, unchanged=1, enteredHold=0, leftHold=1))

    def test_paired_subject_interval(self):
        s = np.repeat(np.arange(10), 10)
        truth = np.tile([0]*5+[1, 2, 3, 4, 4], 10)
        instant = np.where(truth == 1, K, truth)
        result = bootstrap(s, truth, instant, truth)
        self.assertEqual(result["deltaPP"], 25.0)
        self.assertEqual(result["intervalPP"], [25, 25])

    def test_digest_covers_poses_and_source(self):
        c = Clip(1, 0, [None])
        self.assertNotEqual(cache_digest([("a", c)]), cache_digest([("b", c)]))
        self.assertNotEqual(cache_digest([("a", c)]), cache_digest([("a", Clip(1, 0, [joints()]))]))
