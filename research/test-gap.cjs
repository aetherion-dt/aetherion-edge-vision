const assert = require("node:assert/strict"),
  { gapTracks } = require("../gap.js"),
  head = require("../gap-head.json");
const summary = require("../gap-summary.json");
assert.deepEqual(summary, require("./gap_results.json").summary);
assert.equal(head.onnx, require("../outputs/locked.json").hashes.gap);
const track = gapTracks(head);
function tick(t, id = 1, state = "observe") {
  const b = {
    id,
    state,
    points: Array.from({ length: 17 }, (_, i) => [100 + i, 30 + i * 10, 0.9]),
  };
  track([b], t);
  return b.tcn;
}
for (const t of [0, 0.05, 0.1, 0.2, 0.3]) assert.equal(tick(t), undefined);
assert(Number.isFinite(tick(0.4)));
assert.equal(tick(0.45, 2), undefined);
assert.equal(tick(0.5, 1, "hold"), undefined);
assert.equal(tick(0.6), undefined);
tick(0.8);
assert(Number.isFinite(tick(1)));
assert.equal(tick(1.65), undefined);
assert.equal(tick(0.1), undefined);
