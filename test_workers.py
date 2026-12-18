"""In-memory clock fixtures and checks against the 56 measured runs."""
from copy import deepcopy
import json
from pathlib import Path
from tempfile import TemporaryDirectory
from unittest import TestCase
from unittest.mock import patch

from research import verify_workers as study


def sample(ch, stamp, start, finish, worker, segment=1):
    pose = ch == 4
    return [ch, segment, stamp, stamp, start, finish-200, finish-100, finish,
            "new" if pose else "other", int(pose), worker]


def fixture(workers=2):
    # The pose and fire channels share clock ranges only with two workers.
    rows = []
    for n in range(7):
        at = n*500_000
        rows.append(sample(1, at, at-5000, at+9000, 1))
        start = at+9000 if workers == 1 else at+1000
        rows.append(sample(4, at, start, at+15000, workers))
    return dict(slot=1, block=1, feeds="14", workers=workers,
                chrome="123.0.0", rows=rows, samples=len(rows),
                hidden=0, wrong=0, stale=0, cleared=True, running=True,
                cuts=[0]*4, discards=[0]*4,
                assets=study.assets_for({1, 4})[0])


def parse(trial):
    return study.parse(trial, 1, (1, "14", 2))


class WorkerDesign(TestCase):
    def test_balanced_sequential_pairs(self):
        schedule = study.design()
        self.assertEqual(len(schedule), 56)
        for block in (1, 2, 3, 4):
            observed = {cell[1:] for cell in schedule if cell[0] == block}
            self.assertEqual(observed, {(f, w) for f in study.FEEDS for w in (1, 2)})
        for left, right in zip(schedule[::2], schedule[1::2]):
            self.assertEqual(left[:2], right[:2])
            self.assertEqual({left[2], right[2]}, {1, 2})
        plan = deepcopy(study.PLAN)
        plan["blocks"][2][2] = "1234:21"
        with patch.object(study, "PLAN", plan), self.assertRaises(ValueError):
            study.design()

    def test_prohibit_output_paths(self):
        for name in ["../probe", ".", "feed/data", "/tmp/output", ""]:
            with self.assertRaises(ValueError):
                study.save_local(name)

    def test_source_list_cannot_change(self):
        header = dict(schema=1, revision=None, platform="darwin",
                      arch="arm64", sourceSHA256={}, runs=[])
        with self.assertRaisesRegex(ValueError, "input list"):
            study.check_sources(header)
        header["sourceSHA256"] = {name: study.sha(study.ROOT / name) for name in study.SOFTWARE}
        study.check_sources(header)
        header["sourceSHA256"]["dispatch.js"] = "0"*64
        with self.assertRaisesRegex(ValueError, "dispatch.js"):
            study.check_sources(header)


class WorkerClocks(TestCase):
    def test_overlap_is_clipped_to_the_sample_and_uses_receipt(self):
        trial = fixture()
        rows = parse(trial)
        self.assertEqual(study.overlap(rows), 7*7900)
        self.assertEqual(study.overlap(rows, 3000), 2000)
        one = study.parse(fixture(1), 1, (1, "14", 1))
        self.assertEqual(study.overlap(one), 0)
        endpoints = [dict(capturedUS=a, receivedUS=b)
                     for a, b in [(-500, 1500), (-100, 1000), (1500, 2200), (2100, 3900)]]
        self.assertEqual(study.overlap(endpoints, 2150), 1050)
        self.assertEqual(study.overlap([], 100), 0)

    def test_reject_wrong_worker_or_video_and_overlap(self):
        for index, col, value in [(1, 10, 1), (0, 10, 2), (0, 0, 3),
                                  (1, 3, 400), (0, 3, None),
                                  (1, 9, 0), (1, 9, True),
                                  (0, 6, -6200), (2, 4, 5000),
                                  (3, 1, 0), (1, 7, study.LENGTH)]:
            with self.subTest(index=index, column=col, value=value):
                t = fixture()
                t["rows"][index][col] = value
                with self.assertRaises(ValueError):
                    parse(t)

    def test_reject_hidden_stale_or_unknown_fields(self):
        for key, value in [("workerId", "invalid"), ("stale", 1), ("hidden", 1),
                           ("cleared", False), ("running", False), ("samples", 0),
                           ("cuts", [1, 2, 0, 1]), ("assets", study.assets_for({1, 2, 4})[0]),
                           ("assets", []), ("workers", True), ("feeds", "124")]:
            with self.subTest(field=key), self.assertRaises(ValueError):
                parse({**fixture(), key: value})

    def test_missing_channel_or_cut(self):
        t = fixture()
        t["rows"] = t["rows"][::2]
        t["samples"] = len(t["rows"])
        with self.assertRaisesRegex(ValueError, "Missing active"):
            parse(t)
        t = fixture()
        t["rows"][-1][1] += 1
        with self.assertRaisesRegex(ValueError, "transition"):
            parse(t)
        t["cuts"][-1] += 1
        parse(t)

    def test_two_clocks_are_independent_and_skip_inactive_channels(self):
        t = fixture()
        t["rows"][4][3] = t["rows"][2][3]
        t["rows"][6][3] = 0
        result = study.summary(t, parse(t))
        self.assertEqual(result["playhead"][0]["spanUS"], 2_000_000)
        self.assertEqual(result["playhead"][0]["twoUS"], 2_000_000)
        self.assertEqual(result["frame"][0]["repeats"], 1)
        self.assertEqual(result["frame"][0]["reversals"], 1)
        self.assertNotEqual(result["playhead"][0]["twoUS"], result["frame"][0]["twoUS"])
        self.assertIsNone(result["frame"][1])
        self.assertEqual(result["updates"], [7, 0, 0, 7])
        self.assertTrue(result["timing"]["otherGaps"])
        self.assertFalse(result["timing"]["new"])

    def test_zero_and_exact_five_point_threshold(self):
        share = lambda n, d=10000: {"oneUS": n, "twoUS": n, "spanUS": d}
        for field in study.MEASURES:
            self.assertTrue(study.retained(share(8500), share(9, 10), field))
            self.assertFalse(study.retained(share(8499), share(9, 10), field))
            self.assertFalse(study.retained(share(0), share(1, 100), field))
            self.assertFalse(study.retained(share(1), share(0), field))
            self.assertFalse(study.retained(share(1), share(0, 0), field))

    def test_loss_in_only_one_test_changes_the_decision(self):
        pair = [study.summary(fixture(w), study.parse(fixture(w), 1, (1, "14", w)))
                for w in (2, 1)]
        pair[0]["slot"] = 2
        for row in pair:
            row["timing"]["new"] = True
        study.compare(pair)
        self.assertTrue(all(r["met"] for r in pair))
        self.assertEqual([r["required"] for r in pair], [8, 8])
        pair[0]["frame"][0]["twoUS"] -= 100_001
        study.compare(pair)
        self.assertEqual([r["passed"] for r in pair], [7, 8])
        self.assertFalse(pair[0]["met"])
        self.assertFalse(pair[0]["frame"][0]["keptTwo"])
        self.assertTrue(pair[0]["playhead"][0]["keptTwo"])
        with self.assertRaises(ValueError):
            study.compare([pair[0], pair[0]])

    def test_every_mix_and_every_block_must_pass(self):
        rows = [dict(block=b, feeds=f, workers=w, met=True, updates=[1]*4,
                     cuts=[0]*4, discards=[0]*4) for b, f, w in study.design()]
        before = study.aggregate(rows)
        self.assertEqual(before["1"]["consistentChannelCounts"], [2, 3, 4])
        next(r for r in rows if r["feeds"] == "134" and r["workers"] == 1)["met"] = False
        after = study.aggregate(rows)
        self.assertEqual(after["1"]["consistentChannelCounts"], [2, 4])
        self.assertEqual(after["2"]["consistentChannelCounts"], [2, 3, 4])
        with self.assertRaises(ValueError):
            study.aggregate(rows[:-1])


class PublishedWorkers(TestCase):
    @classmethod
    def setUpClass(cls):
        cls.trace = study.read(study.TRACES)
        cls.report = study.read(study.REPORT)

    def test_every_measurement_and_chart(self):
        self.assertEqual(study.derive(study.TRACES), study.REPORT.read_bytes())
        study.verify_web(self.report)
        runs = self.report["runs"]
        self.assertEqual(len(runs), 56)
        self.assertEqual(sum(r["required"] for r in runs), 608)
        self.assertEqual(sum(sum(r["updates"]) for r in runs),
                         sum(s["samples"] for s in self.trace["runs"]))
        for row in runs:
            base = runs[row["baselineSlot"]-1]
            self.assertEqual((base["block"], base["feeds"], base["workers"]),
                             (row["block"], row["feeds"], 1))
            self.assertEqual(row["met"], row["passed"] == row["required"])

    def test_unpaired_or_private_trace_fails(self):
        for key, value in (("feeds", "123"), ("cleared", False), ("path", "private"),
                           ("stale", 1), ("samples", 0), ("block", 4)):
            bad = dict(self.trace, runs=[dict(self.trace["runs"][0], **{key: value})]
                       + self.trace["runs"][1:])
            with self.subTest(field=key), self.assertRaises(ValueError):
                study.analyze(bad)
        bad = dict(self.trace, sourceSHA256=dict(self.trace["sourceSHA256"]))
        bad["sourceSHA256"]["navigation.js"] = "0"*64
        with self.assertRaises(ValueError):
            study.check_sources(bad)

    def test_chart_rejects_an_inflated_measurement(self):
        with TemporaryDirectory() as root:
            html = Path(root)/"timing.html"
            data = study.web_summary(self.report)
            data["runs"][0]["pose"]["shown"] += 1
            html.write_text('<script id="workerEvidence" type="application/json">'
                            + json.dumps(data) + '</script>', encoding="utf-8")
            with self.assertRaises(ValueError):
                study.verify_web(self.report, html)

    def test_replay_inputs_are_public_and_pinned(self):
        from research import clock_replay
        files, pins = clock_replay.worker_sources()
        self.assertEqual(len(pins), len(study.SOFTWARE))
        for name, expected in pins.items():
            self.assertEqual(study.sha(files[name]), expected)
        self.assertEqual(files["dispatch.html"], files["research/slot-v1/dispatch.html.txt"])
        self.assertEqual(files["dispatch.js"], files["research/worker-v1/dispatch.js.txt"])
        for name in study.clock.SHARED_UI:
            self.assertEqual(files[name], files["research/clock-v1/"+name+".txt"])
        self.assertNotIn("work", {Path(k).parts[0] for k in files})
        self.assertFalse(any(k.endswith((".onnx", ".pt", ".pth")) for k in files))
        with TemporaryDirectory() as d, self.assertRaises(ValueError):
            clock_replay.stage("mixed", Path(d).resolve(), slots=True, workers=True)
