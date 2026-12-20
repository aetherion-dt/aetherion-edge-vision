// Consume the same local person detections for each policy. Return to the
// parent process only. No appearance descriptors or cross-view matching.
const { createTracker } = require("../track.js");
const frames = JSON.parse(require("node:fs").readFileSync(0, "utf8"));
const modes = { single: [false], bands: [true], recovery: [true, true, true] };
const output = {};
for (const [mode, flags] of Object.entries(modes)) {
  const update = createTracker(...flags);
  output[mode] = frames.map((row, index) => {
    const input = row.map(([p, x, y, r, d]) => ({
      p, x, y, r, d, points: Array(17).fill([0, 0, 0]),
    }));
    return update(input, index / 5, 1080).map(({ id, p, x, y, r, d }) => [
      id, p, x, y, r, d,
    ]);
  });
}
if (process.argv.includes("--motion")) {
  output.motion = require("./motion_link.cjs")(frames);
}
process.stdout.write(JSON.stringify(output));
