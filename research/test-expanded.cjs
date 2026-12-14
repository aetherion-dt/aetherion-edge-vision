const assert = require("node:assert/strict"),
  fs = require("node:fs");
const { createTracker } = require("../track.js"),
  { gapStream } = require("../gap.js");
const head = require("../expanded-head.json");
const box = (x) => ({
  p: 0.95,
  x,
  y: 10,
  r: x + 40,
  d: 100,
  points: Array.from({ length: 17 }, (_, i) => [x, i * 3, 0.9]),
});
for (const ambiguous of [false, true]) {
  const tr = createTracker(true, true, true);
  tr([box(10)], 0, 540);
  const out = tr(ambiguous ? [box(10), box(12)] : [box(10)], 0.8, 540);
  assert.equal(out[0].id === 1, !ambiguous);
  assert.equal(!!out[0].restored, !ambiguous);
  assert.equal(out[0].state, "observe");
}
if (process.argv.includes("--compare")) {
  let worst = 0;
  for (const { id } of require("../expanded-report.json").test) {
    const step = gapStream(head);
    const ref = JSON.parse(fs.readFileSync("work/six/" + id + ".expanded"));
    const { samples } = require("../work/six/" + id + ".json");
    samples.forEach((p, i) => {
      const z = step(p, i / 5);
      if (z !== null) worst = Math.max(worst, Math.abs(z - ref[i]));
    });
  }
  console.log(worst);
  assert(worst < 0.001);
}
