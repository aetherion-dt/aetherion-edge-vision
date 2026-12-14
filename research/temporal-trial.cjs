// Frozen expanded head, trained on 48 S1–3 clips. Report S4 separately.
const fs = require("node:fs"),
  assert = require("node:assert/strict"),
  { gapStream } = require("../gap.js"),
  head = require("../expanded-head.json");
const items = require("../outputs/catalogue.json").items;
const manifest = items.map(({ path }) => {
  const [, s, k, n] = path.match(/^Subject (\d)\/(ADL|Fall)\/(\d+)\.mp4$/);
  const row = require("../work/six/" + s + "-" + k + "-" + n + ".json");
  assert(row.subject === +s && row.label === +(k === "Fall"));
  return { ...row, number: +n };
});
assert.equal(new Set(manifest.map((r) => r.sha256)).size, 160);
function score(row, step, mask) {
  const stream = gapStream(head);
  let instant = false,
    temporal = false,
    streak = 0,
    usable = 0,
    total = 0,
    ready = false;
  row.samples.forEach((frame, i) => {
    if (i % step) return;
    total++;
    const p = frame?.map((a) => (a[1] >= 1 - mask ? [0, 0, 0] : a));
    const z = stream(p, i / 5);
    if (z === null) {
      streak = 0;
      return;
    }
    usable++;
    const delta = (j) => Math.abs(p[6][j] + p[7][j] - p[0][j] - p[1][j]) / 2;
    const dx = (delta(0) * 16) / 9;
    if (dx > delta(1) && dx > 0.045) instant = true;
    if (++streak >= 3) {
      ready = true;
      if (z >= 0) temporal = true;
    }
  });
  return {
    instant: usable ? instant : null,
    temporal: ready ? temporal : null,
    usable,
    total,
  };
}
const external = require("./cauca5.json").map((item) => ({
  ...require("../work/cauca5/" + item.sha256 + ".json"),
  action: item.action,
}));
assert.equal(external.length, 100);
const groups = {
  s4: manifest.filter((r) => r.subject === 4),
  extension: manifest.filter((r) => r.subject === 4 && r.number > 12),
};
groups.external = external;
groups.four = external.filter((r) =>
  ["Fall backwards", "Sit down", "Kneel", "Pick up object"].includes(r.action),
);
const results = {};
for (const [name, rows] of Object.entries(groups)) {
  results[name] = [];
  for (const [step, mask] of [
    [1, 0],
    [2, 0],
    [1, 0.35],
    [2, 0.35],
  ]) {
    const scores = rows.map((r) => score(r, step, mask));
    const summary = { step, mask, total: 0, usable: 0 };
    for (const r of scores) {
      summary.total += r.total;
      summary.usable += r.usable;
    }
    for (const method of ["instant", "temporal"]) {
      const counts = { tp: 0, tn: 0, fp: 0, fn: 0, holdPos: 0, holdNeg: 0 };
      scores.forEach((s, i) => {
        const p = s[method],
          y = rows[i].label;
        counts[
          p === null
            ? y
              ? "holdPos"
              : "holdNeg"
            : (p === !!y ? "t" : "f") + (p ? "p" : "n")
        ]++;
      });
      summary[method] = counts;
    }
    results[name].push(summary);
  }
}
const inventory = manifest.map((r) => [r.sha256, r.samples.length, r.label]);
fs.writeFileSync(
  "outputs/temporal-trial.json",
  JSON.stringify({ inventory, results }) + "\n",
);
console.log(results.s4[0], results.extension[0]);
