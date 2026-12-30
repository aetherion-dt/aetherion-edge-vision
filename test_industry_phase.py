"""Validate the shipped phase replay without requiring the source recordings."""

import json
import os
import shutil
import subprocess
import unittest
from pathlib import Path

ROOT = Path(__file__).resolve().parent
FILE = ROOT / "media/industry/phase.json"


class PhaseReplay(unittest.TestCase):
    @classmethod
    def setUpClass(cls):
        cls.data = json.loads(FILE.read_text(encoding="utf-8"))

    def test_episode_partition_and_folds(self):
        d = self.data
        self.assertEqual(d["excludedSample"], [10, 13, 14, 17])
        self.assertEqual(d["sampleTrain"], sorted(set(range(25)) - set(d["excludedSample"])))
        self.assertEqual([f["sample"] for f in d["cv"]["folds"]], d["sampleTrain"])
        self.assertEqual([e["sample"] for e in d["episodes"]], d["excludedSample"])
        self.assertEqual([len(e["rows"]) for e in d["episodes"]], [1147, 983, 1123, 890])
        self.assertEqual(d["cv"]["model"]["n"], 22988)
        self.assertEqual(d["heldOut"]["model"]["n"], 4024)

    def test_causal_inputs(self):
        d = self.data
        self.assertEqual(
            d["features"][:8],
            ["leftX", "leftY", "leftZ", "rightX", "rightY", "rightZ", "leftOpen", "rightOpen"],
        )
        self.assertEqual(d["lagRows"], 15)
        for e in d["episodes"]:
            self.assertEqual(len(e["rows"]), len(e["inputs"]))
            for i, x in enumerate(e["inputs"]):
                past = e["inputs"][max(i - 15, 0)]
                self.assertEqual(x[8:], [x[j] - past[j] for j in range(8)])

    def test_metrics(self):
        for result, parts in [
            (self.data["cv"], self.data["cv"]["folds"]),
            (self.data["heldOut"], self.data["episodes"]),
        ]:
            for key, column in [("model", 1), ("baseline", 4)]:
                total = [[0] * 3 for _ in range(3)]
                for part in parts:
                    matrix = part[key]["confusion"]
                    if "rows" in part:
                        actual = [[0] * 3 for _ in range(3)]
                        for row in part["rows"]:
                            if row[0] >= 0:
                                actual[row[0]][row[column]] += 1
                        self.assertEqual(matrix, actual)
                    for i in range(3):
                        for j in range(3):
                            total[i][j] += matrix[i][j]
                    recalls = [r[i] / sum(r) for i, r in enumerate(matrix) if sum(r)]
                    self.assertAlmostEqual(
                        part[key]["balancedAccuracy"], sum(recalls) / len(recalls), places=6
                    )
                self.assertEqual(result[key]["confusion"], total)
                pooled = sum(r[i] / sum(r) for i, r in enumerate(total)) / 3
                self.assertAlmostEqual(result[key]["balancedAccuracy"], pooled, places=6)
        # No labelled sort phase in this attempt, despite 89 sort predictions.
        self.assertEqual(
            self.data["episodes"][2]["model"]["confusion"], [[738, 33, 0], [0, 249, 89], [0, 0, 0]]
        )

    @unittest.skipUnless(shutil.which("node"), "Node.js required for JS parity")
    def test_js_replay(self):
        subprocess.run(
            [
                "node",
                "-e",
                """
const d = require('./media/industry/phase.json');
const assert = require('node:assert/strict');
for (const episode of d.episodes) {
  episode.inputs.forEach((x, i) => {
    const sums = [0, 0, 0];
    for (const tree of d.model.trees) {
      let node = tree[0];
      while (node.length === 4) {
        const [feature, threshold, left, right] = node;
        assert(feature >= 0 && feature < 16);
        node = tree[x[feature] <= threshold ? left : right];
      }
      node.forEach((v, j) => { sums[j] += v; });
    }
    const scores = sums.map(v => v / d.model.trees.length);
    const [first, second] = [...scores].sort((a, b) => b-a);
    const [, prediction, score, margin] = episode.rows[i];
    assert.equal(scores.indexOf(first), prediction);
    assert(Math.abs(first-score) <= 0.00000501);
    assert(Math.abs(first-second-margin) <= 0.00000501);
  });
}
""",
            ],
            cwd=ROOT,
            check=True,
        )

    @unittest.skipUnless(os.environ.get("PHASE_DATA"), "Optional training data")
    def test_source_rebuild_and_feature_prefix(self):
        import numpy as np
        import pyarrow.parquet as pq

        from research.industry_phase import STATE, build, features

        root = Path(os.environ["PHASE_DATA"])
        self.assertEqual(json.loads(json.dumps(build(root / "sample", root / "cable"))), self.data)
        file = root / "cable/data/chunk-000/file-002.parquet"
        table = pq.read_table(file, columns=list(STATE))
        for length in (1, 15, 16, 625):
            prefix = features(*(np.array(table[key][:length].to_pylist()) for key in STATE))
            self.assertEqual(prefix.tolist(), self.data["episodes"][2]["inputs"][:length])
