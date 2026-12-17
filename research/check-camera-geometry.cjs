"use strict";
// Hand-constructed controls only. See crop-stability-plan.json for cutoffs.
const G = require("../camera-geometry.js"),
  assert = require("node:assert/strict");
const plan = require("./crop-stability-plan.json");
const { region, rgb, shifts, grid, stability, visible, agree } = G;
const camera = [960, 540],
  area = plan.area;
assert.deepEqual(shifts, plan.shifts);
assert.deepEqual(plan.torso, G.torso);
assert.deepEqual(region(...camera), plan.views.wide);
assert.deepEqual(region(...camera, 3), plan.views.crop);
assert.deepEqual(region(...camera, 3, 0, 1), [0, 360, 320, 180]);
assert.deepEqual(grid(...camera, "two"), [
  [0, 0, 960, 540],
  [0, 0, 540, 540],
  [420, 0, 540, 540],
]);
assert.equal(grid(...camera, "grid").length, 7);
assert.equal(grid(320, 320, "two").length, 1);
assert.throws(() => region(320, 320, 0));
assert.throws(() => region(0, 180));
assert.throws(() =>
  rgb({ w: 200, h: 100, pixels: new Uint8Array(3) }, [0, 0, 200, 100]),
);
const blank = { w: 960, h: 540, pixels: new Uint8Array(960 * 540 * 4) };
for (const [k, p] of Object.entries(plan.views)) {
  const { g, input } = rgb(blank, p);
  assert.deepEqual([g.x, g.y, g.width, g.height], [0, 140, 640, 360]);
  assert(Math.abs(g.scale - (k === "wide" ? 2 / 3 : 2)) < 1e-8);
  for (let c = 0; c < 3; c++) {
    assert.equal(input[640 * (640 * c + 140)], 0);
    assert.equal(input[640 * (640 * c + 139)], Math.fround(114 / 255));
  }
}
const image = { w: 640, h: 640, pixels: new Uint8Array(640 * 640 * 4) };
const at = (x, y) => 640 * y + x;
image.pixels[4 * at(13, 40)] = 241;
image.pixels[4 * at(13, 40) + 1] = 71;
for (const [dx, dy] of shifts) {
  const { g, input } = rgb(image, [0, 0, 640, 640], [dx, dy]);
  const j = at(13 + dx, 40 + dy);
  assert(
    Math.abs(input[j] * 255 - 241) < 0.0001 &&
      Math.abs(input[j + 640 * 640] * 255 - 71) < 0.0001,
  );
  assert.deepEqual(
    [(13 + dx - g.x) / g.scale + g.left, (40 + dy - g.y) / g.scale + g.top],
    [13, 40],
  );
  if (dx || dy)
    assert.equal(
      input[at(dx < 0 ? 639 : 0, dy < 0 ? 639 : 0)],
      Math.fround(114 / 255),
    );
}
const toy = {
  w: 2,
  h: 1,
  pixels: Uint8Array.of(0, 0, 0, 255, 255, 255, 255, 255),
};
const line = rgb(toy, [0, 0, 2, 1], [0, 0], 320, true).input;
for (const x of [
  0, 34, 79, 80, 81, 100, 158, 159, 160, 161, 210, 239, 241, 319,
]) {
  const expected = Math.round(
    255 * Math.max(0, Math.min(1, (x + 0.5) / 160 - 0.5)),
  );
  assert.equal(Math.round(255 * line[x]), expected);
}
function mock(x = 480, delta = 0, p = 0.25, joint = 0.3) {
  return {
    x: x - 10,
    r: x + 10,
    y: 230,
    d: 270,
    p,
    points: Array.from({ length: 17 }, (_, k) => [x + delta, 238 + k, joint]),
  };
}
const ref = mock(),
  missing = mock(480, 0, 0.25, 0.29999);
const check = (others) => stability([[ref], ...others], area);
assert.equal(visible(missing), false);
assert.equal(visible(ref), true);
assert.equal(agree([ref], [mock(480, 4)]).size, 1);
assert.equal(agree([ref], [mock(480, 4.001)]).size, 0);
assert.equal(agree([ref], [mock(492)]).size, 0);
assert.equal(agree([ref], [mock(480, 5), mock()]).size, 0);
assert.deepEqual([...agree([ref, mock()], [mock()])], [0]);
for (let i = 0; i <= 4; i++) {
  const expected = [0, 0, 0, 0, 0];
  expected[i] = 1;
  const { votes, summary } = check(
    Array.from({ length: 4 }, (_, k) => (k < i ? [mock()] : [missing])),
  );
  assert.equal(votes.get(ref), i);
  assert.deepEqual(summary.bins, expected);
  assert.equal(
    summary.matched.reduce((a, b) => a + b),
    i,
  );
}
assert.deepEqual(
  stability(
    Array.from({ length: 5 }, () => [
      mock(336),
      mock(624),
      mock(335.99),
      missing,
      mock(480, 0, 0.249),
    ]),
    area,
  ).summary,
  {
    boxes: Array(5).fill(2),
    torsos: Array(5).fill(1),
    matched: Array(4).fill(1),
    bins: [0, 0, 0, 0, 1],
  },
);
assert.throws(() => stability([[ref], [missing]], area));
console.log(
  "Geometry, translated pixels, torso availability, one-use matching and vote bins passed",
);
