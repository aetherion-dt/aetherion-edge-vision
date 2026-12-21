import test from "node:test";
import assert from "node:assert/strict";
import { readFileSync } from "node:fs";
import { compareMinutes, reversals } from "./crossings-core.mjs";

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
