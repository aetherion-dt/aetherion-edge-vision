import test from "node:test";
import assert from "node:assert/strict";
import { readFileSync } from "node:fs";
import { runInNewContext } from "node:vm";
const summary = runInNewContext(
  readFileSync(new URL("device-bench.js", import.meta.url), "utf8") +
    "\nsummarizeProbe",
);
test("quick runs preserve archived quantiles but have no full tail observation", () => {
  const data = JSON.parse(
    readFileSync(new URL("outputs/watch-device.json", import.meta.url)),
  );
  for (const run of Object.values(data.runs))
    for (const r of run.rows) {
      const out = summary(r.ms);
      assert.equal(out.p50, r.p50);
      assert.equal(out.p95, r.p95);
      assert.equal(out.max, out.p95);
      assert.equal(out.tailCount, 0);
      assert.equal(out.tailMean, null);
    }
});
test("nearest-rank threshold excludes the last six observations from the first 95 percent", () => {
  const values = Array.from({ length: 120 }, (_, i) => 120 - i);
  const out = summary(values);
  assert.equal(out.p50, 60);
  assert.equal(out.p95, 114);
  assert.equal(out.tailMean, 117.5);
  assert.equal(out.tailCount, 6);
  assert.equal(values[0], 120);
  assert.equal(summary(Array(120).fill(0)).tailMean, 0);
});
test("reject incomplete or invalid measurements", () => {
  for (const n of [0, 11, 13, 119, 121])
    assert.throws(() => summary(Array(n).fill(1)));
  for (const v of [null, -1, Infinity, NaN, 90000])
    assert.throws(() => summary([...Array(11).fill(1), v]));
});
