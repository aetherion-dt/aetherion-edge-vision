// Only a one-second window in one camera is available to this process.
// The reply contains counts. Never serialize positions, trails or temporary numbers.
"use strict";
const assert = require("node:assert/strict");
const { createTracker } = require("../track.js");
const modes = ["single", "bands", "motion", "recovery", "mutual"];
const flags = [
  [false, false, false],
  [true, false, false],
  [true, true, false],
  [true, true, true],
];
const fields = [
  "reference",
  "paired",
  "retained",
  "elsewhere",
  "unresolved",
  "withheld",
];
const unavailable = Array.from({ length: 17 }, () => [0, 0, 0]);
function box([p, x, y, r, d], entry) {
  assert([p, x, y, r, d].every(Number.isFinite));
  assert(
    p >= 0.15 &&
      p <= 1 &&
      x >= 0 &&
      x < r &&
      r <= 1920 &&
      y >= 0 &&
      y < d &&
      d <= 1080,
  );
  return { p, x, y, r, d, entry, points: unavailable };
}
function validate(payload) {
  const { frames, checks, verified } = payload;
  assert(Array.isArray(frames) && frames.length === 6);
  assert(Array.isArray(checks) && Array.isArray(verified));
  const rows = frames.map((frame) => {
    assert(Array.isArray(frame) && frame.length < 10000);
    return frame.map((row, index) => {
      assert(Array.isArray(row) && row.length === 5);
      return box(row, index);
    });
  });
  const strong = (j, k) =>
    Number.isInteger(k) &&
    k >= 0 &&
    k < frames[j].length &&
    frames[j][k][0] >= 0.35;
  assert(
    verified.every((k) => strong(5, k)) &&
      new Set(verified).size === verified.length,
  );
  assert(
    checks.every(
      (r) =>
        Array.isArray(r) &&
        r.length === 2 &&
        (r[0] === null || strong(0, r[0])) &&
        (r[1] === null || verified.includes(r[1])),
    ),
  );
  for (const k of [0, 1]) {
    const a = checks.map((pair) => pair[k]).filter((x) => x !== null);
    assert(new Set(a).size === a.length);
  }
  return rows;
}
function links(rows, index, lapse, backward = false) {
  const tracker = createTracker(...flags[index]);
  const ticks = [0, 1, 2, 3, 4].slice(0, 5 - lapse).concat(5);
  if (backward) ticks.reverse();
  let from, to;
  for (const t of ticks) {
    const found = tracker(rows[t], (backward ? 5 - t : t) / 5, 1080);
    assert(
      found.every((x) => x.state === "hold"),
      "Pose inputs must remain unavailable",
    );
    assert(new Set(found.map((x) => x.id)).size === found.length);
    if (t === ticks[0]) from = found;
    if (t === ticks.at(-1)) to = found;
  }
  const ends = new Map(to.map((e) => [e.id, e.entry]));
  return new Map(
    from.filter((e) => ends.has(e.id)).map((e) => [e.entry, ends.get(e.id)]),
  );
}
function count(checks, verified, forward, reverse) {
  let retained = 0,
    elsewhere = 0,
    unresolved = 0,
    withheld = 0;
  const paired = checks.filter(([x, y]) => x !== null && y !== null);
  for (const [a, b] of paired) {
    const dest = forward.get(a);
    if (reverse && dest !== undefined && reverse.get(dest) !== a) {
      withheld++;
      unresolved++;
    } else if (dest === b) retained++;
    else if (verified.includes(dest)) elsewhere++;
    else unresolved++;
  }
  return [
    checks.length,
    paired.length,
    retained,
    elsewhere,
    unresolved,
    withheld,
  ];
}
function measure(sample) {
  const rows = validate(sample);
  return [0, 1, 2, 3, 4].map((k) => {
    const sequential = flags.map((_, index) => links(rows, index, k));
    const reverse = links(rows, 3, k, true);
    const scores = sequential.map((m) =>
      count(sample.checks, sample.verified, m),
    );
    scores.push(count(sample.checks, sample.verified, sequential[3], reverse));
    for (const [total, paired, same, different, other, rejected] of scores) {
      assert(
        total >= paired &&
          paired === same + different + other &&
          other >= rejected,
      );
      if (k === 4) assert.equal(same + different, 0);
    }
    return scores;
  });
}
module.exports = { measure, count, modes, fields };
async function main() {
  const stream = require("node:readline").createInterface({
    input: process.stdin,
    crlfDelay: Infinity,
    terminal: false,
  });
  for await (const line of stream) {
    if (line.length > 4 * 1024 * 1024) throw Error("Unexpected window length");
    const counts = measure(JSON.parse(line));
    process.stdout.write(JSON.stringify(counts) + "\n");
  }
}
if (require.main === module)
  main().catch(() => {
    process.stderr.write("Rejected a window. No positions were logged.\n");
    process.exitCode = 1;
  });
