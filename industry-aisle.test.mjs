import test from "node:test";
import assert from "node:assert/strict";
import { compareAisle } from "./industry-aisle.mjs";

const base = Object.freeze({
  plannedCm: 200, observedCm: 110, bodyCm: 120, marginCm: 10, uncertaintyCm: 0,
});

test("both side margins count and the plan is only a reference", () => {
  assert.deepEqual(compareAisle(base), {
    state: "blocked", requiredCm: 140, lowerCm: 110, upperCm: 110,
    shortfallCm: 30, differenceCm: 90,
  });
});

for (const [observedCm, uncertaintyCm, state, shortfallCm] of [
  [140, 0, "fits", 0],
  [145, 5, "fits", 0],
  [135, 5, "uncertain", 10],
  [140, 2.5, "uncertain", 2.5],
  [134.5, 5, "blocked", 10.5],
  [210, 1, "fits", 0],
  [0, 0, "blocked", 140],
]) {
  test(`${observedCm} ± ${uncertaintyCm} cm: ${state}`, () => {
    assert.deepEqual(compareAisle({ ...base, observedCm, uncertaintyCm }), {
      state, requiredCm: 140, lowerCm: observedCm - uncertaintyCm,
      upperCm: observedCm + uncertaintyCm, shortfallCm, differenceCm: 200 - observedCm,
    });
  });
}

test("missing observation preserves only the independent requirement", () => {
  assert.deepEqual(compareAisle({ ...base, observedCm: null }), {
    state: "unknown", requiredCm: 140, lowerCm: null, upperCm: null,
    shortfallCm: null, differenceCm: null,
  });
});

test("reject missing, nonnumeric, negative and nonfinite inputs without coercion", () => {
  for (const key of Object.keys(base)) {
    for (const value of [null, undefined, "110", false, -1, NaN, Infinity]) {
      assert.equal(compareAisle({ ...base, [key]: value }).state, "unknown");
    }
  }
  for (const value of [null, undefined, {}, { ...base, bodyCm: 0 },
    { ...base, marginCm: Number.MAX_VALUE },
    { ...base, observedCm: Number.MAX_VALUE, uncertaintyCm: Number.MAX_VALUE }]) {
    assert.equal(compareAisle(value).state, "unknown");
  }
});
