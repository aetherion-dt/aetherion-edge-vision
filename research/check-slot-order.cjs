// node research/check-slot-order.cjs
const assert = require("node:assert/strict");
const slots = require("../slot-order.js");
const plan = require("./slot-plan.json");
assert.deepEqual(slots.cycle, plan.reserve);
const ready = Array.from({ length: 4 }, (_, i) => ({ i, ready: true }));
const s = slots.scheduler();
const picks = (n) => Array.from({ length: n }, () => s.pick(ready).i + 1);
assert.deepEqual(picks(16), [...plan.reserve, ...plan.reserve]);
for (let mask = 0; mask < 16; mask++) {
  const chooser = slots.scheduler();
  const selected = ready.map((r) => ({ ...r, ready: !!(mask & (1 << r.i)) }));
  if (!mask) {
    assert.equal(chooser.pick(selected), null);
    assert.equal(chooser.pick(ready).i, 3);
    continue;
  }
  const targets = plan.reserve.filter((c) => selected[c - 1].ready);
  for (const c of targets.concat(targets))
    assert.equal(chooser.pick(selected).i, c - 1);
}
const series = (segment, ...times) =>
  times.map((media) => ({ segment, media, channel: 2 }));
const motion = (kind, eligible) => ({ channel: 4, kind, eligible });
const test = (feed, span, hit, eligible = 0, shown = 0) =>
  assert.deepEqual(slots.statistics(feed), { span, hit, eligible, shown });
test([], 0, 0);
test(series(0, 0, 0, 0, 1, 1), 0, 0);
test(series(0, 0, 0.5, 1, 1.5, 2, 2.5), 1.5, 1.5);
test(series(0, 0, 1, 2, 3), 2, 0);
test(series(0, 0, 1, 1, 2, 3), 2, 0);
test(series(0, 0, 0.5, 1, 1.5, 0, 0.5, 1, 1.5), 1, 1);
test(
  [
    ...series(1, 0, 0.75, 1.5, 2.25),
    ...series(2, 0, 1, 2),
    motion("new", true),
    motion("reused", true),
    motion("empty", false),
    motion("building", true),
  ],
  2.25,
  0.25,
  3,
  2,
);
// Compare against a separate count on exact subinterval midpoints.
for (let mask = 0; mask < 4096; mask++) {
  const values = Array.from({ length: 12 }, (_, i) => i).filter(
    (i) => mask & (1 << i),
  );
  const span = Math.max(0, values.at(-1) - values[0] - 4 || 0);
  const hits = Array.from(
    { length: span },
    (_, i) => values[0] + i + 0.5,
  ).filter(
    (start) => values.filter((v) => v > start && v < start + 4).length >= 2,
  );
  test(series(0, ...values.map((v) => v / 4)), span / 4, hits.length / 4);
}
console.log("All 16 ready sets and 4,096 exact coverage cases passed");
