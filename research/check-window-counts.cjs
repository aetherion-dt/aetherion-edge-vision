// Compare the live union calculation with the endpoint sweep used by the recorded panel.
const assert = require("node:assert/strict");
const lab = require("../slot-order.js");
const reference = require("../outputs/slot-windows.json");
const trace = require("./slot-runs.json");
assert.deepEqual(reference.durationsMS, lab.sizes);
assert.equal(lab.sliceSize("250"), 250);
for (const n of [undefined, 0, "9999", "bad", -1])
  assert.equal(lab.sliceSize(n), 1000);
assert.throws(() => lab.counts([], 1, 999), RangeError);
let combinations = 0;
for (const run of trace.runs) {
  const record = reference.runs[run.slot - 1];
  assert.equal(record.slot, run.slot);
  for (const [key, col] of [
    ["playhead", 2],
    ["frame", 3],
  ]) {
    const rows = run.rows.map((a) => ({
      channel: a[0],
      segment: a[1],
      media: a[col] / 1e6,
    }));
    for (const channel of [1, 2, 3]) {
      const results = lab.sizes.map((size) => lab.counts(rows, channel, size));
      assert.deepEqual(results, record[key][channel - 1]);
      combinations += results.length;
    }
  }
}
assert.equal(combinations, 480);
// All possible start intervals have integer 125 ms endpoints in this fixture.
// Test the interior of each interval without using either production algorithm.
for (let bits = 0; bits < 1024; bits++) {
  const times = Array.from({ length: 10 }, (_, i) => i).filter(
    (i) => bits & (1 << i),
  );
  const rows = times.map((x) => ({ channel: 3, segment: 1, media: x / 8 }));
  const copy = rows.map((r) => ({ ...r, segment: 2 }));
  for (const size of lab.sizes) {
    const width = size / 125;
    const span = Math.max(0, times.at(-1) - times[0] - width || 0);
    const hits = Array.from({ length: span }, (_, i) => times[0] + 0.5 + i).map(
      (t) => times.filter((x) => x > t && x < t + width).length,
    );
    assert.deepEqual(
      lab.counts([...rows, ...copy, ...copy], 3, size),
      [
        span,
        hits.filter((n) => n > 0).length,
        hits.filter((n) => n > 1).length,
      ].map((n) => n * 3 * 125000),
    );
  }
}
console.log(
  "Live and recorded algorithms agree on 480 combinations and 5,120 time grids",
);
