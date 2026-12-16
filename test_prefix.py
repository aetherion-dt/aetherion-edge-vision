"""Matched history controls, including replay without any media or model downloads."""
from copy import deepcopy
import csv
from importlib.util import find_spec
from io import StringIO
import json
from shutil import which
import unittest
from unittest.mock import patch
import warnings

from research import prefix_trial as run, verify_prefix as report
from test_association import toy


def window(t):
    def entry(n):
        return [[.8, n, 10, n+20, 40]]
    return dict(frames=[entry(t+j) for j in range(6)], checks=[[0, 0]], verified=[0])


class History(unittest.TestCase):
    def test_schedule(self):
        earlier = window(0)["frames"][:5]
        frames = window(5)["frames"]
        self.assertEqual(run.histories(earlier, frames), (
            [], [frames[0]], [[]], [earlier[4]], earlier))
        for invalid in ([], earlier[:4], earlier + [[]], [None]*5, [[[.5, -5, 0, 12, 16]]]*5):
            with self.assertRaises(ValueError):
                run.histories(invalid, frames)

    def test_aligned_boundaries_and_reset(self):
        def source(name, visit):
            self.assertEqual(name, "test")
            for offset in (0, 200):
                yield dict(windows=[visit(window(offset+5*j)) for j in range(14)])
        with patch.object(run.base, "source_windows", source):
            data = list(run.paired_windows("test", lambda a, b: (
                [tick[0][1] for tick in a], b["frames"][0][0][1])))
        for k, offset in enumerate((0, 200)):
            self.assertEqual(data[k]["windows"], [
                (list(range(t-5, t)), t) for t in range(offset+5, offset+70, 5)])

    def test_reject_missing_displaced_and_extra_windows(self):
        for n, skew in [(13, 0), (15, 0), (14, 1)]:
            def source(name, visit):
                yield dict(windows=[visit(window(5*i+(skew if i == 4 else 0))) for i in range(n)])
            with patch.object(run.base, "source_windows", source), self.assertRaises(ValueError):
                list(run.paired_windows("test", lambda a, b: 0))

    def test_signed_sensitivity(self):
        def outcomes(r, w=0):
            return [4, 4, r+w, 4, r+w, r, w, 0, 0]
        a = [outcomes(1, 1), outcomes(2), outcomes(1)]+10*[outcomes(1)]
        b = [outcomes(4), outcomes(0), outcomes(2)]+10*[outcomes(1)]
        self.assertEqual(report.compare(a, b), [1, 2, -1, 2, 10, 1, -1, 4])
        self.assertEqual(report.compare(b, a), [-1, -2, 1, 1, 10, 2, -4, 1])
        self.assertEqual(report.compare(b, b), [0, 0, 0, 0, 13, 0, 0, 0])
        with self.assertRaises(ValueError):
            report.compare(a[:-1], b)


@unittest.skipUnless(which("node"), "Requires Node.js")
class Local(unittest.TestCase):
    def test_start_timeout_and_empty_history(self):
        sample = toy()
        with run.native() as native:
            results = native(dict(sample, before=sample["frames"][:5]))
            empty = native(dict(sample, before=[[] for _ in range(5)]))
            self.assertEqual(results, empty)
        for prefix in results:
            self.assertEqual([v[5] for v in prefix], [2, 2, 2, 2, 0])
            self.assertTrue(all(v[:3] == [2, 2, 2] and sum(v[5:]) == 2 for v in prefix))


@unittest.skipUnless(find_spec("trackers") and find_spec("supervision") and which("node"),
                     "Requires optional trackers and Node.js")
class Optional(unittest.TestCase):
    def test_controls_reproduce_previous_comparison(self):
        with warnings.catch_warnings(), run.native() as native:
            warnings.simplefilter("error", RuntimeWarning)
            original = run.rules.factory()
            new = run.external_factory()
            example = toy()
            data = run.score(example["frames"][:5], example, native, new)
            for i, method in enumerate(run.EXTERNAL):
                for j, start in enumerate(run.rules.STARTS):
                    for gap in range(5):
                        a, b = original(example["frames"], method, gap, start)
                        self.assertEqual(data[j][gap][1+i], run.rules.count(example, a, b))
                for j in range(5):
                    self.assertEqual(new([[]]*6, method, j, [[]]*5), ({}, {}))


class Published(unittest.TestCase):
    @classmethod
    def setUpClass(cls):
        cls.raw = json.loads(report.SOURCE.read_bytes())
        cls.data = report.derive()

    def test_summary_and_contrasts(self):
        data = self.data
        self.assertEqual(report.REPORT.read_bytes(), report.encoded(data))
        self.assertEqual(len(data["rows"]), 540)
        self.assertEqual(data["seconds"], list(range(181, 194)))
        self.assertEqual(data["pairs"][0], [1, 3])
        for row in data["rows"]:
            self.assertEqual({g[0] for g in row["totals"]}, {29 if row["camera"] == 17 else 27})
            for k, (a, b) in enumerate(data["pairs"]):
                left, right = row["totals"][a], row["totals"][b]
                diff = row["contrasts"][k]
                self.assertEqual(diff[:3], [right[q]-left[q] for q in (2, 5, 6)])
                self.assertEqual(sum(diff[3:6]), 13)
                self.assertLessEqual(diff[6], diff[7])

    def test_csv(self):
        fp = StringIO()
        report.export(self.data, fp)
        fp.seek(0)
        reader = csv.DictReader(fp)
        seen = set()
        for r in reader:
            self.assertEqual(int(r["paired"])-int(r["start"]), int(r["noStart"]))
            self.assertEqual(int(r["reference"])-int(r["paired"]), int(r["missed"]))
            seen.add(tuple(r[k] for k in ("camera", "model", "layout", "tracker", "gapMS", "history", "second")))
        self.assertEqual(len(seen), 35100)
        self.assertEqual(reader.line_num, 35101)

    def test_schema_pins_dates_counts_and_exposure(self):
        ref = run.reference()
        with patch.object(run, "reference", return_value=ref):
            for key in ("extra", "prior", "history", "plan", "starts", "control", "number"):
                sample = deepcopy(self.raw)
                first = sample["runs"][0]["windows"][0]
                if key == "extra":
                    sample["runs"][0]["positions"] = []
                if key == "prior":
                    first.pop()
                if key == "history":
                    sample["conditions"].reverse()
                if key == "plan":
                    sample["planSHA256"] = "0"*64
                if key == "starts":
                    sample["runs"][0]["windows"].pop()
                if key == "control":
                    first[0][0][0][0] += 1
                if key == "number":
                    first[3][1][4][2] = True
                with self.subTest(key=key), self.assertRaises(ValueError):
                    report.validate(sample)
