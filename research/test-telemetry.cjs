const assert = require("node:assert/strict"),
  { qualityWindow, reviewExport } = require("../telemetry.js");
const q = qualityWindow();
assert.equal(q.read().n, 0);
for (let n = 0; n < 65; n++) q.add(n / 2, n, n + 10);
assert.deepEqual(q.read(), { n: 60, hz: 2, p95: 61, median: 44, gaps: 0 });
q.add(34, 20, 5);
assert.equal(q.read().gaps, 1);
q.add(0, 20, 5);
assert.equal(q.read().n, 1);
const list = [
  {
    i: 1,
    sec: 1.23456,
    source: "private-id",
    image: "sensitive",
    time: "private-time",
    model: "=SUM(A1)",
    type: "ppe",
    verdict: "confirmed",
    limit: 0.3,
    n: 2,
  },
];
for (const type of ["csv", "json"]) {
  const text = reviewExport(list, [], type);
  assert(!/sensitive|private/.test(text));
  assert(text.includes("confirmed"));
  if (type === "csv") assert(text.includes("'=SUM"));
}
