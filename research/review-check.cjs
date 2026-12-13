// Reuse the browser rule and keep the persistence duration close to 0.4 s.
const fs = require("node:fs"),
  path = require("node:path"),
  assert = require("node:assert/strict");
const { fallSeries } = require("../fall-series.js");
const results = [];
for (const clip of ["fall", "masked", "sit"]) {
  const rows = JSON.parse(
    fs.readFileSync(path.join(__dirname, "../media", clip + ".json")),
  );
  for (const hz of [20, 10, 5]) {
    for (let offset = 0; offset < 20 / hz; offset++) {
      const data = rows.filter((_, i) => i % (20 / hz) === offset);
      const r = fallSeries(data, Math.round(0.4 * hz));
      results.push({
        clip,
        hz,
        offset,
        samples: r.length,
        positive: r.filter((x) => x[1].length).length,
        unknown: r.filter((x) => !x[3]).length,
        first: r.find((x) => x[1].length)?.[0] ?? null,
      });
    }
  }
}
assert.deepEqual(
  results
    .filter((x) => x.hz === 20)
    .map((x) => [x.samples, x.positive, x.unknown]),
  [
    [117, 12, 0],
    [117, 0, 57],
    [126, 0, 0],
  ],
);
console.log(JSON.stringify(results, null, 2));
