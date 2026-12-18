"""Verify the paired warehouse tables from aggregate geometry, without detector weights."""
from __future__ import annotations

from hashlib import sha256
import json
from pathlib import Path
import shutil
import subprocess
from unittest import TestCase, skipUnless

from research import zoom_rules as rules, zoom_score as score

ROOT = Path(__file__).resolve().parent
OUT = ROOT / "outputs"


class WarehouseRecount(TestCase):
    @classmethod
    def setUpClass(cls):
        cls.data = json.loads((OUT / score.BASE).read_bytes())
        cls.results = json.loads((OUT / score.REPORT).read_bytes())

    def test_bundle(self):
        report = self.results
        self.assertNotIn("layoutTest", report)
        self.assertNotIn("layoutTest", self.data)
        self.assertEqual(report["runs"], 2)
        self.assertEqual(len(report["digest"]), 2)
        self.assertEqual(report["modelKeys"], ["scale", "segment"])
        self.assertEqual(report["population"]["bands"][:3], [2872, 1998, 2390])
        self.assertEqual([i["pairs"] for i in report["byScene"]], [285, 300, 285, 270])
        self.assertEqual(sum(v["empty"] for v in report["byScene"]), 98)
        self.assertEqual(report["population"]["pairs"], 1140)
        self.assertEqual(report["population"]["references"], 7260)
        gallery = (OUT / score.DEMO).read_bytes()
        self.assertEqual(report["demoSHA256"], sha256(gallery).hexdigest())
        self.assertEqual(len(report["timing"]), 2)
        for run in report["timing"]:
            self.assertEqual(len(run), 2)
            for model in run:
                for median, p95 in model.values():
                    self.assertTrue(0 <= median <= p95)
                for part in ("center", "residual", "motion"):
                    for i in range(2):
                        self.assertLessEqual(model["baseline"][i], model[part][i])
                        self.assertLessEqual(model[part][i], model["all"][i])
        ui = (ROOT / "zoom-study.js").read_text()
        self.assertIn(sha256((OUT / score.REPORT).read_bytes()).hexdigest(), ui)
        public = set(json.loads((ROOT / "public-files.json").read_bytes()))
        self.assertLessEqual({"zoom-study.js", "zoom-study.css", "zoom-study-copy.js",
                              "zoom-audit.js", "zoom-counts.js", "outputs/" + score.REPORT,
                              "outputs/" + score.BASE}, public)

    def test_python_recount(self):
        score.replay(OUT)

    @skipUnless(shutil.which("node"), "requires local Node.js")
    def test_javascript_recount(self):
        script = """
        const assert=require("node:assert/strict");
        const code = require("./zoom-counts.js");
        const data = require("./outputs/zoom-proposals.json");
        const report = require("./outputs/zoom-results.json");
        const checks = [];
        assert.equal(code.audit(data.rows,report,done=>checks.push(done)),80);
        assert.deepEqual(checks,Array.from({length:10},(_,i)=>(i+1)*8));
        report.population.pairs++;
        assert.throws(()=>code.audit(data.rows,report));
        """
        subprocess.run(["node", "-e", script], check=True, cwd=ROOT)

    def test_unexpected_samples(self):
        data = self.data
        bad = dict(data, rows=data["rows"][:-1])
        with self.assertRaises(ValueError):
            score.validate(bad)
        first = json.loads(json.dumps(data["rows"][0]))
        first[4][0][0][0] = "unverified"
        with self.assertRaises(ValueError):
            score.validate(dict(data, rows=[first] + data["rows"][1:]))

    def test_both_sides_and_paired_gains(self):
        report = self.results
        for teams in report["tables"].values():
            self.assertEqual(len(teams), 2)
            for group in teams:
                cases = [(group["overall"], report["population"])]
                cases.extend(zip(group["scenes"], report["byScene"], strict=True))
                for totals, pop in cases:
                    self.assertEqual(len(totals), 8)
                    self.assertEqual(totals[4][4:6], [0, 0])
                    for j, row in enumerate(totals):
                        self.assertEqual(len(row), 30)
                        self.assertTrue(all(type(v) is int and v >= 0 for v in row))
                        if j != rules.POLICIES.index("uniform"):
                            self.assertTrue(all(v % rules.N == 0 for v in row))
                        for i, n in enumerate(pop["bands"]):
                            start = 6*i
                            both, left, right, neither, gain, loss = row[start:start + 6]
                            self.assertEqual(both + left + right + neither, rules.N*n)
                            self.assertEqual(gain - loss, totals[4][start] - both)
                        for render in (0, 1):
                            hits = sum(row[k] + row[k+1+render] for k in (0, 6, 12))
                            self.assertEqual(hits + row[26+render], row[24+render])
                            self.assertLessEqual(row[28+render], row[26+render])
                for i, omit in enumerate(group["omit"]):
                    recompute = rules.empty()
                    for j, row in enumerate(group["scenes"]):
                        if j != i:
                            rules.add(recompute, row)
                    self.assertEqual(omit, rules.rate_diff(recompute))
