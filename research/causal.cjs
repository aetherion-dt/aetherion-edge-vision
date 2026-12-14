// Fixed 5 Hz replay. Unlike the live scheduler, examine every valid crop.
const { gapTracks } = require("../gap.js"),
  { createTracker } = require("../track.js");
const rows = require("../work/scene-inputs.json").multi,
  out = {};
for (const [key, samples] of Object.entries(rows)) {
  const track = createTracker(true, true),
    predict = gapTracks(require("../expanded-head.json"));
  out[key] = [];
  for (const row of samples) {
    const people = track(row.full, row.t, 540);
    predict(people, row.t);
    for (const { id, x, y, r, d, fresh, tcn } of people) {
      if (!fresh || !Number.isFinite(tcn)) continue;
      const pad = 0.16 * Math.max(r - x, d - y);
      const rect = [
        Math.max(0, Math.floor(x - pad)),
        Math.max(0, Math.floor(y - pad)),
        Math.min(960, Math.ceil(r + pad)),
        Math.min(540, Math.ceil(d + pad)),
      ];
      if (rect[2] - rect[0] >= 10 && rect[3] - rect[1] >= 10)
        out[key].push({ frame: row.i, id, rect, tcn });
    }
  }
}
require("node:fs").writeFileSync("work/causal.json", JSON.stringify(out));
