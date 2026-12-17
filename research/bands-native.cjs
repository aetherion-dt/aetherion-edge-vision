// Read one independent two-second input. Report only local box-index links.
"use strict";
const readline = require("node:readline");
const { createTracker } = require("../track.js");
function check(ok) {
  if (!ok) throw new Error("Invalid transient tracker input");
}
const points = Array.from({ length: 17 }, () => [0, 0, 0]);
function links({ ticks, frames }) {
  const engine = createTracker(true, true, true);
  check(
    Array.isArray(ticks) &&
      ticks[0] === -6 &&
      ticks.at(-1) === 6 &&
      ticks.length === frames.length,
  );
  let first, last;
  for (const [i, k] of ticks.entries()) {
    check(Number.isInteger(k) && (!i || k > ticks[i - 1]));
    const entries = frames[i].map(([p, x, y, r, d], entry) => {
      check(
        [p, x, y, r, d].every(Number.isFinite) &&
          p >= 0.15 &&
          p <= 1 &&
          x >= 0 &&
          x < r &&
          r <= 1920 &&
          y >= 0 &&
          y < d &&
          d <= 1080,
      );
      return { p, x, y, r, d, points, entry };
    });
    const rows = engine(entries, k / 6, 1080);
    const hits = new Map(rows.map((r) => [r.entry, r.id]));
    check(
      rows.every(
        (r) => Number.isInteger(r.id) && r.id >= 0 && r.state === "hold",
      ) &&
        hits.size === rows.length &&
        new Set(hits.values()).size === rows.length,
    );
    if (k === 0) first = hits;
    if (k === 6) last = new Map(rows.map((r) => [r.id, r.entry]));
  }
  return [...first].map(([from, id]) => [from, last.get(id) ?? -1]);
}
const lines = readline.createInterface({
  input: process.stdin,
  crlfDelay: Infinity,
  terminal: false,
});
lines.on("line", (data) =>
  process.stdout.write(JSON.stringify(links(JSON.parse(data))) + "\n"),
);
