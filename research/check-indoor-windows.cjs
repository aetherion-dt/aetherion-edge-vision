// Independent browser math also runs with Node. No downloads or GPU.
const assert = require("node:assert/strict");
const fs = require("node:fs");
const hash = require("node:crypto").createHash;
const read = (n) =>
  JSON.parse(
    fs.readFileSync(__dirname + "/../outputs/indoor-" + n + ".json", "utf8"),
  );
(async () => {
  const m = await import("../indoor-window-core.js");
  const base = read("study"),
    trace = read("traces"),
    out = read("windows");
  const input = base.passes[0].sessions;
  const prior = hash("sha256")
    .update(fs.readFileSync(__dirname + "/../outputs/indoor-study.json"))
    .digest("hex");
  const map = m.confirm(input, trace, prior, out);
  assert.equal(map.size, 30);
  assert.deepEqual(m.bounds("middle35", input[21]), [8, 43]);
  assert.deepEqual(m.bounds("last35", input[21]), [16, 51]);
  assert.deepEqual(m.bounds("last35", input[30]), [0, 35]);
  assert.deepEqual(
    [0, 49, 50, 51, 9950, 9999, 10000].map((s) => m.quantize(s, "hundredth")),
    [0, 0, 100, 100, 10000, 10000, 10000],
  );
  assert.equal(m.quantize(2499, "cut"), 0);
  assert.equal(m.quantize(2500, "cut"), 2500);
  assert.throws(() => m.quantize(2500, "other"));
  assert.throws(() => m.bounds("middle5", input[0]));
  for (const span of ["whole", "first35"]) {
    let last = 0;
    const hist = m.enumerate(map.get(span + ".exact").design, (n) => {
      assert(n > last);
      last = n;
    });
    assert.equal(last, 2310);
    m.verifyHistogram(hist, out.diagnostic[span]);
    const broken = structuredClone(hist);
    broken.C.at(-1)[1] += 1;
    assert.throws(() => m.verifyHistogram(broken, out.diagnostic[span]));
    console.log(
      span,
      Object.entries(hist)
        .map(([k, v]) => k + " " + v.length)
        .join(", "),
    );
  }
  const broken = structuredClone(out);
  broken.conditions["first35.exact"].scores.C[0] += 1;
  assert.throws(() => m.confirm(input, trace, prior, broken));
  const gap = structuredClone(trace);
  gap.records[21].sensor[49] = null;
  assert.throws(() => m.confirm(input, gap, prior, out));
  assert.throws(() => m.confirm(input, trace, "stale", out));
  console.log(
    "30 conditions, 3960 signed scores, 10 distribution checks passed",
  );
})().catch((e) => {
  console.error(e);
  process.exitCode = 1;
});
