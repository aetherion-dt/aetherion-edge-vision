"""Reproduce the offline number comparison with the page's own reducer."""
import subprocess
import unittest
from pathlib import Path


class MotionStudy(unittest.TestCase):
    def test_common_pairs_and_number_order(self):
        subprocess.run(["node", "-e", """
const assert = require("node:assert/strict");
const data = require("./research/motion-counts.json");
const study = require("./motion.js");
for (const [model, totals] of [["RT-DETRv4-S", [27,32,39,110]], ["YOLO26s", [17,18,19,110]]]) {
  const { steps, rows, a, b, n, total } = study(data, model);
  assert.deepEqual(steps, [[183,14,14],[184,22,14],[185,27,14],[186,33,14],[187,37,14]]);
  assert.deepEqual([a,b,n,total], totals);
  assert.equal(rows.length, 6);
  if (model === "RT-DETRv4-S")
    assert.deepEqual(rows.filter(r => r.b < r.a).map(r => [r.view,r.start,r.a,r.b,r.n]), [["24",140,3,2,5]]);
  else assert.equal(rows.filter(r => !r.n).length, 2);
}
const boxes = data.illustration.trace.boxes;
const pair = study.inspectPair(boxes,8);
assert.equal(pair.a,0);
assert.equal(pair.b.toFixed(2),'0.85');
assert.equal(pair.score.toFixed(2),'0.68');
for(let n=2;n<boxes.length;n++){
  const {a,b,score,predicted}=study.inspectPair(boxes,n);
  assert(a>=0 && a<=1 && b>=0 && b<=1 && score>.16);
  const copy=boxes.slice(0,n).concat([[0,0,1,1]]);
  assert.deepEqual(study.inspectPair(copy,n).predicted,predicted);
}
for (const n of [0,1,21,NaN]) assert.throws(()=>study.inspectPair(boxes,n),RangeError);
data.illustration.distinct_local_numbers[0].bands = 4;
assert.throws(() => study(data,"YOLO26s"), /Ambiguous/);
"""], cwd=Path(__file__).resolve().parent, check=True)
