// Fetch identity-free model outputs only on request. The interface sends no images.
"use strict";
importScripts(
  "plume-core.js",
  "warehouse-core.js",
  "zoom-core.js",
  "zoom-counts.js",
);
const Z = ZoomCore,
  T = ZoomCounts;
let rows = null;
const sceneKeys = [0, 1, 2, 3];
function inBand(masks, g) {
  return g === 4 ? masks[0] | masks[1] | masks[2] : masks[g];
}
function rawFrame(row, m, rule, group) {
  const x = T.comparePair(row, m, rule);
  const chosen = x.slots[4];
  const bits = inBand(x.masks, group);
  const frame = row[2];
  // All 15 positions are kept in the denominator even if some have no candidates.
  const left = x.a[chosen[0]],
    right = x.b[chosen[1]];
  const detail = row[3].map((box, j) => {
    const flag = 1 << j;
    const leftHit = !!(flag & left.hit),
      rightHit = !!(flag & right.hit);
    const shared = Z.ids.reduce(
      (v, k) => v + Number(!!(flag & x.a[k + 1].hit & x.b[k + 1].hit)),
      0,
    );
    return {
      box,
      focus: !!(flag & bits),
      left: leftHit,
      right: rightHit,
      shared,
    };
  });
  const uv = detail.reduce((n, p) => n + (p.focus ? p.shared : 0), 0);
  const hits = T.count(bits & left.hit & right.hit);
  return {
    frame,
    chosen,
    refs: detail,
    hits,
    base15: uv,
    labels: T.count(bits),
    extras: [left.extra, right.extra],
    bothFull: T.count(x.a[0].hit & x.b[0].hit & bits),
  };
}
function inspect(data) {
  const { m, rule, g, scene, camera, id } = data;
  Z.check(
    rows &&
      [0, 1].includes(m) &&
      T.keys.includes(rule) &&
      [0, 1, 2, 3, 4].includes(g) &&
      sceneKeys.includes(scene),
  );
  const local = rows.filter((r) => r[0] === scene);
  const cameras = Array.from(new Set(local.map((r) => r[1])));
  const selected = cameras.includes(camera) ? camera : cameras[0];
  const slice = local.filter((r) => r[1] === selected);
  const frames = slice.map((r) => rawFrame(r, m, rule, g));
  Z.check(frames.length === 15);
  postMessage({ id, frames, cameras, scene, camera: selected });
}
async function load(info) {
  Z.check(!rows && /^[0-9a-f]{64}$/.test(info.dataSHA256));
  const data = await PlumeCore.json(
    "outputs/zoom-proposals.json",
    info.dataSHA256,
  );
  Z.check(
    data.plan === Z.plan &&
      data.rows.length === info.population.pairs &&
      data.secondRunChanges.length === info.changedViews,
  );
  const total = T.audit(data.rows, info, (current) =>
    postMessage({ progress: current }),
  );
  rows = data.rows;
  postMessage({ verified: total });
}
onmessage = async ({ data }) => {
  try {
    if (data.info) await load(data.info);
    else inspect(data);
  } catch {
    rows = null;
    postMessage({ failed: true });
  }
};
