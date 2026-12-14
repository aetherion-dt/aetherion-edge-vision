const { gapStream } = require("../gap.js"),
  head = require("../gap-head.json"),
  assert = require("node:assert/strict");
const reference = require("../work/six/gap-reference.json");
const seen = new Set(
  require("../outputs/locked.json").train.map((r) => r.sha256),
);
const methods = ["rule", "gapTop3", "gapStream", "intersection"],
  summary = Object.fromEntries(
    methods.map((k) => [k, { tp: 0, fp: 0, tn: 0, fn: 0, hold: 0 }]),
  );
let maxError = 0,
  valid = 0;
const rows = [];
for (const [key, { rule, logits }] of Object.entries(reference)) {
  const row = require("../work/six/" + key + ".json");
  assert(!seen.has(row.sha256));
  seen.add(row.sha256);
  const run = gapStream(head),
    values = [];
  let streak = 0,
    stream = false;
  row.samples.forEach((p, i) => {
    const z = run(p, i / 5);
    if (z === null) {
      streak = 0;
      return;
    }
    values.push(z);
    valid++;
    maxError = Math.max(maxError, Math.abs(z - logits[i]));
    if (++streak >= 3 && z >= 0) stream = true;
  });
  const top =
    values
      .sort((a, b) => b - a)
      .slice(0, 3)
      .reduce((s, z) => s + z, 0) >= 0;
  const decisions = [rule, top, stream, rule && stream];
  methods.forEach(
    (k, i) =>
      summary[k][
        values.length < 3
          ? "hold"
          : decisions[i]
            ? row.label
              ? "tp"
              : "fp"
            : row.label
              ? "fn"
              : "tn"
      ]++,
  );
  rows.push({ key, valid: values.length, decisions });
}
assert.equal(rows.length, 72);
assert(maxError < 0.001);
console.log(JSON.stringify({ maxError, valid, summary, rows }, null, 2));
