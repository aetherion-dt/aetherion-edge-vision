"""Timing calculations on synthetic clock rows. Never substitutes for a browser run."""

import gzip
import json
from pathlib import Path
from random import Random
from tempfile import TemporaryDirectory
import unittest

from research import summarize_cadence as c


def sample(media, kind="building", **changes):
    row = dict(
        channel=4, media=media, captured=10, completed=19, received=20, shown=21, compute=9,
        provider="WASM", policy="round", kind=kind, loop=0, eligible=int(kind in {"building", "new", "reused"}),
        held=int(kind == "occluded"), sparse=int(kind == "sparse"), fresh=int(kind == "new"),
        reused=int(kind == "reused"), domScore=int(kind in {"new", "reused"}), domLabel=1, pressure=0, limited=0,
    )
    row.update(changes)
    return row


def single_channel_fixture():
    job = next(x for x in c.designed_jobs("matrix") if x["layout"] == "one" and x["policy"] == "round")
    rows = [sample(0.0), sample(0.2, captured=211, completed=220, received=221, shown=222)]
    return dict(task=job, fields=c.FIELDS, config=[["off"]] * 3 + [["forward", "multi", 1, True, True]],
                rows=[[row[k] for k in c.FIELDS] for row in rows],
                erased=True, hidden=0, stopped=False, blocked=0, unexpected=0, pageErrors=0,
                thermal=[None] * 3, labels=["WASM"], validProvider=True, graphCount=1,
                cuts=[0] * 4, discard=[0] * 4)


class TimingTests(unittest.TestCase):
    def test_balance(self):
        reg = c.designed_jobs("regression")
        jobs = c.designed_jobs("matrix")
        long = c.designed_jobs("soak")
        self.assertEqual((len(reg), len(jobs), len(long)), (10, 48, 4))
        self.assertEqual([j["provider"] for j in long], ["WASM", "WebGPU", "WebGPU", "WASM"])
        self.assertEqual(sum(j["seconds"] for j in reg + jobs + long), 11550)
        order = {}
        for provider in ("WASM", "WebGPU"):
            batch = [(j["layout"], j["policy"]) for j in jobs if j["provider"] == provider]
            self.assertEqual(batch[:12], batch[12:][::-1])
            self.assertEqual(len(set(batch)), 12)
            order[provider] = batch[:12]
        self.assertEqual(order["WASM"], order["WebGPU"][::-1])

    def test_counterbalanced_followup_and_truncated_loops(self):
        jobs = c.designed_jobs("crossover")
        self.assertEqual(len(jobs), 8)
        for provider in ("WASM", "WebGPU"):
            a = [j["layout"] for j in jobs if j["provider"] == provider]
            self.assertEqual(set(a), {"dual", "swapped"})
            self.assertEqual(a[2:], a[:2][::-1])
        self.assertEqual(c.PLAN["inputs"]["dual"][2:], c.CROSS["clips"][2:][::-1])
        rows = [sample(2, "new"), sample(.03, loop=1), sample(.2, "new"), sample(.4, "new"),
                sample(.07, loop=1), sample(.2), sample(.05, loop=1), sample(.36, "new")]
        report = c.complete_loops(rows)
        self.assertEqual(report["complete"], 2)
        self.assertEqual(report["withoutFresh"], 1)
        self.assertEqual(report["firstNewMS"]["p50"], 170)
        with self.assertRaisesRegex(ValueError, "separate"):
            c.summarize(Path(), ("matrix", "crossover"))

    def test_single_count_and_two_denominators(self):
        rows = [
            sample(0, "building"), sample(.25, "new", reused=1, held=1),
            sample(.5, "reused"), sample(.6, "occluded"), sample(.8, "empty"),
            sample(1.6, "sparse", eligible=1),
        ]
        m = c.channel_stats(rows, True, 2)["motion"]
        self.assertEqual((m["eligible"], m["visible"], m["fresh"], m["reused"]), (4, 2, 1, 1))
        self.assertEqual((m["sparse"], m["held"], m["empty"], m["unclear"]), (1, 2, 1, 1))
        self.assertEqual((m["visiblePerEligible"], m["freshHz"], m["noScore"]), (.5, .5, 4))
        self.assertEqual(m["missingShare"], .666667)
        self.assertIsNone(c.motion([sample(0, "empty")], 1)["visiblePerEligible"])

    def test_media_clock_and_loop(self):
        rows = [sample(0), sample(.55), sample(.01, loop=1), sample(.61, "sparse")]
        data = c.channel_stats(rows, True, 10)
        self.assertEqual(data["nGaps"], 2)
        self.assertEqual(data["over550"], 1)
        self.assertEqual(data["gapMS"], dict(p50=550, p95=600, max=600))
        self.assertEqual(c.quantiles(range(1, 21))["p95"], 19)
        self.assertIsNone(c.quantiles([])["p95"])
        with self.assertRaisesRegex(ValueError, "rewind"):
            c.channel_stats([sample(.5), sample(.1)], True, 1)
        with self.assertRaisesRegex(ValueError, "loop"):
            c.channel_stats([sample(.1, "new", loop=1)], True, 1)
        with self.assertRaisesRegex(ValueError, "Continuity"):
            c.channel_stats([sample(0), sample(.551)], True, 1)
        with self.assertRaisesRegex(ValueError, "disagreement"):
            c.channel_stats([sample(0, "new", domScore=0)], True, 1)

    def test_minute_bins_and_elapsed_preview(self):
        rows = [sample(0, shown=7999), sample(.2, "new", shown=8000),
                sample(.5, "new", shown=60000), sample(.1, loop=1, shown=60040)]
        self.assertEqual(c.preview(rows), [[7999, "building", 0]])
        bins = c.history(rows)
        self.assertEqual([x["gapP95"] for x in bins], [200, None])
        self.assertEqual([x["fresh"] for x in bins], [1, 1])

    def test_each_limit_and_each_channel(self):
        a = dict(channel=4, gapMS={"p95": 500}, motion=dict(eligible=20, visible=17, freshHz=1.5))
        b = dict(channel=2, gapMS={"p95": 1500})
        self.assertTrue(c.gate([a, b])["passed"])
        a["gapMS"]["p95"] = 500.01
        a["motion"].update(eligible=21, freshHz=1.49)
        b["gapMS"]["p95"] = None
        self.assertEqual(c.gate([a, b], False)["missed"],
                         ["provider", "gap-4", "coverage-4", "new-4", "gap-2"])
        a["motion"].update(eligible=0, visible=0)
        self.assertFalse(c.gate([a])["passed"])
        with self.assertRaises(ValueError):
            c.gate([b])

    def test_opportunity_weights_duration_and_excludes_resets(self):
        self.assertEqual(c.interval_coverage([[0, 1, 2, 3], [0, 4]], 1, 1), (.4, 5))
        self.assertEqual(c.interval_coverage([[0, 1, 2, 3]], 1, 2), (0, 2))
        self.assertEqual(c.interval_coverage([[0, .5, 1, 1.5, 2]], 1, 2), (1, 1))
        self.assertEqual(c.interval_coverage([[0], [0, 2]], 2, 1), (None, 0))
        rows = [sample(0), sample(.5), sample(1.5), sample(0, loop=1), sample(.7)]
        self.assertEqual(c.windows(rows)[2]["startSpanMS"], 500)
        with self.assertRaises(ValueError):
            c.interval_coverage([[2, 1]], 1, 1)

    def test_exact_union_vs_independent_grid(self):
        # Integer sample times imply a constant count inside each open unit interval.
        rng = Random(531)
        for _ in range(80):
            segments = [sorted(rng.sample(range(30), rng.randint(2, 12))) for _ in range(4)]
            for length in (1, 5, 9, 16, 27):
                for k in (1, 2):
                    hits = [sum(i + .5 <= time <= i + .5 + length for time in part) >= k
                            for part in segments for i in range(part[0], part[-1] - length)]
                    self.assertEqual(c.interval_coverage(segments, length, k),
                                     (c.fraction(sum(hits), len(hits)), len(hits)))

    def test_fallback_and_invalid_trials(self):
        d = single_channel_fixture()
        self.assertTrue(c.summarize_run(d, d["task"], "matrix")["validProvider"])
        d.update(labels=["WebGPU"], validProvider=False)
        for r in d["rows"]:
            r[c.FIELDS.index("provider")] = "WebGPU"
        self.assertFalse(c.summarize_run(d, d["task"], "matrix")["validProvider"])
        for change in [dict(hidden=1), dict(blocked=1), dict(pageErrors=1), dict(unexpected=1),
                       dict(erased=False), dict(stopped=True), dict(fields=[]), dict(validProvider=True),
                       dict(labels=[]), dict(cuts=[0, 0, 0, 2]), dict(graphCount=5)]:
            with self.subTest(change=change), self.assertRaises(ValueError):
                c.summarize_run(dict(d, **change), d["task"], "matrix")
        d["rows"][1][c.FIELDS.index("captured")] = 19
        with self.assertRaisesRegex(ValueError, "in flight"):
            c.summarize_run(d, d["task"], "matrix")

    def test_manifest_integrity(self):
        with TemporaryDirectory() as root:
            path = Path(root) / "regression"
            path.mkdir()
            hub = c.measured_sources("regression")
            case = dict(revision="0" * 40, suite="regression", jobs=c.designed_jobs("regression"),
                        sources={file: c.sha(c.ROOT / file) for file in hub})
            manifest = path / "manifest.json"
            manifest.write_text(json.dumps(case))
            with self.assertRaisesRegex(ValueError, "Incomplete"):
                c.summarize(path.parent, ["regression"])
            for i in range(10):
                with gzip.open(path / f"{i+1:02d}.json.gz", "wt") as stream:
                    json.dump(dict(single_channel_fixture(), hardware=None, chrome="test"), stream)
            with self.assertRaisesRegex(ValueError, "configuration"):
                c.summarize(path.parent, ["regression"])
            for key in ("media/forward.mp4", "dispatch.js", "gap-head.json"):
                with self.subTest(key=key):
                    with self.assertRaisesRegex(ValueError, "Measured file changed"):
                        c.verify_sources({"sources": {**case["sources"], key: "changed"}},
                                         "regression", c.ROOT)
            with self.assertRaisesRegex(ValueError, "source list"):
                c.verify_sources({"sources": {**case["sources"], "../extra": "injected"}},
                                 "regression", c.ROOT)
            with self.assertRaisesRegex(ValueError, "source list"):
                c.verify_sources(case, "crossover", c.ROOT)
            case["sources"]["research/cadence-plan.json"] = "changed"
            manifest.write_text(json.dumps(case))
            with self.assertRaisesRegex(ValueError, "Plan hash"):
                c.summarize(path.parent, ["regression"])


if __name__ == "__main__":
    unittest.main()
