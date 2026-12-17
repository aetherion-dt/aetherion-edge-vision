"""Synthetic and published half-hour runs. No device access."""
from copy import deepcopy
from unittest import TestCase
from unittest.mock import patch

from research import verify_endurance as study

MIN = study.PERIOD


def fixture(slot=1, skip=None):
    block, feeds, workers = study.CELLS[slot - 1]
    rows = []
    minutes = []
    for j in range(study.COUNT):
        cuts = [10 if j else 9] * 4
        minutes.append(dict(cuts=cuts, discards=[0] * 4))
        for step in range(100):
            # Ten six-second sections. Each contains 10 observations.
            segment = j * 10 + step // 10
            pts = (step % 10) * 500_000
            for channel in range(1, 5):
                if skip and skip(j + 1, channel):
                    continue
                pose = channel == 4
                at = j * MIN + step * 600_000 + channel * 10_000
                rows.append([channel, segment, pts, pts, at - 9000, at - 400,
                             at - 100, at, "new" if pose else "other",
                             int(pose), workers if pose else 1])
    return dict(slot=slot, block=block, feeds=feeds, workers=workers,
                chrome="123.0.0", rows=rows, samples=len(rows),
                hidden=0, wrong=0, stale=0, cleared=True, running=True,
                minutes=minutes, cuts=[299] * 4, discards=[0] * 4,
                assets=study.metrics.assets_for({1, 2, 3, 4})[0])


def tick(shown):
    return dict(capturedUS=shown-2000, completedUS=shown-100,
                receivedUS=shown-50, shownUS=shown)


class LongerTrials(TestCase):
    def test_measurement_menu_is_pinned_to_this_revision_only(self):
        metrics = study.metrics
        name = "navigation.js"
        data = study.read(study.TRACES)
        pinned = metrics.measured_source(data, name)
        self.assertEqual(pinned, metrics.ROOT / "research/worker-v1/navigation.js.txt")
        self.assertEqual(metrics.sha(pinned), data["sourceSHA256"][name])
        self.assertEqual(metrics.measured_source(dict(data, revision=None), name), metrics.ROOT/name)
        data["sourceSHA256"][name] = "0" * 64
        with self.assertRaises(ValueError):
            metrics.measured_source(data, name)

    def test_schedule_and_minutes_are_fixed(self):
        study.design()
        self.assertEqual([n for b, f, n in study.CELLS], [1, 2, 2, 1])
        for key in ("durationMS", "windowMS", "assignments"):
            plan = deepcopy(study.PLAN)
            if key == "assignments":
                plan[key][0]["workers"] = 2
            else:
                plan[key] -= 1
            with patch.object(study, "PLAN", plan), self.assertRaises(ValueError):
                study.design()

    def test_first_exact_last_and_inflight(self):
        rows = [tick(t) for t in (0, MIN-1, MIN, MIN+100, study.HORIZON-1)]
        copy = deepcopy(rows)
        result = study.partition(rows)
        self.assertEqual(copy, rows)
        self.assertEqual(len(result), 30)
        self.assertEqual(result[0], rows[:2])
        self.assertEqual(result[1], [tick(0), tick(100)])
        self.assertEqual(result[1][0]["capturedUS"], -2000)
        self.assertEqual(result[29], [tick(MIN-1)])
        for t in (-1, study.HORIZON, True, 1.5):
            with self.assertRaises(ValueError):
                study.partition([tick(t)])

    def test_wall_gaps_include_boundaries(self):
        rows = [tick(t) for t in (1200, 10000, MIN+4000, MIN+4020)]
        wall = study.wall(rows)
        self.assertEqual(wall["longestGapUS"], MIN-6000)
        self.assertEqual(wall["firstUS"], 1200)
        self.assertEqual(wall["lastMarginUS"], study.HORIZON - MIN - 4020)
        self.assertIsNone(study.wall(rows[:1])["longestGapUS"])

    def test_accounting_checks_each_channel(self):
        original = fixture()
        self.assertEqual(study.accounting(original), original["minutes"])
        row = original["minutes"][2]
        for key in ("cuts", "discards"):
            row[key][0] += 1
            with self.assertRaises(ValueError):
                study.accounting(original)
            row[key][0] -= 1
        original["minutes"].pop()
        with self.assertRaises(ValueError):
            study.accounting(original)

    def test_incomplete_minute_must_fail_pair(self):
        left = study.summarize(fixture(1), 1)
        right = study.summarize(fixture(2, lambda j, c: j == 23 or (j == 6 and c == 4)), 2)
        study.pair(left, right)
        self.assertEqual(right["minutes"][22]["missing"], [1, 2, 3, 4])
        self.assertEqual(right["minutes"][5]["missing"], [4])
        for result in (left, right):
            self.assertEqual(study.collect(result)["failed"], [6, 23])
            self.assertTrue(result["minutes"][22]["unpaired"])
        self.assertIsNone(study.collect(right)["allMinutes"]["visibleMean"])

    def test_one_minute_without_fresh_scores_blocks_sustained_verdict(self):
        runs = [fixture(i) for i in range(1, 5)]
        for row in runs[2]["rows"]:
            if row[0] == 4 and row[7] < MIN:
                row[8] = "building"
        header = dict(schema=1, revision=None, platform="darwin", arch="arm64",
                      sourceSHA256={p: study.metrics.sha(study.ROOT / p)
                                    for p in study.metrics.SOFTWARE | {study.DESIGN}})
        result = study.analyze(dict(**header, runs=runs))
        self.assertEqual(result["totals"]["1"]["metMinutes"], 60)
        self.assertTrue(result["totals"]["1"]["sustained"])
        self.assertEqual(result["totals"]["2"]["metMinutes"], 59)
        self.assertFalse(result["totals"]["2"]["sustained"])
        row = result["runs"][2]
        self.assertEqual(row["failed"], [1])
        self.assertEqual(row["lastMinusFirstPP"], 20.0)
        self.assertEqual(row["lastMinusFirstUpdates"], 0.0)
        self.assertEqual(row["minutes"][0]["baselineSlot"], 4)
        self.assertEqual(row["minutes"][0]["passed"], 14)
        self.assertEqual(row["minutes"][1]["passed"], 16)

    def test_missing_run_or_wrong_plan(self):
        header = dict(schema=1, revision=None, platform="darwin", arch="arm64", runs=[],
                      sourceSHA256={p: study.metrics.sha(study.ROOT / p)
                                    for p in study.metrics.SOFTWARE | {study.DESIGN}})
        with self.assertRaisesRegex(ValueError, "four long"):
            study.analyze(header)
        header["sourceSHA256"][study.DESIGN] = "0"*64
        with self.assertRaisesRegex(ValueError, "plan"):
            study.analyze(header)


class PublishedMinutes(TestCase):
    def test_rebuild_every_minute_without_a_browser(self):
        report = study.derive(study.TRACES)
        self.assertEqual(study.REPORT.read_bytes(), report)
        result = study.read(study.REPORT)
        runs = result["runs"]
        self.assertEqual([r["workers"] for r in runs], [1, 2, 2, 1])
        self.assertEqual(sum(len(r["minutes"]) for r in runs), 120)
        self.assertEqual(sum(m["required"] for r in runs for m in r["minutes"]), 1920)
        for r in runs:
            self.assertFalse(any(m.get("unpaired") for m in r["minutes"]))
            self.assertEqual(r["failed"], [m["minute"] for m in r["minutes"] if m["passed"] < 16])
            self.assertEqual(r["sustained"], not r["failed"])

    def test_published_digest_is_pinned_in_the_web_page(self):
        script = (study.ROOT / "worker-minutes.js").read_text(encoding="utf-8")
        self.assertEqual(script.count(study.metrics.sha(study.REPORT)), 1)
        self.assertIn("outputs/worker-endurance.json", script)

    def test_published_counters_cannot_change_silently(self):
        raw = study.read(study.TRACES)["runs"][0]
        raw["minutes"][14]["cuts"][3] += 1
        with self.assertRaisesRegex(ValueError, "Per-minute"):
            study.accounting(raw)
