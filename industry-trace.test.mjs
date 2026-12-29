import { test } from "node:test";
import assert from "node:assert/strict";
import { firstStop, recording, review, readGap } from "./industry-trace.mjs";

test("confirm only after a full dwell, retain the first stationary sample", () => {
  const r = recording("jam");
  assert.equal(review(r, 2.9).first, undefined);
  assert.deepEqual(review(r, 3).first, { time: 2.5, confirmed: 3, x: 0.6 });
  assert.deepEqual(
    review(r, 12).stops.map((s) => s.time),
    [2.5, 3.2, 3.9, 4.6],
  );
  assert.equal(review(r, 3).candidate, true);
});
test("no alarm for clear transfer or signal loss alone", () => {
  assert.equal(review(recording("clear"), 12).first, undefined);
  assert.equal(review(recording("jam"), 2).candidate, false);
  const r = review(recording("offline"), 12);
  assert.equal(r.first.time, 2.5);
  assert.equal(r.candidate, false);
});
test("no attribution for late, stale or superseded events", () => {
  const r = recording("jam");
  for (const log of [
    [{ time: 2, type: "timeout" }],
    [
      { time: 1, type: "request" },
      { time: 2.6, type: "timeout" },
    ],
    [
      { time: 0, type: "request" },
      { time: 1, type: "timeout" },
    ],
    [...r.log, { time: 2, type: "open" }],
  ])
    assert.equal(review({ ...r, log }, 12).candidate, false);
});
test("intermittent visibility and skipped frames break continuity", () => {
  const seq = [0, 0.1, 0.2, 0.3, 0.4, 0.5].map((time) => ({
    time,
    tracks: [1],
  }));
  assert.equal(firstStop(seq, 0).time, 0);
  assert.equal(
    firstStop(
      seq.filter((s) => s.time !== 0.2),
      0,
    ),
    null,
  );
  seq[2].tracks = [null];
  assert.equal(firstStop(seq, 0), null);
});
test("an earlier stop away from the gate invalidates a gate diagnosis", () => {
  const r = recording("jam");
  r.samples.forEach((s) => {
    s.tracks[1] = -1;
  });
  assert.equal(review(r, 12).candidate, false);
});
test("a missing or extra rail fails calibration", () => {
  const image = {
    width: 800,
    height: 450,
    data: new Uint8ClampedArray(800 * 450 * 4),
  };
  const rail = (y) => {
    for (let j = y - 2; j < y + 2; j++)
      for (let x = 300; x < 500; x++)
        image.data.set([229, 27, 130, 255], (j * 800 + x) * 4);
  };
  assert.equal(readGap(image), null);
  rail(215);
  assert.equal(readGap(image), null);
  rail(325);
  assert.deepEqual(readGap(image), { a: 215, b: 325, cm: 110 });
  rail(415);
  assert.equal(readGap(image), null);
});
