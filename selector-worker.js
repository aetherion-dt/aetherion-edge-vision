// Check every fold locally before releasing any individual example to the UI.
"use strict";
importScripts(
  "plume-core.js",
  "warehouse-core.js",
  "zoom-core.js",
  "zoom-counts.js",
  "zoom-route.js",
  "selector-counts.js",
);
const { check } = ZoomCore;
const C = PlumeCore,
  S = SelectorCounts,
  R = ZoomRoute,
  T = ZoomCounts;
const limit = 1140;
let rows = null,
  models = null;
function summary(r, n) {
  const a = r.both.residual,
    b = r.both.full,
    small = r.low;
  const [pair, cam, frame] = rows[n];
  return [
    pair,
    cam,
    frame,
    T.count(small),
    T.count(small & a),
    T.count(small & b),
    T.count(small & b & ~a),
    T.count(small & a & ~b),
  ];
}
async function load(report) {
  check(
    !rows &&
      report.input.plan === R.plan &&
      report.input.parent === ZoomCore.plan &&
      report.models.length === 2 &&
      report.allFitExcluded === true &&
      report.scale === 15,
  );
  const data = await C.json(
    "outputs/zoom-proposals.json",
    report.input.recordsSHA256,
  );
  check(data.plan === ZoomCore.plan && data.rows.length === limit);
  rows = data.rows;
  const catalog = [];
  for (const [m, model] of report.models.entries()) {
    const list = [];
    const text = S.verify(rows, model, m, (r, n) => list.push(summary(r, n)));
    check(
      (await C.sha(new TextEncoder().encode(text))) === model.decisionSHA256,
    );
    catalog.push(list);
    postMessage({ checked: m + 1 });
  }
  models = report.models;
  postMessage({ catalog });
}
function inspect({ detector, index, stamp }) {
  check(
    models &&
      [0, 1].includes(detector) &&
      Number.isInteger(index) &&
      index >= 0 &&
      index < limit,
  );
  const row = rows[index];
  const r = S.evaluate(row, detector, models[detector].folds[row[0]]);
  // Only small references. The positions are visible rectangles in the synthetic frame.
  const points = [];
  r.ref.forEach((box, j) => {
    const bit = 1 << j;
    if (!(r.low & bit)) return;
    const flags = (left, right) =>
      Number((r.x.a[left].hit & bit) !== 0) +
      2 * Number((r.x.b[right].hit & bit) !== 0);
    points.push({
      box,
      number: j + 1,
      prev: flags(...r.routes.residual),
      next: flags(...r.routes.full),
      possible: r.opportunity.findIndex((v) => v & bit),
      shared: ZoomCore.ids.map((k) => flags(k + 1, k + 1)),
    });
  });
  const extra = ([a, b]) => r.x.a[a].extra + r.x.b[b].extra;
  const detail = {
    index,
    detector,
    points,
    view: row.slice(0, 3),
    picks: [r.routes.residual, r.routes.full],
    scores: r.d.map((o) => o.scores.full),
    base: r.d.map((_, side) => row[4][side][3][detector][0]),
    unmatched: [extra(r.routes.residual), extra(r.routes.full)],
    extras: ZoomCore.ids.map((j) => extra([j + 1, j + 1])),
  };
  postMessage({ stamp, detail });
}
onmessage = async ({ data }) => {
  try {
    if (data.report) await load(data.report);
    else inspect(data);
  } catch {
    rows = models = null;
    postMessage({ failed: true });
  }
};
