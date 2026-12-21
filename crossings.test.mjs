import test from "node:test";
import assert from "node:assert/strict";
import { readFileSync } from "node:fs";
import {
  compareMinutes,
  reversals,
  sensitivity,
  explainChange,
} from "./crossings-core.mjs";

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

test("minute pairs explain the recorded change and zero-fill error for every window", () => {
  for (let i = 9; i < crossings.length; i++) {
    const base = compareMinutes(crossings, i);
    for (const hidden of [null, 0, 1, 2, 3, 4, 5, 6, 7, 8, 9]) {
      const { pairs, effect } = explainChange(crossings, i, hidden);
      const trial = compareMinutes(crossings, i, hidden !== null, hidden ?? 9);
      assert.equal(
        pairs.reduce((a, p) => a + p.recorded, 0),
        base.complete,
      );
      assert.equal(
        pairs.reduce((a, p) => a + p.filled, 0),
        trial.filled,
      );
      assert.equal(effect, trial.filled - base.complete);
      assert.equal(
        pairs.filter((p) => p.affected).length,
        hidden === null ? 0 : 1,
      );
    }
  }
});

test("the simulated error is distinct from the largest recorded change", () => {
  const { pairs, largest, effect } = explainChange(crossings, 48, 9);
  assert.deepEqual(
    pairs.map((p) => p.recorded),
    [-13, 1, 5, -10, 30],
  );
  assert.equal(largest, 30);
  assert.equal(effect, -55);
  assert.equal(pairs[4].filled, -25);
  assert.equal(explainChange(crossings, 48, 0).effect, 41);
  assert.equal(explainChange(Array(10).fill(null), 9), null);
  assert.throws(() => explainChange(crossings, 48, 10), RangeError);
});
