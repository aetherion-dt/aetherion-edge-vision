"""Verify the paired timing intervention without importing tracker packages."""
from copy import deepcopy
from unittest import TestCase
from research import elapsed_peer as peer, elapsed_trial as trial, verify_elapsed as review


class ObservationTimes(TestCase):
    def test_schedule(self):
        plan = trial.protocol()
        cases = list(trial.scenarios(plan))
        self.assertEqual(len(cases), 13)
        self.assertFalse(any(name == "oneMask" for name, _, _ in cases))
        for name, ticks in plan["schedules"].items():
            with self.subTest(name=name):
                recorded = peer.elapsed(ticks, True)
                constant = peer.elapsed(ticks, False)
                endpoint = len(ticks) // 2
                self.assertAlmostEqual(sum(recorded[1:endpoint + 1]), 1)
                self.assertAlmostEqual(sum(recorded[endpoint + 1:]), 1)
                self.assertEqual(recorded[:endpoint + 1], constant[:endpoint + 1])
                if name in trial.SHIFTED:
                    self.assertEqual(sorted(recorded[-3:]), [1/6, 1/6, 4/6])
                else:
                    self.assertEqual(recorded, constant)
        for bad in [[], [-6, 2, 6], [-6, 0, 0, 1, 6], [0, 3, 6], [-6, 0, 6.0]]:
            with self.assertRaises(ValueError):
                peer.elapsed(bad, True)

    def test_box_contract(self):
        good = [.91, 502, 101, 521, 184]
        self.assertEqual(peer.validate([good]), [good])
        for bad in [[good, good], [good + [6]], [[.14, *good[1:]]],
                    [[.7, 30, 5, 9, 6]], [[.9, 4, 5, float("nan"), 89]], ["person"]]:
            with self.assertRaises(ValueError):
                peer.validate(bad)

    def test_effective_controls(self):
        # Marker values here stand for observations, not real boxes.
        cache = {(tick, mask): [tick, mask] for tick in range(-6, 7) for mask in [False, True]}
        sequences = []

        def extra(seq):
            sequences.append(seq)
            return {}, {}

        trial.compare(cache, 0, trial.protocol(), lambda m, seq: {}, lambda seq: {}, extra)
        self.assertEqual(len(sequences), 13)
        for q in sequences:
            self.assertEqual([t for t, x, idle in q if x[1] and (t <= 0 or t == 6 or idle)], [])
            self.assertIs(q[-1][1], cache[6, False])
        for bad in [lambda q: ({0: 0}, {0: 1}), lambda q: ({}, {0: -1})]:
            with self.assertRaises(ValueError):
                trial.compare(cache, 0, trial.protocol(), lambda m, seq: {}, lambda seq: {}, bad)

    def test_paired_conservation(self):
        grid = trial.grid()
        for i, j in [(0,0),(1,5),(5,5),(5,3),(3,5),(1,1)]:
            grid[i][j] += 1
        left, right, result = review.table(grid, 6)
        self.assertEqual((left[5], right[5]), (2, 3))
        self.assertEqual(result, dict(both=1, gained=2, lost=1, shared=3,
                                      beforeShared=2, afterShared=2))
        with self.assertRaises(ValueError):
            review.table(grid, 6, same_start=True)
        with self.assertRaises(ValueError):
            review.table(grid, 6, diagonal=True)
        with self.assertRaises(ValueError):
            review.table(grid, 7)
        for bad in [-1, .5, False]:
            wrong = deepcopy(grid)
            wrong[5][1] = bad
            with self.assertRaises(ValueError):
                review.table(wrong, 6)
        self.assertEqual(review.omission({"0":[3,1,2,0],"8":[3,0,0,1]}, result, 6), [-1,2])

    def test_public(self):
        study = review.verify()
        self.assertEqual(study["sequences"], 2 * 455 * 13)
        self.assertEqual(study["primary"], "earlyMask")
        for camera, counts in [("17", (432,128,46,35,2,13)), ("24", (279,125,55,49,3,9))]:
            c = study["cameras"][camera]["scale"]
            q = c["cases"][study["primary"]]
            change = q["againstTimed"]["mean"]
            self.assertEqual((c["pairs"], c["paired"], q["counts"]["mean"][5],
                              q["counts"]["timed"][5], change["gained"], change["lost"]), counts)

    def test_reject_drift(self):
        records = review.read(review.TRACE)
        for field in ["tags", "prior", "clock", "phase", "blocks", "headers"]:
            with self.subTest(field=field), self.assertRaises(ValueError):
                changed = deepcopy(records)
                row = changed[0]
                table = row["totals"]
                if field == "tags":
                    row["note"] = "unapproved"
                elif field == "prior":
                    row["boxesSHA256"] = "b" * 64
                elif field == "clock":
                    table["comparisons"]["evenMask"]["mean"][5][5] += 1
                elif field == "phase":
                    table["phase"]["earlyMask"]["oc"][5][5] += 1
                elif field == "blocks":
                    del table["blocks"][next(iter(table["blocks"]))]
                else:
                    row["camera"] = 24
                review.derive(changed)
