// Run with Node from the repository root. This reads the same inputs as watch.html.
const assert = require("node:assert/strict"),
  fs = require("node:fs"),
  crypto = require("node:crypto");
const c = require("../watch-core.js"),
  data = require("../outputs/watch.json"),
  text = require("../outputs/watch-search.json");
const results = { schema: 1, scenes: {}, pose: [], queries: [] };
const sum = (v) => v.reduce((n, x) => n + x, 0);
for (const [k, r] of Object.entries(data.cases)) {
  assert.equal(
    crypto
      .createHash("sha256")
      .update(fs.readFileSync("media/watch/" + k + ".mp4"))
      .digest("hex"),
    r.clip,
  );
  assert(!("ref" in r));
  for (const [m, frames] of r.boxes.entries()) {
    assert.equal(frames.length, 50);
    for (const [i, f] of frames.entries()) {
      for (const b of f) {
        assert(b.every((v) => v >= 0 && v <= 1));
        assert(b[4] >= data.cuts[m]);
        assert(b[0] < b[2] && b[1] < b[3]);
      }
      if (r.labels) assert(r.matched[m][i] <= Math.min(r.labels[i], f.length));
    }
  }
  const paths = [];
  for (const drop of [false, true]) {
    const counts = [];
    for (const bridge of [false, true]) {
      const f = c.series(r.boxes[0], bridge, drop);
      f.forEach((frame, i) => {
        assert.equal(new Set(frame.map((p) => p.id)).size, frame.length);
        assert.equal(
          frame.length,
          drop && i % 5 === 2 ? 0 : r.boxes[0][i].length,
        );
      });
      counts.push(new Set(f.flat().map((p) => p.id)).size);
    }
    paths.push({ drop, consecutive: counts[0], motion: counts[1] });
  }
  results.scenes[k] = {
    labels: r.labels ? sum(r.labels) : null,
    matches: r.matched?.map(sum) ?? null,
    paths,
  };
}
const b = [0.5, 0.5, 0.6, 0.8, 0.9],
  a = Array.from({ length: 6 }, () => [b]);
assert.equal(c.zone(c.series(a), 0.4).at(-1).events.length, 1);
a[2] = [];
assert.equal(c.zone(c.series(a), 0.4).at(-1).events.length, 0);
assert.equal(c.series(a)[3][0].id, 1);
assert.equal(c.series(a, false)[3][0].id, 2);
for (const name of ["fall", "sit", "pickup"])
  for (const hz of [20, 5])
    for (const mask of [false, true]) {
      const rows = c.pose(require("../media/" + name + ".json"), hz, mask);
      assert(rows.every((x) => !x.hold || (!x.instant && !x.temporal)));
      if (mask)
        assert(
          rows
            .filter((x) => x.time >= 1.8 && x.time < 2.8)
            .every((x) => x.hold),
        );
      const first = (key) => rows.find((x) => x[key])?.time ?? null;
      results.pose.push({
        name,
        hz,
        mask,
        n: rows.length,
        instant: first("instant"),
        temporal: first("temporal"),
        instantHold: rows.filter((x) => x.hold).length,
        temporalHold: rows.filter((x) => !x.enough).length,
      });
    }
assert.equal(text.rows.length, 12);
for (const { query, clips } of text.rows) {
  const list = Object.entries(clips)
    .map(([key, row]) => {
      assert(row.length === 10 && row.every(Number.isFinite));
      return [key, Math.max(...row), row.indexOf(Math.max(...row))];
    })
    .sort((x, y) => y[1] - x[1]);
  results.queries.push({ query, top: list[0][0], second: list[0][2] });
}
assert.deepEqual(
  Object.values(results.scenes).map((x) => x.labels),
  [400, null, 210, 394],
);
assert.deepEqual(results.scenes.G340.matches, [59, 73]);
assert.deepEqual(data.cases.G423.links, {
  pairs: 21,
  correct: [0, 21],
  wrong: [0, 0],
});
const dest = "outputs/watch-review.json";
if (process.argv.includes("--write"))
  fs.writeFileSync(dest, JSON.stringify(results, null, 2) + "\n");
else assert.deepEqual(results, JSON.parse(fs.readFileSync(dest)));
console.log("Verified 4 clips, 12 pose conditions and 12 multilingual queries");
