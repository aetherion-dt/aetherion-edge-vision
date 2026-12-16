// Generated rectangles only. No image, detector, network or human input.
"use strict";
const assert = require("node:assert/strict");
const { measure, count, modes, fields } = require("./second-links.cjs");
const reg = (x = 100, p = 0.9) => [p, x, 110, x + 50, 210];
function check() {
  assert.equal(modes.length, 5);
  assert.equal(fields.length, 6);
  const still = Array.from({ length: 6 }, () => [reg(), reg(300)]);
  const sample = {
    frames: still,
    checks: [
      [0, 0],
      [1, 1],
    ],
    verified: [0, 1],
  };
  const retained = [2, 2, 2, 0, 0, 0],
    unresolved = [2, 2, 0, 0, 2, 0];
  const before = JSON.stringify(sample);
  const all = measure(sample);
  assert.equal(JSON.stringify(sample), before);
  assert.deepEqual(
    all[0],
    modes.map(() => retained),
  );
  assert.deepEqual(all[1], [unresolved, ...modes.slice(1).map(() => retained)]);
  assert.deepEqual(all[2], all[1]);
  assert.deepEqual(all[3], [
    unresolved,
    unresolved,
    unresolved,
    retained,
    retained,
  ]);
  assert.deepEqual(
    all[4],
    modes.map(() => unresolved),
  );
  const none = measure({
    frames: [[], [], [], [], [], []],
    checks: [],
    verified: [],
  });
  assert(none.flat(2).every((x) => x === 0));
  const low = Array.from({ length: 6 }, (_, j) => [
    reg(100, j && j < 5 ? 0.2 : 0.75),
  ]);
  assert.deepEqual(
    measure({ frames: low, checks: [[0, 0]], verified: [0] })[0].map(
      (x) => x[2],
    ),
    [0, 1, 1, 1, 1],
  );
  const partial = measure({
    ...sample,
    checks: [
      [0, 0],
      [null, 1],
      [1, null],
    ],
  });
  assert.deepEqual(partial[0][1], [3, 1, 1, 0, 0, 0]);
  assert.deepEqual(
    measure({
      ...sample,
      checks: [
        [0, 1],
        [1, 0],
      ],
    })[0][2],
    [2, 2, 0, 2, 0, 0],
  );
  assert.deepEqual(
    measure({ ...sample, checks: [[0, 1]], verified: [1] })[0][2],
    [1, 1, 0, 0, 1, 0],
  );
  const forward = new Map([
    [0, 0],
    [1, 2],
  ]);
  assert.deepEqual(
    count(
      [
        [0, 0],
        [1, 1],
      ],
      [0, 1, 2],
      forward,
      new Map([
        [0, 0],
        [2, 0],
      ]),
    ),
    [2, 2, 1, 0, 1, 1],
  );
  assert.deepEqual(
    count(
      [
        [0, 0],
        [1, 1],
      ],
      [0, 1, 2],
      forward,
      new Map(),
    ),
    [2, 2, 0, 0, 2, 2],
  );
  assert.throws(() =>
    measure({
      ...sample,
      checks: [
        [0, 0],
        [1, 0],
      ],
    }),
  );
  assert.throws(() => measure({ ...sample, verified: [0, 0, 1] }));
  assert.throws(() => measure({ ...sample, frames: still.slice(1) }));
  assert.throws(() =>
    measure({ ...sample, frames: [[reg(NaN)], ...still.slice(1)] }),
  );
  assert.throws(() => measure({ ...sample, checks: [[0, 2]] }));
  assert.throws(() =>
    measure({
      ...sample,
      frames: [[reg(100, 0.34), reg(300)], ...still.slice(1)],
    }),
  );
  console.log(
    "Five policies, five gaps, resets, absent endpoints, conflicts, reverse checks and invalid windows verified",
  );
}
if (require.main === module) check();
