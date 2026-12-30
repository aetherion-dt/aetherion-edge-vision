import test from "node:test";
import assert from "node:assert/strict";
import { readFileSync } from "node:fs";
import {
  assess,
  receiverCheck,
  receiverTrace,
  signals,
  reviewSignals,
  replayReview,
  stageModel,
  containedPixel,
  compareLoad,
  replayThreshold,
} from "./industry-evidence.mjs";
import { rays, readDepth, transform, updateGrid } from "./industry-range.mjs";

const bytes = (name) =>
  readFileSync(new URL("./media/industry/" + name, import.meta.url));
const get = (name) => JSON.parse(bytes(name + ".json"));
const phase = get("phase"),
  wrist = get("wrist");
const replay = (name) => signals(get(name), phase, wrist);
const at = (rows, frame) => rows.findIndex((x) => x.row === frame);
const first = (rows, checks, state) =>
  rows[checks.findIndex((x) => x.state === state)]?.row;

test("evaluate the exported forest on every held-out row", () => {
  let samples = 0;
  for (const e of phase.episodes) {
    e.inputs.forEach((x, i) => {
      const pred = stageModel(phase.model.trees, x);
      assert.equal(pred.phase, e.rows[i][1]);
      assert.ok(Math.abs(pred.score - e.rows[i][2]) < 0.00001);
      samples += Number(e.rows[i][0] >= 0);
    });
  }
  assert.equal(samples, 4024);
});

test("two identical apertures can correspond to different outcomes", () => {
  const rows = replay("lift"),
    states = assess(rows, true);
  const retry = states[at(rows, 540)],
    lift = states[at(rows, 760)];
  assert.deepEqual([retry.min, lift.min], [4, 4]);
  assert.ok(retry.peak < 9 && lift.peak > 220);
  assert.equal(first(rows, states, "retry"), 534);
  assert.equal(first(rows, states, "lift"), 748);
  assert.equal(lift.attempt, 2);
  const other = replay("carry");
  assert.equal(first(other, assess(other, true), "lift"), 432);
  for (const sensor of ["front", "wrist"]) {
    assert.equal(
      first(rows, assess(rows, true, { sensor }), "lift"),
      undefined,
    );
  }
  assert.ok(
    assess(
      rows.map((r) => ({ ...r, leftRange: [0, 1, 0] })),
      true,
    ).every((x) => x.state !== "lift"),
  );
  assert.ok(
    assess(
      rows.map((r) => ({ ...r, left: 0 })),
      true,
    ).every((x) => x.state !== "lift"),
  );
});

test("a motion-class transition is not proof of delivery", () => {
  const rows = replay("drop");
  const events = assess(rows, false);
  const event = events[at(rows, 982)];
  assert.deepEqual(event.loss, {
    row: 982,
    from: 978,
    before: 84,
    after: 20,
    noReturn: 64,
    gap: 20,
    shift: 98,
  });
  assert.equal(first(rows, events, "loss"), 982);
  assert.ok(rows.some((r) => r.row > 982 && r.phase === 2));
  assert.ok(
    events.slice(at(rows, 982)).every((e) => e.state === "loss" && !e.carried),
  );
  for (const sensor of ["front", "wrist"]) {
    const checks = assess(rows, false, { sensor });
    assert.equal(first(rows, checks, "loss"), undefined);
    assert.equal(checks.at(-1).state, "uncertain");
  }
  for (const cam of [0, 3]) {
    const invalid = rows.map((r) => ({
      ...r,
      age: r.age.map((age, i) => (i === cam ? 26 : age)),
    }));
    const checks = assess(invalid, false);
    assert.ok(checks.every((c) => !c.loss));
    assert.equal(checks.at(-1).state, "uncertain");
  }
  const delivered = replay("bin");
  const output = assess(delivered, false);
  assert.equal(first(delivered, output, "carry"), 642);
  assert.equal(first(delivered, output, "land"), 826);
  assert.ok(output.every((o) => !o.loss));
  const transient = delivered.map((r) => ({
    ...r,
    binDark: r.row === 826 ? 1 : 0,
  }));
  assert.ok(assess(transient, false).every((a) => a.state !== "land"));
});

test("annotation, time and later frames cannot change the decision on a prefix", () => {
  for (const name of ["lift", "carry", "drop", "bin"]) {
    const r = replay(name),
      pick = ["lift", "carry"].includes(name);
    const result = assess(r, pick);
    const changed = r.map((x) => ({
      ...x,
      phase: 99,
      score: 0,
      annotation: 2,
      success: true,
    }));
    assert.deepEqual(assess(changed, pick), result);
    for (let i = 0; i < r.length; i += 9) {
      assert.deepEqual(assess(r.slice(0, i + 1), pick).at(-1), result[i]);
    }
    const p = structuredClone(phase);
    for (const e of p.episodes) e.rows = [];
    assert.deepEqual(signals(get(name), p, wrist), r);
  }
});

test("evaluate thresholds per trial so extra counts cannot cancel missed picks", () => {
  const run = (pick, x) => {
    const { trials, counted, expected, extra, missed } = replayThreshold(
      wrist.timing,
      pick,
      x,
    );
    assert.equal(trials.length, pick ? 25 : 24);
    assert.equal(expected + extra - missed, counted);
    return [counted, expected, extra, missed];
  };
  assert.deepEqual(run(true, 42), [31, 24, 7, 0]);
  assert.deepEqual(run(true, 12), [21, 24, 4, 7]);
  assert.deepEqual(run(false, 1), [17, 23, 1, 7]);
  assert.deepEqual(run(false, 1.5), [3, 23, 1, 21]);
  assert.deepEqual(run(false, 1.8), [1, 23, 0, 22]);
  assert.deepEqual(
    [14, 17].map((id) => wrist.timing[id].overlap),
    [50, 34],
  );
});

test("torque comparison waits for all samples and rejects a misaligned segment", () => {
  assert.equal(compareLoad(get("carry"), wrist.torque)(444), null);
  for (const [name, anchor, median, zone] of [
    ["drop", 977, 0.034, "low"],
    ["bin", 622, 0.28, "within"],
  ]) {
    const clip = get(name),
      fn = compareLoad(clip, wrist.torque);
    assert.equal(fn(anchor - 1).anchor, null);
    assert.equal(fn(anchor + 13).median, null);
    const result = fn(anchor + 14);
    assert.equal(+result.median.toFixed(3), median);
    assert.equal(result.outside, zone);
    assert.equal(result.population, 20);
    assert.ok(Math.abs(result.low - 0.177) < 0.001);
    assert.ok(wrist.torque.success.every((x) => wrist.training.includes(x.id)));
    clip.frames.find((r) => r.row >= anchor).wrench = null;
    assert.equal(compareLoad(clip, wrist.torque)(anchor + 14), null);
  }
});

test("clicks on letterbox bars do not select unrelated pixels", () => {
  assert.equal(containedPixel(400, 180, 20, 45), null);
  assert.deepEqual(containedPixel(400, 180, 120, 45), [0.25, 0.25]);
  assert.deepEqual(containedPixel(320, 320, 160, 160), [0.5, 0.5]);
  assert.equal(containedPixel(320, 320, 160, 70 - 1), null);
  assert.equal(containedPixel(0, 0, 0, 0), null);
});

test("raw depth preserves holes and discontinuities", () => {
  const g = rays({
    grid: [0, 0, 2, 2, 2, 2, 0, 0, 2, 2],
    lens: [10, 10, 1, 1, 0, 0, 0, 0, 0],
  });
  const identity = [1, 0, 0, 0, 0, 1, 0, 0, 0, 0, 1, 0];
  Object.assign(g, {
    positions: new Float32Array(12),
    valid: new Uint16Array(4),
    triangles: new Uint16Array(24),
    indices: new Uint16Array(4),
  });
  const build = (a) => updateGrid(g, new Uint16Array(a), identity, 32);
  assert.deepEqual(build([300, 301, 301, 300]), { count: 6, points: 4 });
  assert.deepEqual(build([0, 300, 301, 302]), { count: 3, points: 3 });
  assert.deepEqual(build([300, 300, 355, 355]), { count: 0, points: 4 });
  assert.deepEqual(build([0, 0, 300, 800]), { count: 0, points: 1 });
  assert.deepEqual(transform([0.5, 0.25], 300, identity), [150, -75, -300]);
});

async function unpack(name, mutate, update) {
  const file = mutate(bytes(name + ".bin"));
  const url = URL.createObjectURL(new Blob([file]));
  try {
    await readDepth(url, get(name), new AbortController().signal, update);
  } finally {
    URL.revokeObjectURL(url);
  }
}

test("leaving a replay during depth decoding stops after the current block", async () => {
  const url = URL.createObjectURL(new Blob([bytes("lift.bin")]));
  const controller = new AbortController();
  const visits = [];
  try {
    await readDepth(url, get("lift"), controller.signal, (_, count) => {
      visits.push(count);
      controller.abort();
    });
    assert.deepEqual(visits, [15]);
  } finally {
    URL.revokeObjectURL(url);
  }
});

test("decode all four recordings and verify every grid against the recorded counts", async () => {
  let frames = 0;
  for (const name of ["lift", "carry", "drop", "bin"]) {
    const clip = get(name);
    let from = 0;
    await unpack(
      name,
      (x) => x,
      (buffer, n) => {
        assert.ok(n > from && n <= from + 15);
        for (let i = from; i < n; i++) {
          let off = i * clip.stride;
          for (const cam of clip.cameras) {
            const stop = off + cam.grid[4] * cam.grid[5];
            let count = 0;
            for (; off < stop; off++) count += Number(buffer[off] > 0);
            assert.equal(count, clip.frames[i][cam.camera + "Points"]);
          }
          frames++;
        }
        from = n;
      },
    );
    assert.equal(from, clip.frames.length);
  }
  assert.equal(frames, 615);
  await assert.rejects(
    unpack(
      "carry",
      (x) => x.subarray(0, -1),
      () => {},
    ),
    /Incomplete/,
  );
  await assert.rejects(
    unpack(
      "carry",
      (x) => Buffer.concat([x, Buffer.alloc(1)]),
      () => {},
    ),
    /Unexpected/,
  );
});

test("group-omitted wrist evidence highlights offsetting errors and held transfers", () => {
  const records = wrist.timing;
  const a = replayReview(records, true),
    b = replayReview(records, false);
  assert.deepEqual([a.counted, a.expected, a.extra, a.missed], [24, 24, 3, 3]);
  assert.deepEqual(
    a.check.map((x) => x.id),
    [0, 2, 3, 4, 6, 22],
  );
  assert.deepEqual([b.counted, b.expected, b.extra, b.missed], [20, 23, 0, 3]);
  assert.deepEqual(
    b.check.map((x) => x.id),
    [1, 9, 14, 22],
  );
  assert.equal(b.trials.length, 24);
  const flip = records.map((d) => ({
    ...d,
    picked: !d.picked,
    passed: d.passed == null ? null : !d.passed,
  }));
  for (const pick of [true, false]) {
    const votes = (r) => replayReview(r, pick).trials.map((x) => x.count);
    assert.deepEqual(votes(flip), votes(records));
    for (const m of [2, 3, 4, 5]) {
      const first = replayReview(records, pick, m);
      assert.equal(first.expected + first.extra - first.missed, first.counted);
      assert.ok(first.counted <= replayReview(records, pick, m - 1).counted);
    }
  }
});

test("unavailable or duplicate evidence cannot establish wrist support", () => {
  const sample = { scores: [0.69, 0.7, 0.8, 0.99], frames: [2, 4, 6, 8] };
  assert.deepEqual(reviewSignals(sample), { matches: 3, pass: true });
  assert.equal(reviewSignals(sample, 4).pass, false);
  for (const x of [
    null,
    {},
    { ...sample, frames: [2, 4, 6, 6] },
    { ...sample, frames: [2, 4] },
    { ...sample, scores: [0.8, 0.8, 0.8, NaN] },
  ])
    assert.equal(reviewSignals(x).pass, false);
  assert.throws(() => reviewSignals(sample, 0), RangeError);
  assert.throws(() => reviewSignals(sample, 6), RangeError);
});

test("compare the transfer with measured changes in the correct bin", () => {
  const { trials } = get("tray");
  const states = ["supported", "blocked", "lost", "supported"];
  const events = [1118, 936, 982, 820];
  for (const [i, trial] of trials.entries()) {
    const trace = receiverTrace(trial.frames, wrist);
    assert.equal(trace.loss ?? trace.open, events[i]);
    for (const level of [10, 15, 30])
      assert.equal(receiverCheck(trial, trace, level).state, states[i]);
    const noDepth = trial.frames.map((r) => ({ ...r, rightRange: [0, 1, 0] }));
    assert.equal(receiverTrace(noDepth, wrist).carry, null);
    assert.equal(receiverTrace(noDepth, wrist).loss, null);
  }
  // The before/after area reverses under overlap, and the largest increase
  // is in the occluded case. Neither is a sufficient count.
  const classify = (i) =>
    receiverCheck(trials[i], receiverTrace(trials[i].frames, wrist));
  assert.ok(classify(0).areaDelta < 0);
  assert.ok(classify(1).areaDelta > 0.4);
  assert.ok(classify(1).obstruction > 0.4);
  assert.ok(classify(2).joint === 0);
  assert.ok(classify(3).joint > 0.05);
});
test("the after window cannot be used before the last observation", () => {
  const trial = get("tray").trials[3];
  const trace = receiverTrace(trial.frames.slice(0, -1), wrist);
  assert.throws(() => receiverCheck(trial, trace), /Incomplete/);
});
test("operator outcomes and bin brightness alone cannot approve a transfer", () => {
  const trial = get("tray").trials[3];
  const trace = receiverTrace(trial.frames, wrist);
  const withBadLabels = { ...trial, outcome: "anything", episode: -1 };
  assert.deepEqual(
    receiverCheck(withBadLabels, trace),
    receiverCheck(trial, trace),
  );
  assert.equal(
    receiverCheck(trial, { ...trace, carry: null }).state,
    "unverified",
  );
  assert.equal(
    receiverCheck(trial, { ...trace, open: null }).state,
    "unverified",
  );
  assert.equal(receiverCheck(trial, { ...trace, loss: 900 }).state, "lost");
  assert.equal(
    receiverCheck({ ...trial, paired: 39000 }, trace).state,
    "sparse",
  );
  assert.equal(
    receiverCheck({ ...trial, obstruction: 18000 }, trace).state,
    "blocked",
  );
  const weak = trial.levels.map((r) => ({ ...r, both: 8 }));
  const noisy = trial.levels.map((r) => ({ ...r, control: r.both }));
  assert.equal(
    receiverCheck({ ...trial, levels: weak }, trace).state,
    "ambiguous",
  );
  assert.equal(
    receiverCheck({ ...trial, levels: noisy }, trace).state,
    "ambiguous",
  );
  assert.throws(
    () => receiverCheck({ ...trial, newDark: 1 }, trace),
    /Incomplete/,
  );
  assert.throws(() => receiverCheck(trial, trace, 0), /Incomplete/);
});
