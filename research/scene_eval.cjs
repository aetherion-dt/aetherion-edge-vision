const fs = require("node:fs"),
  vm = require("node:vm");
const api = vm.runInNewContext(
  ["track.js", "scene-policy.js"]
    .map((f) => fs.readFileSync(f, "utf8"))
    .join("\n") +
    "\n;({chooseStrip,combineBoxes,createEvidence,createTracker,createPoseReview})",
);
const truth = require("./scene_truth.json"),
  data = require("../work/scene-inputs.json");
const results = {};
for (const method of [
  "full",
  "both",
  "adaptive",
  "fullTemporal",
  "adaptiveTemporal",
]) {
  let passes = 0;
  const counts = truth.classes.map(() => ({ tp: 0, fp: 0, fn: 0, tn: 0 }));
  for (const task of ["ppe", "fire"])
    for (const [key, rows] of Object.entries(data[task])) {
      const confirm = api.createEvidence();
      for (const [i, row] of rows.entries()) {
        const side = api.chooseStrip(row.full, i);
        const strips = method.startsWith("full")
          ? []
          : method === "both"
            ? ["left", "right"]
            : side
              ? [side]
              : [];
        passes += 1 + strips.length;
        let boxes = api.combineBoxes(
          row.full,
          strips.flatMap((s) => row[s]),
        );
        if (method.endsWith("Temporal")) boxes = confirm(boxes, row.t);
        if (!(truth.overrides[key] || truth.frames).includes(row.i)) continue;
        for (const j of task === "ppe" ? [1, 2] : [0]) {
          const y = truth.labels[key][j];
          if (y === null) continue;
          const found = boxes.some((b) => b.label === truth.classes[j]);
          counts[j][found ? (y ? "tp" : "fp") : y ? "fn" : "tn"]++;
        }
      }
    }
  for (const c of counts) {
    c.precision = c.tp + c.fp ? c.tp / (c.tp + c.fp) : null;
    c.recall = c.tp + c.fn ? c.tp / (c.tp + c.fn) : null;
  }
  results[method] = { passes, counts };
}
results.pose = {};
for (const [key, rows] of Object.entries(data.multi)) {
  const track = api.createPoseReview(),
    reviews = [];
  let multi = 0,
    hold = 0;
  const events = [];
  for (const row of rows) {
    const { people: boxes, lost } = track(row.full, row.t);
    for (const b of lost) reviews.push([row.t, b.id, b.x]);
    multi += Number(boxes.length > 1);
    hold += Number(!boxes.length || boxes.some((b) => b.state === "hold"));
    for (const b of boxes)
      if (b.state === "fall") events.push([row.t, b.id, Math.round(b.x)]);
  }
  results.pose[key] = { n: rows.length, multi, hold, events, reviews };
}
// One annotated event at most per clip. Only the first alert is scored.
const summary = { tp: 0, fp: 0, fn: 0, tn: 0, hold: 0, frames: 0 };
for (const [key, row] of Object.entries(results.pose)) {
  const window = truth.fallWindowsSeconds[key],
    first = row.events[0]?.[0];
  summary.frames += row.n;
  summary.hold += row.hold;
  if (window && first >= window[0] && first <= window[1]) {
    summary.tp++;
    row.secondsFromWindowStart = first - window[0];
  } else {
    if (window) summary.fn++;
    if (first !== undefined) summary.fp++;
    else if (!window) summary.tn++;
  }
}
results.summary = summary;
console.log(JSON.stringify(results, null, 2));
