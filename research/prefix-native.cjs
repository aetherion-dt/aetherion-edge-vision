// Repeat the original scoring rule with a variable amount of past evidence.
// Every test uses fresh state. The process returns aggregate counts only.
"use strict";
const assert = require("node:assert/strict");
const { createTracker } = require("../track.js");
const points = Array.from({ length: 17 }, () => [0, 0, 0]);
function observe(window, omit, lead) {
  const { frames, checks, verified } = window;
  assert(Array.isArray(frames) && frames.length === 6);
  const engine = createTracker(true, true, true);
  function update(i, t = i / 5, boxes = frames[i]) {
    const entries = boxes.map(([p, x, y, r, d], entry) => {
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
      return { p, x, y, r, d, entry, points };
    });
    const results = engine(entries, t, 1080);
    assert(
      results.every(
        (r) => Number.isInteger(r.id) && r.id >= 0 && r.state === "hold",
      ),
    );
    const numbers = new Map(results.map((r) => [r.entry, r.id]));
    assert(
      numbers.size === results.length &&
        new Set(numbers.values()).size === numbers.size,
    );
    return numbers;
  }
  lead.forEach((boxes, i) => update(0, (i - lead.length) / 5, boxes));
  const first = update(0);
  for (let i = 1; i <= 4 - omit; i++) update(i);
  const end = update(5);
  const targets = new Map([...end].map(([pos, no]) => [no, pos]));
  const pairs = checks.filter(([a, b]) => a !== null && b !== null);
  let available = 0,
    reported = 0,
    ready = 0,
    retained = 0,
    other = 0,
    unknown = 0,
    expired = 0;
  for (const [a, b] of pairs) {
    assert(
      frames[0][a][0] >= 0.35 &&
        frames[5][b][0] >= 0.35 &&
        verified.includes(b),
    );
    if (end.has(b)) reported++;
    if (!first.has(a)) continue;
    available++;
    if (end.has(b)) ready++;
    const position = targets.get(first.get(a));
    if (position === undefined) expired++;
    else if (position === b) retained++;
    else if (verified.includes(position)) other++;
    else unknown++;
  }
  return [
    checks.length,
    pairs.length,
    available,
    reported,
    ready,
    retained,
    other,
    unknown,
    expired,
  ];
}
function measure(win) {
  const before = win.before;
  assert(
    Array.isArray(before) && before.length === 5 && before.every(Array.isArray),
  );
  return [[], [win.frames[0]], [[]], [before[4]], before].map((value) =>
    Array.from({ length: 5 }, (_, k) => observe(win, k, value)),
  );
}
module.exports = { measure };
async function run() {
  const input = require("node:readline").createInterface({
    input: process.stdin,
    crlfDelay: Infinity,
    terminal: false,
  });
  for await (const line of input) {
    if (line.length > 4194304) throw Error("Invalid window");
    process.stdout.write(JSON.stringify(measure(JSON.parse(line))) + "\n");
  }
}
if (require.main === module)
  run().catch(() => {
    process.stderr.write("Rejected a window. No positions were logged.\n");
    process.exitCode = 1;
  });
