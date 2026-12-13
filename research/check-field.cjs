const assert = require("node:assert/strict");
const { fieldRows } = require("../track");
const db = require("../outputs/field.json");
const refs = require("../outputs/field-points.json");
for (const [name, raw] of Object.entries(db)) {
  const pair = [0, 1].map((i) => fieldRows(raw, i));
  const falls = pair.map(
    (rows) =>
      rows.find((r) => r.people.some((p) => p.state === "fall"))?.t ?? null,
  );
  const heads = pair.map(
    (rows) =>
      (refs[name] || []).filter(([x, y], j) => {
        const hit = rows
          .find((r) => r.t === j / 2)
          .hats.find((b) => b.x <= x && x <= b.r && b.y <= y && y <= b.d);
        return hit?.label === (name === "site" ? "no-helmet" : "helmet");
      }).length,
  );
  for (const rows of pair)
    for (const r of rows)
      assert.equal(new Set(r.people.map((p) => p.id)).size, r.people.length);
  if (name === "paired") assert.deepEqual(falls, [null, 2.8]);
  if (name === "fall") assert.deepEqual(falls, [2.8, 2.8]);
  if (name === "ppe") assert.deepEqual(falls, [3.4, null]);
  if (name === "site") assert.deepEqual(heads, [4, 5]);
  if (name === "helmet") assert.deepEqual(heads, [16, 16]);
  console.log(name, { falls, heads });
}
// Sparse, manually chosen torso samples at 1 Hz. Not a full MOT annotation.
const paths = [
  [
    "hall",
    1,
    [
      [165, 315],
      [534, 298],
      [755, 291],
      [835, 288],
      [827, 285],
      [824, 277],
      [839, 270],
    ],
  ],
  [
    "hall",
    3,
    [
      [98, 327],
      [295, 325],
      [470, 319],
      [601, 306],
      [693, 308],
    ],
  ],
  [
    "works",
    0,
    [
      [782, 323],
      [780, 325],
      [780, 323],
    ],
  ],
  [
    "works",
    4,
    [
      [781, 326],
      [779, 326],
      [771, 322],
      [720, 329],
    ],
  ],
  [
    "works",
    4,
    [
      [843, 311],
      [841, 314],
      [831, 321],
      [822, 333],
    ],
  ],
];
for (let i = 0; i < 2; i++) {
  let links = 0,
    total = 0;
  for (const [k, t, points] of paths) {
    const rows = fieldRows(db[k], i);
    const ids = points.map(([x, y], j) => {
      const boxes = rows
        .find((r) => r.t === t + j)
        .people.filter((p) => p.x <= x && x <= p.r && p.y <= y && y <= p.d);
      return boxes.length === 1 ? boxes[0].id : null;
    });
    for (let j = 1; j < ids.length; j++) {
      total++;
      if (ids[j] != null && ids[j] === ids[j - 1]) links++;
    }
    console.log(k, ids);
  }
  console.log({ links, total });
}
