// Run without arguments for deterministic synthetic proposal controls.
// --pipe accepts sparse candidates only. No networking, pictures or file access.
"use strict";
const assert = require("node:assert/strict");
const fusion = require("../tiles-fusion.js"),
  bound = require("../tiles-bounds.js");
function processOne(width, height, boxes) {
  const trace = {};
  const initial = fusion.rank(width, height, boxes, trace);
  const variants = bound.compare(trace.F3);
  assert.deepEqual(initial.F3, variants.ranks.F3);
  for (const key of ["F2", "F3"])
    assert.deepEqual(
      trace[key].slice(0, 24).map((r) => r.row),
      initial[key],
    );
  return { initial, trace, variants };
}
function controls() {
  const empty = () => [[], [], [], [], []];
  const square = (x, y, n, p) => [
    p,
    x - n / 2,
    y - n / 2,
    x + n / 2,
    y + n / 2,
  ];
  function one(x, y, n, p, pass) {
    const boxes = empty();
    boxes[pass] = [square(x, y, n, p)];
    return processOne(1920, 1080, boxes);
  }
  const tiny = one(441, 310, 10.5, 0.7, 1);
  assert.equal(tiny.trace.F3[0].cover, 0);
  assert(tiny.initial.F3[0][0] > 10000);
  assert.equal(tiny.variants.ranks.omit.length, 0);
  assert(tiny.variants.ranks.aligned[0][0] < 0.7);
  const wider = one(860, 500, 700, 0.88, 0);
  assert(wider.trace.F3[0].cover > 0);
  assert(wider.initial.F3[0][0] > 1);
  assert(wider.variants.ranks.omit[0][0] > 1);
  const large = one(860, 500, 750, 0.88, 0);
  assert.equal(large.trace.F3[0].cover, 0);
  assert.deepEqual(one(860, 500, 770, 0.88, 0).initial.F3, []);
  assert.deepEqual(one(441, 310, 9, 0.7, 1).initial.F3, []);
  const examples = [tiny, wider, large, processOne(1920, 1080, empty())];
  for (const [x, y, crop] of [
    [30, 30, 1],
    [1890, 30, 2],
    [30, 1050, 3],
    [1890, 1050, 4],
    [853, 510, 1],
    [1067, 600, 4],
    [960, 540, 4],
  ]) {
    const boxes = empty();
    boxes[0] = [square(x, y, 60, 0.94)];
    boxes[crop] = [square(x, y, 57, 0.79)];
    examples.push(processOne(1920, 1080, boxes));
  }
  for (const item of examples) {
    const { trace, variants } = item;
    for (const method of bound.methods)
      variants.orders[method].forEach((id, idx) => {
        const pre = trace.F3[id],
          post = variants.ranks[method][idx];
        assert.deepEqual(post.slice(1), pre.row.slice(1));
        if (["aligned", "floor"].includes(method))
          assert(post[0] <= pre.probability + 1e-12);
      });
  }
  const u = tiny.trace.F3[0];
  const tie = bound.compare([u, { ...u, row: [u.row[0], 1, 1, 2, 2] }]);
  assert.deepEqual(tie.orders.aligned, [0, 1]);
  assert.deepEqual(tie.orders.floor, [0, 1]);
  assert.throws(() => bound.scores({ ...u, probability: 0 }));
  assert.throws(() => bound.scores({ ...u, cover: -0.1 }));
  assert.throws(() => bound.scores({ ...u, numerator: Infinity }));
  console.log(
    "Synthetic controls passed for two scale boundaries, nonzero coverage, corners, seams and ties",
  );
}
if (process.argv[2] === "--pipe") {
  const lines = require("node:readline").createInterface({
    input: process.stdin,
    crlfDelay: Infinity,
    terminal: false,
  });
  lines.on("line", (line) => {
    const { width, height, boxes } = JSON.parse(line);
    process.stdout.write(
      JSON.stringify(processOne(width, height, boxes)) + "\n",
    );
  });
} else controls();
