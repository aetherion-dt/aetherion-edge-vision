// Deterministic timing fixtures. No media, inference or detector claims.
const assert = require("node:assert/strict");
const {
  policy,
  scheduler,
  classify,
  continuity,
  screenMS,
  counters,
  quantile,
  estimate,
} = require("../cadence");
const { gapTracks } = require("../gap");
const { visibleShare, strip, labels } = require("../cadence-ui");
const head = require("../gap-head.json");
const expanded = require("../expanded-head.json");

assert.equal(policy("pose"), "pose");
assert.equal(policy("deadline"), "deadline");
for (const param of [undefined, null, "", "DEADLINE", "__proto__"])
  assert.equal(policy(param), "round");
assert.equal(continuity, 0.55);
assert.equal(screenMS, 3500);
assert.equal(estimate(0, 140), 140);
assert.equal(estimate(140, 180), 150);
assert.equal(quantile([], 0.95), null);
assert.equal(quantile([3, 15, 2, 9], 0.95), 15);

function sequence(name, costs, poseIndexes, n = 72, rate = 1) {
  const agenda = scheduler();
  const slots = costs.map((cost, i) => ({
    cost,
    i,
    ready: cost > 0,
    pose: poseIndexes.includes(i),
    rate: poseIndexes.includes(i) ? rate : 1,
    last: 0,
  }));
  let now = 100;
  const rows = slots.map(() => []),
    order = [],
    pressure = [];
  for (let j = 0; j < n; j++) {
    const job = agenda.pick(slots, name, now);
    assert(job && slots[job.i].ready);
    rows[job.i].push(now);
    order.push(job.i + 1);
    pressure.push(job.pressure);
    slots[job.i].last = now;
    now += costs[job.i];
  }
  const longest = rows.map((a) =>
    Math.max(0, ...a.slice(1).map((v, j) => v - a[j])),
  );
  return { rows, order, longest, pressure };
}
const normal = [180, 155, 150, 175];
assert.deepEqual(
  sequence("round", normal, [3], 8).order,
  [1, 2, 3, 4, 1, 2, 3, 4],
);
assert.deepEqual(sequence("pose", normal, [3], 6).order, [4, 1, 4, 2, 4, 3]);
assert.deepEqual(
  sequence("pose", normal, [2, 3], 8).order,
  [3, 1, 4, 2, 3, 1, 4, 2],
);
for (const mode of ["round", "pose", "deadline"]) {
  const data = sequence(mode, [0, 0, 0, 175], [3]);
  assert(data.order.every((ch) => ch === 4));
  assert.equal(scheduler().pick([], mode, 0), null);
  assert.equal(scheduler().pick([{ i: 0, ready: false }], mode, 500), null);
}
const slow = sequence("deadline", normal, [3], 96, 0.25);
assert(slow.longest.every((v) => v === 660));
assert(!slow.pressure.slice(8).some(Boolean));
const fast = sequence("deadline", [13, 14, 12, 15], [3]);
assert(fast.longest.every((v) => v === 54));
assert(!fast.pressure.slice(8).some(Boolean));
const one = sequence("deadline", normal, [3]);
assert(one.longest[3] <= 500);
assert(one.longest.slice(0, 3).every((v) => v <= 1500));
assert(one.pressure.every(Boolean));
const pair = sequence("deadline", [180, 155, 175, 175], [2, 3]);
// The first pass includes cold slots. Once ready, background starts are interleaved.
for (const i of [2, 3])
  assert(pair.rows[i].slice(3).every((v, j) => v - pair.rows[i][j + 2] <= 550));
assert(pair.longest.slice(0, 2).every((v) => v <= 1500));
for (const poses of [[], [1], [1, 2], [1, 2, 3], [0, 1, 2, 3]]) {
  const overloaded = sequence("deadline", [270, 280, 310, 430], poses, 200);
  assert(
    overloaded.rows.every((a) => a.length >= 15),
    "Each ready channel must make progress",
  );
}

const fake = () => ({
  id: 1,
  state: "observe",
  points: Array.from({ length: 17 }, (_, i) => [200 + i, 100 + i, 0.9]),
});
const score = (people, sparse = false, lost = []) =>
  classify({ people, sparse, lost }, true, true);
assert.equal(score([]).kind, "empty");
assert.equal(score([], false, [{}]).kind, "occluded");
assert.equal(score([{ state: "hold" }]).kind, "occluded");
assert.equal(score([fake()], true).kind, "sparse");
assert.equal(score([fake()]).kind, "building");
assert.equal(score([{ tcn: 0 }]).kind, "reused");
assert.equal(score([{ tcn: 0, fresh: true }, { tcn: 0.25 }]).kind, "new");
assert.equal(score([{ tcn: NaN }]).kind, "building");
assert.equal(classify(null, true, true).kind, "other");
assert.equal(classify({ people: [], lost: [] }, false, false).kind, "disabled");
assert.equal(classify({ people: [], lost: [] }, true, false).kind, "loading");
for (const h of [head, expanded]) {
  const track = gapTracks(h);
  const emit = (s, state = "observe") => {
    const people = [{ ...fake(), state }];
    track(people, s);
    return score(people).kind;
  };
  assert.deepEqual(
    [0, 0.2, 0.4, 0.45, 0.6].map((s) => emit(s)),
    ["building", "building", "new", "reused", "new"],
  );
  assert.equal(emit(1.151), "building");
  assert.equal(emit(1.36), "building");
  assert.equal(emit(1.6), "new");
  assert.equal(emit(1.63, "hold"), "occluded");
  assert.equal(emit(1.84), "building");
}
const w = counters();
assert.equal(w.read().gapP95, null);
const add = (media, kind, loop = false) =>
  w.add({ media, kind, loop, captured: 100, shown: 114, eligible: true });
add(4, "new");
add(4.2, "reused");
add(0.1, "building", true);
assert.deepEqual(w.pattern(), [2, 1, 0]);
assert.deepEqual(w.read(), {
  n: 3,
  loops: 1,
  eligible: 3,
  fresh: 1,
  reused: 1,
  gapP95: 200,
  domP95: 14,
});
for (let i = 1; i <= 70; i++) add(0.1 + 0.4 * i, "new");
assert.equal(w.read().gapP95, 400);
assert.deepEqual(w.pattern(), Array(60).fill(2));
assert.equal(w.read().fresh, 60);
assert.equal(visibleShare(w.read()), "100.0% (60/60)");
const mix = counters();
assert.equal(visibleShare(mix.read()), "—");
for (const [i, kind] of [
  "empty",
  "occluded",
  "building",
  "new",
  "reused",
].entries()) {
  mix.add({ kind, media: i / 4, captured: 0, shown: 10, eligible: i > 1 });
}
assert.equal(visibleShare(mix.read()), "66.7% (2/3)");
const fragment = strip({ timing: mix }, (k) => labels[k][0]);
assert(fragment.includes("66.7% (2/3)"));
assert(fragment.includes("No score <b>3</b>"));
console.log(
  "Channel order, overload, motion labels, both TCN heads and clock boundaries verified",
);
