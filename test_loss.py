"""Exact-count tests without downloading images, weights or pose traces."""
from fractions import Fraction
from itertools import product
import unittest

from research import alert_score, loss_protocol as spec


def brute_force(grid, ref, end):
    """Exhaust every one of 2**n possible decisions using the original scorer."""
    best = Fraction(0)
    a, b = ref
    for labels in product(("fall", "daily"), repeat=len(grid)):
        spans = alert_score.merge(grid, labels, 200, end)
        for l, r in spans:
            i = max(0, min(r, b)-max(l, a))
            best = max(best, Fraction(i, r-l+b-a-i))
    return best


class Cadence(unittest.TestCase):
    def test_balance(self):
        spec.plan()
        for n in range(2, 101):
            spec.balance(n)
            for p in range(8):
                series = [spec.schedule(n, k, p) for k in (1, 2, 4)]
                self.assertEqual(set(map(sum, series)), {n-4*((n-2)//8)})
                for ticks in series:
                    self.assertTrue(ticks[0] and ticks[-1])
            self.assertTrue(all(spec.schedule(n, 0, 0)))

    def test_shift_wrap_and_short_recording(self):
        for k, middle in [(1, "10101010"), (2, "11001100"), (4, "11110000")]:
            for phase in range(8):
                row = spec.schedule(19, k, phase)
                expected = middle[-phase:]+middle[:-phase]
                self.assertEqual("".join("1" if b else "0" for b in row), "1"+2*expected+"11")
        self.assertTrue(all(spec.schedule(9, 4, 3)))
        for args in [(1, 1, 1), (10, 4, 8), (12, 3, 0), (12, 4, -1), (20, True, 1)]:
            with self.assertRaises(ValueError):
                spec.schedule(*args)


class Bounds(unittest.TestCase):
    def test_enumerate_every_subset(self):
        cases = 0
        for n in range(1, 8):
            for final in (97, 200):
                end = (n-1)*200+final
                for ref in [(0, end), (end-79, end-1), (53, min(443, end)), (end//2, end)]:
                    for received in product([False, True], repeat=n):
                        grid = [i*200 for i, keep in enumerate(received) if keep]
                        truth = brute_force(grid, ref, end)
                        got = Fraction(*spec.best_possible(grid, ref, end))
                        self.assertEqual(got, truth, (ref, grid, end))
                        cases += 1
        self.assertEqual(cases, 2032)

    def test_exact_crossing_and_separate_causes(self):
        r = (0, 2000)
        b = spec.supports(r, 2000, [0,400,1000], [0,400], [0])
        self.assertEqual(spec.failure(b, 1, True), "matched")
        self.assertEqual(spec.failure(b, 1, False), "response")
        self.assertEqual(spec.failure(b, 3, False), "decision")
        self.assertEqual(spec.failure(b, 5, False), "delivery")
        self.assertEqual(spec.failure(spec.supports(r, 2000, [0,400], [], []), 3, False), "pose")
        self.assertEqual(spec.failure(spec.supports((20,30), 2000, [0], [0], [0]), 1, False),
                         "clock")
        with self.assertRaises(ValueError):
            spec.failure(b, 5, True)

    def test_bad_time_and_reappearing_tick(self):
        for x in [[-200], [1], [0,0], [400,200], [800]]:
            with self.assertRaises(ValueError):
                spec.best_possible(x, (100, 300), 800)
        with self.assertRaises(ValueError):
            spec.supports((10,15), 400, [0], [0,200], [])


class FrozenReport(unittest.TestCase):
    def test_results_and_examples_reconcile(self):
        from research import verify_loss
        study, examples = verify_loss.verify()
        self.assertEqual(study["events"], 61)
        self.assertEqual(len(examples["clips"]), 6)

    def test_corrupted_reference_totals_are_rejected(self):
        from research import verify_loss
        import copy
        study, _ = verify_loss.verify()
        for field in ("dailyMS", "delivered", "first", "held", "precision",
                      "delayMS", "outcome", "paired", "replay", "clips"):
            with self.subTest(field=field):
                edited = copy.deepcopy(study)
                base = edited["results"]["clear"]
                sample = base["byRun"]["4"][0]
                row = sample["events"]
                method = row["methods"]["trend"]
                score = method["byThreshold"]["3"]
                if field in ("dailyMS", "delivered"):
                    row[field] += 1
                elif field == "first":
                    method["first"]["absent"] += 1
                elif field == "delayMS":
                    score["delayMS"]["median"] = None
                elif field == "outcome":
                    score["outcome"]["delivery"] -= 1
                elif field == "paired":
                    base["pairedToEven"]["4"]["trend"]["3"]["phases"][0]["both"] += 1
                elif field == "replay":
                    score["dailyPerReplayHour"] += 1
                elif field == "clips":
                    sample["clips"]["methods"]["trend"]["matrix"][0][0] += 1
                else:
                    score[field] += 1
                with self.assertRaises(ValueError):
                    verify_loss.verify_study(edited)

    def test_invalid_or_replaced_public_tick_is_rejected(self):
        from research import verify_loss
        import copy
        _, examples = verify_loss.verify()
        for char in "-?X":
            with self.subTest(replacement=char):
                edited = copy.deepcopy(examples)
                row = edited["clips"]["forward"]["clear"]["1"][0]
                row["instant"] = char+row["instant"][1:]
                with self.assertRaises(ValueError):
                    verify_loss.verify_examples(edited)
