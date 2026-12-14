const assert = require("node:assert/strict"),
  vm = require("node:vm"),
  fs = require("node:fs");
const { chooseStrip, combineBoxes, createEvidence, createPoseReview } =
  vm.runInNewContext(
    ["track.js", "scene-policy.js"]
      .map((f) => fs.readFileSync(f, "utf8"))
      .join("\n") +
      "\n;({chooseStrip,combineBoxes,createEvidence,createPoseReview})",
  );
const b = { x: 0, r: 25, y: 20, d: 40, p: 0.43, label: "FLAME" };
assert.equal(chooseStrip([b], 1), "left");
assert.equal(chooseStrip([], 1), null);
assert.equal(chooseStrip([], 3), "right");
assert.equal(combineBoxes([b], [b]).length, 1);
assert.equal(combineBoxes([], [b])[0].extra, true);
const evidence = createEvidence();
assert.equal(evidence([b], 1).length, 0);
assert.equal(evidence([{ ...b, x: 100, r: 125 }], 1.2).length, 0);
assert.equal(evidence([b], 1.4).length, 1);
assert.equal(evidence([b], 4).length, 0);
assert.equal(evidence([b], 0.1).length, 0);
assert.equal(createEvidence()([b], 0.2).length, 0);
const pose = createPoseReview();
pose([], 0);
assert.equal(pose([], 1).sparse, true);
assert.equal(pose([], 1.2).sparse, false);
const { summary, pose: clips } = require("./scene_results.json");
assert.equal(
  summary.frames,
  Object.values(clips).reduce((n, r) => n + r.n, 0),
);
assert.equal(clips.paired.events.length, 0);
assert.equal(clips.paired.reviews.length, 1);
