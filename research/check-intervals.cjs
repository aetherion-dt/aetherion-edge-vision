// Exhaust all disjoint interval configurations on five ticks. Brute-force
// reference matching tries every permutation, including crossing pairs.
"use strict";
const strict = require("node:assert/strict");
const vm = require("node:vm");
const fs = require("node:fs");
const path = require("node:path");
const page = {
  window: { AText: {} },
  location: { search: "" },
  URLSearchParams,
  AbortController,
  addEventListener() {},
};
vm.runInNewContext(
  fs.readFileSync(path.join(__dirname, "../annotation-practice.js"), "utf8"),
  page,
);
const { compare, combine } = page.window.annotationPractice;
const tracks = [];
function enumerate(start, rows) {
  tracks.push(rows);
  for (let a = start; a < 5; ++a)
    for (let b = a + 1; b <= 5; ++b)
      enumerate(b, [...rows, { fromMS: a, toMS: b }]);
}
enumerate(0, []);
function trial(ref, remaining, depth = 0) {
  if (!remaining.length || depth >= ref.length) return [0, 0];
  const a = ref[depth];
  let best = trial(ref, remaining, depth + 1);
  for (const [i, b] of remaining.entries()) {
    const overlap = Math.min(a.toMS, b.toMS) - Math.max(a.fromMS, b.fromMS);
    const score = overlap / (b.toMS - b.fromMS + a.toMS - a.fromMS - overlap);
    if (score < 0.3) continue;
    const [k, w] = trial(
      ref,
      remaining.filter((_, j) => i !== j),
      depth + 1,
    );
    if (k + 1 > best[0] || (k + 1 === best[0] && score + w > best[1]))
      best = [k + 1, score + w];
  }
  return best;
}
for (const ref of tracks)
  for (const signals of tracks) {
    const { count, total, more, missing } = compare(ref, signals);
    const [n, w] = trial(ref, signals);
    strict.equal(count, n);
    strict.ok(Math.abs(w - total) < 1e-12);
    strict.equal(more, signals.length - count);
    strict.equal(missing, ref.length - count);
  }
const r = (fromMS, toMS) => ({ fromMS, toMS });
strict.equal(compare([r(700, 1000)], [r(0, 1000)]).offset, -700);
strict.equal(compare([r(701, 1000)], [r(0, 1000)]).offset, null);
strict.equal(
  compare([r(50, 500), r(1000, 1600)], [r(0, 500), r(1100, 1450)]).offset,
  25,
);
strict.deepEqual(
  JSON.parse(JSON.stringify(combine([r(0, 200), r(500, 700), r(1001, 1030)]))),
  [r(0, 700), r(1001, 1030)],
);
console.log(
  tracks.length ** 2,
  "interval pairs checked against exhaustive matching",
);
