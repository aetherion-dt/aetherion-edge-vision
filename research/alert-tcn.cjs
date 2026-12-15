// Local pipe only. Keep neither joints nor identifiers in the report.
const { gapStream } = require("../gap.js");
const head = require("../gap-head.json");
const assert = require("node:assert/strict");
const fs = require("node:fs");

function replay(frames) {
  let last, count, model;
  return frames.map(([ms, pose]) => {
    assert(
      Number.isInteger(ms) && ms >= 0 && (last === undefined || last < ms),
    );
    if (pose === null) return "missing";
    assert(
      pose.length === 12 &&
        pose.every((p) => p.length === 3 && p.every(Number.isFinite)),
    );
    if (last === undefined || ms - last > 550) {
      model = gapStream(head);
      count = 0;
    }
    const z = model(pose, ms / 1000);
    last = ms;
    assert(Number.isFinite(z));
    return ++count < 3 ? "warmup" : z >= 0 ? "fall" : "daily";
  });
}

if (require.main === module) {
  const records = JSON.parse(fs.readFileSync(0, "utf8"));
  process.stdout.write(JSON.stringify(records.map(replay)));
}

module.exports = replay;
