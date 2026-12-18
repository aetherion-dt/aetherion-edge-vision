"""Check evaluation logic on small, artificial scalar inputs."""
from copy import deepcopy
from fractions import Fraction
from importlib.util import find_spec
from unittest import TestCase, skipUnless

from research import indoor_score as s


class IndoorScore(TestCase):
    @classmethod
    def setUpClass(cls):
        cls.plan, cls.conf, cls.meta, cls.grid = s.collect.pinned()

    def test_percentiles(self):
        self.assertEqual(s.quantile(list(reversed(range(1, 21))), 95), 19)
        self.assertEqual(s.quantile(list(range(1, 22)), 95), 20)
        self.assertEqual(s.quantile(list(range(1, 22)), 5), 2)
        with self.assertRaises(ValueError):
            s.quantile([], 95)

    def test_eligibility(self):
        vision = [[j, 20-j] for j in range(20)]
        other = [[k*j for k in range(6)] for j in range(20)]
        other[14:] = [None]*6
        n, vectors = s.features(vision, other)
        self.assertEqual(n, 14)
        self.assertEqual(vectors["C"], [13, 20])
        self.assertEqual(vectors["S"], [0, 13, 26, 39, 52, 65])
        self.assertEqual(vectors["C+S"], vectors["C"] + vectors["S"])
        self.assertEqual(vectors["duration"], [20])
        vision[0] = None
        self.assertEqual(s.features(vision, other), (13, None))
        self.assertEqual(s.features(vision[:12], other[:12]), (11, None))
        with self.assertRaises(ValueError):
            s.features(vision, other[:-1])

    def test_no_jump_over_a_gap(self):
        for seq, expected in [
            ([None, None], [None, None]),
            ([[100, 2500], None, [2501, 0]], [1, None]),
            ([[0, 2500], [2500, 0]], [1, 1]),
            ([[0, 2499], [0, 0]], [0, 0]),
            ([[2700], None, [2500], [100]], [1, 0]),
        ]:
            self.assertEqual(s.signal_flags(seq, 2500), expected)

    def test_midrank(self):
        self.assertEqual(s.ranks([2, 1, 2, 3]), [0, -3, 0, 3])
        self.assertIsNone(s.spearman([1, 1], [3, 2]))
        self.assertEqual(s.spearman([1, 1, 3, 4], [3, 3, 2, 1]), -s.SCALE)
        self.assertEqual(s.spearman([5, 1, 2, 9], [2, 3, 4, 6]), 400000)
        v = [[i, 0] for i in range(30)]
        a = [[i*i]*5 + [1] for i in range(30)]
        same = s.timing(v, a)
        self.assertEqual(same, {"positions": 16, "rho": [[s.SCALE]*3]*5 + [None]})
        a[13] = None
        masked = s.timing(v, a)
        self.assertEqual(masked["positions"], 11)
        self.assertEqual(masked["rho"], [None]*6)

    def test_no_cross_date_pairs_or_size_weighting(self):
        def row(day, truth, x, y, kind="other"):
            return dict(day=day, material=truth, condition=kind, scores={"C": x, "C+S": y})
        items = [row(4, True, 300, 100), row(4, False, 200, 100),
                 row(10, True, 1, 3), row(10, False, 2, 1), row(10, False, 3, 1, "blank")]
        plan = dict(cohort=dict(mixed=[4, 10]), fit=dict(models=["C", "C+S"]))
        audit = s.difference(items, plan, False)
        first, second = audit["dates"]
        self.assertEqual(first["rows"]["C+S"]["ties"], 1)
        self.assertEqual(second["rows"]["C+S"]["pairs"], 2)
        self.assertEqual(audit["exact"], [1, 4])
        self.assertEqual(s.difference(items, plan, True)["dates"][1]["rows"]["C"]["pairs"], 1)
        self.assertIsNone(s.difference(items[2:], plan, False)["exact"])
        self.assertEqual(s.ranked([2, 8], [2, 5, 10])[1], Fraction(5, 12))

    def test_expressions_cover_only_frozen_times(self):
        sizes = []
        for idx, mapping in s.collect.selection(self.grid).items():
            q = sorted(mapping)
            sizes.append(len(q))
            name = s.clock.videos(self.meta)[idx]
            args = s.collect.select_command(name, self.meta["members"][name], "log", q)
            self.assertEqual(args.count("-t"), 2 if idx == 25 else 0)
            if idx == 25:
                self.assertLess(args.index("-t"), args.index("-i"))
            expr = args[args.index("-vf")+1]
            self.assertEqual(expr.count("eq(pts"), len(q))
        self.assertEqual((sum(sizes), max(sizes)), (4584, 728))

    @skipUnless(find_spec("numpy"), "Optional NumPy stack")
    def test_clipping_training_only_and_class_weights(self):
        settings = self.plan["fit"]
        m = [False, False, True, True, False]
        # With two values -1 and 1, squared loss plus 0.25*b^2 has optimum 0.8.
        x = [[-1, 7], [-1, 7], [1, 7], [1, 0], [-50, 0]]
        self.assertEqual(s.fit(x, m, [0, 1, 2], [3, 4], settings), ([800000, -4000000], [0]))
        self.assertEqual(s.fit(x, m, [0, 2], [3, 4], settings), ([800000, -4000000], [0]))
        self.assertEqual(s.fit([[0]]*5, m, [0, 2], [3, 4], settings), ([0, 0], []))
        with self.assertRaises(ValueError):
            s.fit(x, m, [0, 1, 2], [2, 4], settings)
        with self.assertRaises(ValueError):
            s.fit(x, m, [0, 1], [2, 4], settings)

    @skipUnless(find_spec("numpy"), "Optional NumPy stack")
    def test_day_isolation(self):
        records = self.meta["records"]
        artificial = [{k: [i] for k in self.plan["fit"]["models"]} for i in range(len(records))]
        folds, scores = s.predict(artificial, records, self.plan)
        changed = deepcopy(records)
        for j, record in enumerate(records):
            if record["day"] == 10:
                changed[j]["material"] = not record["material"]
        _, new = s.predict(artificial, changed, self.plan)
        self.assertEqual(len(folds), 5)
        for j, record in enumerate(records):
            if record["day"] == 10:
                self.assertEqual(scores[j], new[j])
        for r in folds:
            self.assertFalse(set(r["train"]) & set(r["test"]))
            self.assertEqual(r["test"], [v["id"] for v in records if v["day"] == r["day"]])

    @skipUnless(find_spec("numpy"), "Optional NumPy stack")
    def test_only_text_rectangles_are_modified(self):
        import numpy as np
        img = np.full((1080, 1920, 3), 11, np.uint8)
        masked = s.collect.hide_text(img)
        self.assertTrue((img == 11).all())
        self.assertEqual(int((masked == 114).sum()), 3*(832*72 + 288*96))
        self.assertTrue((masked[:72,:832] == 114).all())
        self.assertTrue((masked[984:,1632:] == 114).all())
