import test from "node:test";
import assert from "node:assert/strict";
import { readFileSync } from "node:fs";
import { compareMinutes, reversals, sensitivity } from "./crossings-core.mjs";

const { crossings } = JSON.parse(
  readFileSync(new URL("outputs/crossings.json", import.meta.url), "utf8"),
);

test("recording and displayed five-minute totals", () => {
  assert.equal(crossings.length, 60);
  assert.equal(
    crossings.reduce((a, b) => a + b),
    1908,
  );
  assert.deepEqual(compareMinutes(crossings, 48, true), {
    prior: 157,
    recent: 115,
    valid: 9,
    filled: -42,
    complete: null,
  });
  assert.equal(compareMinutes(crossings, 48).complete, 13);
});

test("sweep agrees with an independent sum and strict sign reversal", () => {
  const cases = [];
  for (let end = 9; end < 60; end++) {
    let before = 0,
      after = 0;
    for (let j = 0; j < 5; j++) {
      before += crossings[end - 5 - j];
      after += crossings[end - j];
    }
    if (after > before && after - crossings[end] < before) cases.push(end);
    assert.equal(compareMinutes(crossings, end, true).complete, null);
  }
  assert.equal(cases.length, 25);
  assert.deepEqual(reversals(crossings), cases);
});

test("zeros remain valid, ties do not reverse, missing values block comparisons", () => {
  const ten = Array(10).fill(0);
  assert.equal(compareMinutes(ten, 9).complete, 0);
  ten[9] = 4;
  assert.deepEqual(reversals(ten), []);
  ten[0] = null;
  assert.equal(compareMinutes(ten, 9).complete, null);
  assert.deepEqual(reversals(ten), []);
  assert.throws(() => compareMinutes(ten, 8));
  ten[3] = -1;
  assert.throws(() => compareMinutes(ten, 9));
});

test("all 510 position trials match direct subtraction without altering the recording", () => {
  const frozen = Object.freeze([...crossings]);
  let flips = 0;
  for (let end = 9; end < 60; end++) {
    const raw = compareMinutes(frozen, end).complete;
    const expected = [];
    for (let k = 0; k < 10; k++) {
      const masked = compareMinutes(frozen, end, true, k);
      const delta = raw + (k < 5 ? 1 : -1) * frozen[end - 9 + k];
      assert.equal(masked.filled, delta);
      assert.equal(masked.complete, null);
      expected.push(delta);
    }
    const count = expected.filter((d) => raw * d < 0).length;
    assert.deepEqual(sensitivity(frozen, end), {
      low: Math.min(...expected),
      high: Math.max(...expected),
      flips: count,
    });
    flips += count;
  }
  assert.equal(flips, 210);
  assert.deepEqual(sensitivity(frozen, 48), { low: -42, high: 54, flips: 5 });
});
test("position sweep excludes ties and requires a complete baseline", () => {
  const flat = Array(10).fill(3);
  assert.equal(sensitivity(flat, 9).flips, 0);
  for (const pos of [-1, 10, 2.5])
    assert.throws(() => compareMinutes(flat, 9, true, pos), RangeError);
  flat[1] = null;
  assert.equal(sensitivity(flat, 9), null);
});
