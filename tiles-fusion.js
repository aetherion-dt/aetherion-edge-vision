// SPDX-License-Identifier: Apache-2.0
// SCAHI core, Copyright (c) 2026 Fraunhofer IOSB.
// Adapted in 2026 by Aetherion Co., Ltd. from the Apache-2.0 CPU implementation
// at beckerio/scahi e30796121b7b0fc8ee736c7c6632a2427c8ee098,
// scahi/fusion/scalespace.py. See research/scahi-NOTICE.txt and LICENSE.
// S. Becker, J. Bayer, D. Münch, W. Hübner. When Does Sliced Inference Pay Off?
// Resolution, Tiling and Dense Fusion for Small Object Detection.
// arXiv:2611.12657, 2026.
// Changes: person-only JS implementation, fixed F2/F3 settings, five passes,
// sparse JS maps, peak queries by scale bin and stable output tie breaks.
// NMS and evaluation use the project's own frozen tiles protocol.
((root, factory) => {
  const api = factory();
  if (typeof module === "object" && module.exports) module.exports = api;
  else root.TileFusion = api;
})(globalThis, () => {
  "use strict";
  const MAX = 8192,
    eps = 1e-6,
    cap = 24;
  function requireValid(ok) {
    if (!ok) throw new RangeError("Invalid tile geometry or person scores");
  }
  function views(w, h) {
    requireValid(
      [w, h].every((n) => Number.isInteger(n) && n >= 2 && n <= 8189),
    );
    const dx = Math.floor((w * 5 + 8) / 9),
      dy = Math.floor((h * 5 + 8) / 9);
    return [
      [0, 0, w, h],
      [0, 0, dx, dy],
      [w - dx, 0, w, dy],
      [0, h - dy, dx, h],
      [w - dx, h - dy, w, h],
    ];
  }
  const iou = (a, b) => {
    const area =
      Math.max(0, Math.min(a[2], b[2]) - Math.max(a[0], b[0])) *
      Math.max(0, Math.min(a[3], b[3]) - Math.max(a[1], b[1]));
    return (
      area /
      ((a[2] - a[0]) * (a[3] - a[1]) + (b[2] - b[0]) * (b[3] - b[1]) - area)
    );
  };
  function nms(rows) {
    const selected = [],
      prior = [];
    for (const row of [...rows].sort((a, b) => b[0] - a[0])) {
      const box = row.slice(1);
      if (prior.some((r) => iou(r, box) > 0.5)) continue;
      prior.push(box);
      selected.push(row);
      if (selected.length === cap) break;
    }
    return selected;
  }
  // Match the highest-overlap free annotation. Resolve ties by original order.
  function assign(refs, rows, cut = 0.5) {
    const out = new Array(refs.length).fill(-1);
    rows.forEach((r, index) => {
      let best = -1,
        quality = -1;
      const box = r.slice(1);
      for (let k = 0; k < refs.length; k++)
        if (out[k] === -1) {
          const score = iou(refs[k], box);
          if (score >= cut && score > quality) {
            quality = score;
            best = k;
          }
        }
      if (best >= 0) out[best] = index;
    });
    return out;
  }
  const unit = (x) => Math.max(0, Math.min(1, x));
  const rise = (x) => 0.5 - 0.5 * Math.cos(Math.PI * unit(x));
  const lower = Math.log2(6),
    upper = Math.log2(14),
    last = Math.log2(192);
  function validity(size) {
    const n = Math.log2(Math.max(size, eps));
    if (n >= last) return 1 - rise((n - last) / (8 - last));
    return rise(
      n < 3
        ? (0.5 * (n - lower)) / (3 - lower)
        : 0.5 + (0.5 * (n - 3)) / (upper - 3),
    );
  }
  function scaleWeights(sigma, gains) {
    const full = validity(sigma * gains[0]),
      part = validity(sigma * gains[1]);
    const total = Math.max(1, full + part);
    return [full / total, part / total];
  }
  const ramp = (d, w) =>
    Math.sin(Math.PI * 0.5 * unit(d / Math.max(w, eps))) ** 2;
  function edgeWeight(cx, cy, regions, pass) {
    if (pass === 0) return 1;
    const [, , W, H] = regions[0];
    let total = 0,
      mine = 0;
    for (let i = 1; i < regions.length; i++) {
      const [x, y, r, b] = regions[i];
      if (cx < x || cx > r || cy < y || cy > b) continue;
      const dx = 0.2 * (r - x),
        dy = 0.2 * (b - y);
      const xWeight =
        (x > 0 ? ramp(cx - x, dx) : 1) * (r < W ? ramp(r - cx, dx) : 1);
      const yWeight =
        (y > 0 ? ramp(cy - y, dy) : 1) * (b < H ? ramp(b - cy, dy) : 1);
      const v = xWeight * yWeight;
      total += v;
      if (i === pass) mine = v;
    }
    return mine / Math.max(total, 1e-12);
  }
  const even = (n) =>
    n - Math.floor(n) === 0.5 ? 2 * Math.round(n / 2) : Math.round(n);
  function points(pools, regions, gains, F3) {
    const data = [];
    pools.forEach((rows, pass) => {
      for (const [p, x, y, r, b] of rows) {
        const cx = (x + r) / 2,
          cy = (y + b) / 2,
          w = Math.max(r - x, 0.001),
          h = Math.max(b - y, 0.001);
        const sigma = Math.sqrt(w * h),
          scale = 5 * (Math.log2(Math.max(sigma, 2)) - 1) - 0.5;
        let weight = edgeWeight(cx, cy, regions, pass);
        if (F3) weight *= scaleWeights(sigma, gains)[pass ? 1 : 0];
        data.push({
          cx,
          cy,
          pass,
          scale,
          bin: even(scale),
          weight,
          p,
          m: weight * p,
          lw: Math.log(w),
          lh: Math.log(h),
          box: [cx - w / 2, cy - h / 2, cx + w / 2, cy + h / 2],
        });
      }
    });
    return data;
  }
  const clamp = (q) => Math.min(MAX - 1, Math.max(0, q));
  const key = (j, x, y) => (j * MAX + clamp(x)) * MAX + clamp(y);
  const sigmas = Array.from({ length: 66 }, (_, j) => 2 * 2 ** ((j + 0.5) / 5)),
    steps = sigmas.map((s) => Math.max(1, s / 5));
  // Interpolate each vote over its eight neighboring cells. The spatial grid
  // changes with scale, so compute the x/y indices anew for each scale bin.
  function splat(data) {
    const bins = new Map();
    for (const v of data) {
      const base = Math.floor(v.scale);
      for (let j = Math.max(0, base); j <= base + 1; j++) {
        const size = steps[j];
        const x = v.cx / size - 0.5,
          y = v.cy / size - 0.5,
          l = Math.floor(x),
          t = Math.floor(y);
        const mass = v.m * (j === base ? 1 - (v.scale - base) : v.scale - base);
        for (let a = l; a <= l + 1; a++)
          for (let b = t; b <= t + 1; b++) {
            const id = key(j, a, b),
              weight =
                mass *
                (l === a ? 1 - (x - l) : x - l) *
                (t === b ? 1 - (y - t) : y - t);
            bins.set(id, (bins.get(id) || 0) + weight);
          }
      }
    }
    return bins;
  }
  function peaks(data, W, H, gains, F3) {
    const field = splat(data),
      candidates = [];
    for (const [id, num] of field) {
      const j = Math.floor(id / (MAX * MAX)),
        step = steps[j],
        cx = ((Math.floor(id / MAX) % MAX) + 0.5) * step,
        cy = ((id % MAX) + 0.5) * step;
      const [w0, w1] = F3 ? scaleWeights(sigmas[j], gains) : [1, 1];
      // The four tiles form a complete cover of the image. The whole pass
      // also counts at the outermost cell centers just beyond its edge.
      const cover = w0 + (cx <= W && cy <= H ? w1 : 0),
        divisor = cover + eps;
      const value = num / divisor;
      field.set(id, value);
      if (value >= 0.001)
        candidates.push({ cx, cy, j, step, id, value, divisor, cover });
    }
    const maxima = candidates.filter(({ cx, cy, j, value }) => {
      for (let t = Math.max(j - 1, 0); t <= j + 1; t++) {
        const x = Math.floor(cx / steps[t]),
          y = Math.floor(cy / steps[t]);
        for (let a = x - 1; a <= x + 1; a++)
          for (let b = y - 1; b <= y + 1; b++)
            if (field.get(key(t, a, b)) > value) return false;
      }
      return true;
    });
    return maxima
      .sort((a, b) => b.value - a.value || a.id - b.id)
      .slice(0, 1000);
  }
  function fuse(pools, regions, F3, trace) {
    const [, , W, H] = regions[0];
    const gains = [
      640 / Math.max(W, H),
      640 / Math.max(regions[1][2], regions[1][3]),
    ];
    const data = points(pools, regions, gains, F3),
      byBin = new Map(),
      seen = new Set(),
      results = [];
    for (const v of data) {
      if (!byBin.has(v.bin)) byBin.set(v.bin, []);
      byBin.get(v.bin).push(v);
    }
    for (const peak of peaks(data, W, H, gains, F3)) {
      const { j, step, cx, cy, divisor } = peak,
        near = [];
      let top = null;
      for (let n = j - 1; n <= j + 1; n++)
        for (const v of byBin.get(n) ?? []) {
          if (
            Math.abs(v.cx - cx) > step * 1.5 ||
            Math.abs(v.cy - cy) > step * 1.5
          )
            continue;
          near.push(v);
          if (!top || v.m > top.m) top = v;
        }
      if (!top || seen.has(top) || top.m <= 0) continue;
      seen.add(top);
      // Group by overlap with the strongest member. Keep only the
      // largest contribution per pass in the final score.
      const best = [0, 0, 0, 0, 0],
        capacity = trace ? [0, 0, 0, 0, 0] : null;
      let probability = 0;
      let sum = 0,
        x = 0,
        y = 0,
        lw = 0,
        lh = 0;
      for (const v of near) {
        if (iou(top.box, v.box) < 0.5) continue;
        best[v.pass] = Math.max(best[v.pass], v.m);
        if (trace) {
          capacity[v.pass] = Math.max(capacity[v.pass], v.weight);
          probability = Math.max(probability, v.p);
        }
        sum += v.m;
        x += v.m * v.cx;
        y += v.m * v.cy;
        lw += v.m * v.lw;
        lh += v.m * v.lh;
      }
      if (sum <= 0) continue;
      const score = best.reduce((a, b) => a + b, 0) / divisor;
      const w = Math.exp(lw / sum),
        h = Math.exp(lh / sum);
      const left = x / sum - w / 2,
        topY = y / sum - h / 2;
      const a = Math.max(0, left),
        b = Math.max(0, topY),
        r = Math.min(W, left + w),
        z = Math.min(H, topY + h);
      if (a < r && b < z) {
        const row = [score, a, b, r, z];
        results.push(row);
        // Optional measurements on the exact same peaks, before truncation.
        // These are single-frame scalars, with no appearance or identity data.
        if (trace)
          trace.push({
            row,
            cover: peak.cover,
            sigma: sigmas[j],
            numerator: best.reduce((a, b) => a + b, 0),
            support: capacity.reduce((a, b) => a + b, 0),
            probability,
          });
      }
    }
    if (trace) {
      trace.sort((a, b) => b.row[0] - a.row[0]);
      if (trace.length > 500) trace.length = 500;
    }
    return results.sort((a, b) => b[0] - a[0]).slice(0, cap);
  }
  function rank(w, h, pools, record) {
    const regions = views(w, h);
    requireValid(Array.isArray(pools) && pools.length === 5);
    for (const rows of pools) {
      requireValid(Array.isArray(rows) && rows.length <= 8400);
      for (const r of rows) {
        requireValid(
          Array.isArray(r) && r.length === 5 && r.every(Number.isFinite),
        );
        const [s, x, y, b, c] = r;
        requireValid(
          s >= 0.005 &&
            s <= 1 &&
            0 <= x &&
            x < b &&
            b <= w &&
            0 <= y &&
            y < c &&
            c <= h,
        );
      }
    }
    return {
      whole: nms(pools[0]),
      tiles: nms(pools.slice(1).flat()),
      nms: nms(pools.flat()),
      F2: fuse(pools, regions, false, record ? (record.F2 = []) : null),
      F3: fuse(pools, regions, true, record ? (record.F3 = []) : null),
    };
  }
  return Object.freeze({ views, iou, assign, rank });
});
