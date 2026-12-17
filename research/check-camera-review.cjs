// Offline metadata and rule checks. No model downloads or personal inputs.
"use strict";
const assert = require("node:assert/strict"),
  fs = require("node:fs"),
  crypto = require("node:crypto"),
  path = require("node:path");
const R = require("../camera-review.js");
const allow = new Set(require("../public-files.json"));
global.window = {};
require("../camera-clips.js");
require("../camera-copy.js");
const clips = window.cameraClips;
const start = (opts) => R.start(clips, new URLSearchParams(opts));
let combinations = 0;
assert.equal(new Set(clips.map((x) => x.key)).size, 42);
for (const c of clips) {
  assert.match(c.credit, /CC BY|CC0|Public domain|Commons PD/);
  assert.equal(c.title.length, 3);
  assert(
    c.title[0].length &&
      !/[가-힣]/.test(c.title[0] + c.title[2]) &&
      /[가-힣]/.test(c.title[1]),
  );
  for (const name of [c.path, c.poster]) {
    const file = path.resolve(__dirname, "..", name);
    assert(
      allow.has(name) &&
        fs.realpathSync(file) === file &&
        fs.statSync(file).size > 0,
      name,
    );
  }
  const raw = fs.readFileSync(path.resolve(__dirname, "..", c.path));
  assert.equal(raw.length, c.bytes, c.key);
  assert.equal(
    crypto.createHash("sha256").update(raw).digest("hex"),
    c.sha,
    c.key,
  );
  for (const task of c.tasks) {
    for (const model of R.families[task].modes) {
      const state = start({
        model,
        clip: c.key,
        at: "0.199",
        engine: "webgpu",
        paint: "skeleton",
      });
      assert.equal(state.clip, c.key);
      assert.equal(state.model, model);
      assert.equal(state.paint, task === "pose" ? "skeleton" : "overlay");
      const roundTrip = new URL(
        R.link(state, "ja", state.at),
        "http://127.0.0.1/",
      );
      assert.deepEqual(start(roundTrip.searchParams), state);
      combinations++;
    }
  }
}
for (const [key, values] of Object.entries(window.cameraWords)) {
  assert.equal(values.length, 3, key);
  const tokens = (v) => [...v.matchAll(/\{\w+\}/g)].map((x) => x[0]).sort();
  for (const t of values) assert.deepEqual(tokens(t), tokens(values[0]), key);
}
assert(
  !R.link(
    start({ model: "invalid", clip: "../personal", at: "NaN", cx: "Infinity" }),
    "en",
  ).includes("personal"),
);
assert.equal(
  start({ model: "fire", pair: 1, clip: "hall", tiles: "two", zoom: 3 }).zoom,
  1,
);
assert.equal(start({ model: "ppe", pair: 1, tiles: "grid" }).grid, "full");
assert.equal(
  start({ model: "multi", inspect: 1, clip: "slab", at: "990" }).at,
  10.026,
);
assert.equal(R.cadence([0, 100, 200, 1000]), 3);
assert.equal(R.cadence([100]), null);
function pose(flat, score = 0.9) {
  const points = Array.from({ length: 17 }, () => [30, 30, 1]);
  for (const i of [5, 6]) points[i] = flat ? [25, 59, score] : [65, 24, score];
  for (const i of [11, 12]) points[i] = flat ? [82, 60, 1] : [65, 40, 1];
  return { x: 10, y: 10, r: 110, d: 80, p: 0.81, points };
}
const config = start({ model: "multi", pair: "1", clip: "hall" });
const frame = (tick, boxes, t) =>
  tick(
    { rows: boxes.map((box) => ({ boxes: box ? [box] : [] })) },
    t,
    [0, 0, 160, 120],
  );
const tick = R.evaluator(config);
frame(tick, [pose(false), pose(false)], 0);
for (const t of [0.43, 0.62]) {
  const rows = frame(tick, [pose(true), pose(true, 0.2)], t).rows;
  assert.equal(rows[0].flat, 1);
  assert.equal(rows[0].falls, 0);
  assert.equal(rows[1].flat, 0);
  assert.equal(rows[1].hold, 1);
}
const found = frame(tick, [pose(true), pose(true)], 0.82);
assert.equal(found.rows[0].falls, 1);
assert.equal(found.rows[1].falls, 0);
assert.equal(R.markers(found).counts[0].signal, 1);
for (const t of [1.54, 2.021, 0.33]) {
  const no = frame(tick, [pose(true), null], t).rows;
  assert.equal(no[0].falls, 0);
  assert.equal(no[1].boxes.length, 0);
}
const a = pose(true);
a.support = 3;
const b = pose(true);
b.support = 2;
const check = tick(
  {
    rows: [
      { boxes: [a], summary: {} },
      { boxes: [b], summary: {} },
    ],
  },
  3,
  [0, 0, 160, 120],
);
assert.equal(check.rows[0].stable, 1);
assert.equal(check.rows[1].hold, 1);
assert.equal(check.rows[0].falls, 0);
console.log(
  clips.length,
  "verified video hashes,",
  combinations,
  "valid routes, localization, hold and temporal rules passed",
);
