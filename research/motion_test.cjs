const test = require("node:test");
const assert = require("node:assert/strict");
const link = require("./motion_link.cjs");
const box = (x, p = 0.8) => [p, x, 0, x + 10, 25];
const ids = (frames) => link(frames).map((row) => row.map((b) => b[0]));

test("crossing trajectories survive reversed detector order", () => {
  const frames = [
    [box(0), box(18)],
    [box(5), box(13)],
    [box(8), box(10)],
    [box(3), box(15)],
  ];
  assert.deepEqual(ids(frames), [
    [1, 2],
    [1, 2],
    [2, 1],
    [2, 1],
  ]);
  assert.deepEqual(link(frames).slice(0, 2), link(frames.slice(0, 2)));
});
test("weak observations cannot spawn tracks or consume one twice", () => {
  assert.deepEqual(
    ids([[box(0, 0.2)], [box(0)], [box(0, 0.2), box(2)], [box(2, 0.2)]]),
    [[], [1], [1], [1]],
  );
});
test("two missing samples are allowed, three expire the track", () => {
  assert.deepEqual(ids([[box(1)], [], [], [box(1)], [], [], [], [box(1)]]), [
    [1],
    [],
    [],
    [1],
    [],
    [],
    [],
    [2],
  ]);
});
test("each window starts fresh and input is unchanged", () => {
  const f = [[box(9), box(1)]],
    copy = structuredClone(f);
  assert.deepEqual(ids(f), [[1, 2]]);
  assert.deepEqual(ids([[box(1)]]), [[1]]);
  assert.deepEqual(f, copy);
});
test("additional windows share the stated comparison denominators", () => {
  const report = require("./motion-counts.json");
  for (const [model, expected] of [
    ["RT-DETRv4-S", [27, 32, 39, 110]],
    ["YOLO26s", [17, 18, 19, 110]],
  ]) {
    const counts = [0, 0, 0, 0];
    for (const cam of [17, 24])
      for (const start of [140, 210, 320]) {
        const get = (m) => report.results[`${cam}@${start}-${model}-${m}`];
        const base = get("bands"),
          candidate = get("motion");
        const [a, n] = base.vs_bands_common,
          [b, k] = candidate.vs_bands_common;
        assert.equal(n, k);
        for (const row of [base, candidate]) {
          assert.equal(row.totals.paired, row.totals.changed + row.totals.kept);
          assert.ok(row.vs_bands_common[0] <= n && n <= row.totals.paired);
        }
        counts[0] += a;
        counts[1] += b;
        counts[2] += n;
        counts[3] += base.totals.reference;
      }
    assert.deepEqual(counts, expected);
  }
  assert.deepEqual(report.illustration.distinct_local_numbers, [
    { bands: 5, motion: 1 },
  ]);
});
