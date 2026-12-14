// Project a synthetic walkway through a tilted pinhole camera, in metres.
const { createTracker } = require("../track.js");
const fs = require("node:fs");
let seed = 42;
function jitter() {
  seed = (Math.imul(seed, 1664525) + 1013904223) >>> 0;
  return (seed / 4294967296 - 0.5) * 4;
}
const trackers = [createTracker(true, false), createTracker(true, true)];
const frames = Array.from({ length: 120 }, (_, i) => {
  const world = [],
    truth = [],
    input = [];
  for (let k = 0; k < 8; k++) {
    const x = (i / 119 - 0.5) * 12 * (k % 2 ? 1 : -1),
      z = 10 + Math.floor(k / 2) * 2 + (k % 2) * 0.6;
    world.push([x, z]);
    const project = (a, y) => [
      480 + (740 * a) / (0.96 * z + 0.28 * (5 - y)),
      270 + (740 * (0.96 * (5 - y) - 0.28 * z)) / (0.96 * z + 0.28 * (5 - y)),
    ];
    const [l, t] = project(x - 0.31, 1.75),
      [r, b] = project(x + 0.31, 0);
    truth.push([k, l, t, r, b]);
    if ((i + k * 7) % 37 < 2 || (k % 2 && Math.abs(x) < 0.25)) continue;
    input.push({
      x: l + jitter(),
      y: t + jitter(),
      r: r + jitter(),
      d: b + jitter(),
      p: 0.9,
      points: Array(17).fill([0, 0, 0]),
    });
  }
  return {
    world,
    truth,
    tracks: trackers.map((fn) =>
      fn(input, i / 10, 540).map(({ id, x, y, r, d }) => [id, x, y, r, d]),
    ),
  };
});
fs.mkdirSync("work/v1", { recursive: true });
fs.writeFileSync(
  "work/v1/world.json",
  JSON.stringify(frames, (_, n) =>
    typeof n === "number" ? Math.round(n * 1000) / 1000 : n,
  ),
);
