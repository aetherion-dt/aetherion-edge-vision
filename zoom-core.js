// Matching and one-window selection, shared by the UI and two isolated workers.
((host, factory) => {
  if (typeof module === "object" && module.exports)
    module.exports = factory(require("./warehouse-core.js"));
  else host.ZoomCore = factory(host.WarehouseCore);
})(globalThis, (H) => {
  "use strict";
  const plan =
      "15ae54835db71772b9b219771d0508a1d7dea1385e5e9d36d68c49d7a84d16ec",
    gallery =
      "2e3ed9e42b68ede576e088c6f6a896c4a336c652a2399378fc1ba532e10bf012",
    limits = [350000, 500000],
    names = ["YOLO26s", "RF-DETR Seg Nano"],
    W = 1920,
    Ht = 1080,
    S = 480,
    N = 15,
    FULL = -1,
    ALL = N,
    tiles = Array.from({ length: N }, (_, i) => [
      360 * (i % 5),
      300 * Math.floor(i / 5),
    ]),
    distance = tiles.map(([x, y]) => (x - 720) ** 2 + (y - 300) ** 2),
    ids = tiles.map((_, i) => i);
  const check = (value) => {
    if (!value) throw new RangeError("Unexpected crop input");
  };
  function choose(scores) {
    check(scores.length === N);
    let k = 0;
    for (let i = 1; i < N; i++)
      if (
        scores[i] > scores[k] ||
        (scores[i] === scores[k] && distance[i] < distance[k])
      )
        k = i;
    return k;
  }
  function luma(rgb) {
    check(rgb.length === W * Ht * 3);
    const buf = new Uint8Array(320 * 180);
    for (let y = 0; y < 180; y++)
      for (let x = 0; x < 320; x++) {
        let value = 4608;
        for (let row = 0; row < 6; row++) {
          let k = ((y * 6 + row) * W + x * 6) * 3;
          for (let i = 0; i < 6; i++, k += 3)
            value += 77 * rgb[k] + 150 * rgb[k + 1] + 29 * rgb[k + 2];
        }
        buf[y * 320 + x] = Math.floor(value / 9216);
      }
    return buf;
  }
  function motion(prior, now) {
    check(prior.length === 320 * 180 && now.length === prior.length);
    const out = new Uint8Array(prior.length);
    for (let i = 0; i < out.length; i++)
      out[i] = Math.min(63, Math.max(0, Math.abs(prior[i] - now[i]) - 14));
    return out;
  }
  function remaining(activity, boxes, limit) {
    const result = activity.slice();
    const index = (n, end) =>
      Math.max(0, Math.min(end, Math.ceil((n - 3000) / 6000)));
    for (const [x, y, r, b, p] of boxes) {
      if (p < limit) break;
      const a = index(x - 6000, 320),
        c = index(r + 6000, 320),
        d = index(b + 6000, 180);
      for (let ty = index(y - 6000, 180); ty < d; ty++)
        result.fill(0, ty * 320 + a, ty * 320 + c);
    }
    return result;
  }
  function totals(activity) {
    check(activity.length === 320 * 180);
    return tiles.map(([x, y]) => {
      let sum = 0;
      for (let j = y / 6 + 4; j < y / 6 + 76; j++)
        for (let k = j * 320 + x / 6 + 4, end = k + 72; k < end; k++)
          sum += activity[k];
      return sum;
    });
  }
  const decode64 = (s) => Uint8Array.from(atob(s), (c) => c.charCodeAt(0));
  function touches(b, t) {
    const [x, y] = tiles[t],
      r = x + S,
      bottom = y + S;
    return (
      (x > 0 && b[0] <= (x + 2) * 1000) ||
      (y > 0 && b[1] <= (y + 2) * 1000) ||
      (r < W && b[2] >= (r - 2) * 1000) ||
      (bottom < Ht && b[3] >= (bottom - 2) * 1000)
    );
  }
  function duplicate(a, b) {
    return 3 * H.inter(a, b) > H.area(a) + H.area(b);
  }
  // The chosen window can only add predictions. Never replace a full-view box.
  function merge(slots, choice, cut) {
    const kept = [],
      pool = [];
    slots[0].forEach((b, j) => {
      if (b[4] >= cut) kept.push({ b, t: FULL, j });
    });
    if (choice === FULL) return kept;
    for (const t of choice === ALL ? ids : [choice]) {
      slots[t + 1].forEach((b, j) => {
        if (b[4] >= cut && !touches(b, t)) pool.push({ b, t, j });
      });
    }
    pool.sort((p, q) => q.b[4] - p.b[4]);
    for (const z of pool)
      if (!kept.some((o) => duplicate(z.b, o.b))) kept.push(z);
    return kept;
  }
  function match(ref, kept, iou = 50) {
    return H.match(
      ref.map((b) => b.map((v) => v * 1000)),
      kept.map((v) => v.b),
      iou,
    );
  }
  function run(ref, views, t, m) {
    const slots = views.map((v) => v?.boxes || []);
    const cut = limits[m],
      kept = merge(slots, t, cut),
      full = kept.filter((k) => k.t === FULL);
    const result = { kept, full, extra: kept.length - full.length };
    if (!ref) return result;
    const hits = match(ref, kept),
      byBox = kept.map((_, j) => hits.indexOf(j)),
      before = byBox.slice(0, full.length).filter((k) => k !== -1).length,
      after = byBox.filter((k) => k !== -1).length;
    return {
      ...result,
      hits,
      byBox,
      before,
      after,
      unmatched: kept.length - after,
    };
  }
  function even(x) {
    const lo = Math.floor(x);
    return x - lo === 0.5 ? lo + (lo & 1) : Math.round(x);
  }
  function axis(src, n, keep) {
    const low = new Int32Array(n),
      high = new Int32Array(n),
      frac = new Int32Array(n);
    for (let i = 0; i < n; i++) {
      const u = Math.fround((i + 0.5) * (src / n) - 0.5),
        k = Math.floor(u);
      low[i] = Math.max(0, k);
      high[i] = Math.min(src - 1, k + 1);
      frac[i] = !keep && (k < 0 || k >= src - 1) ? 0 : even((u - k) * 2048);
      if (k >= src - 1) low[i] = src - 1;
    }
    return { low, high, frac };
  }
  function pixels(rgb, m, t) {
    check(
      rgb.length === W * Ht * 3 &&
        (m === 0 || m === 1) &&
        (t === FULL || ids.includes(t)),
    );
    if (m === 0 && t === FULL) return H.pixels(rgb, false);
    const [left, top] = t === FULL ? [0, 0] : tiles[t],
      n = m ? 312 : 640;
    const sx = axis(t === FULL ? W : S, n, false),
      sy = axis(t === FULL ? Ht : S, n, true),
      out = new Uint8Array(n * n * 3);
    // Mirror the integer, separable INTER_LINEAR path used by the CPU study.
    let o = 0;
    for (let y = 0; y < n; y++) {
      const y0 = ((sy.low[y] + top) * W + left) * 3,
        y1 = ((sy.high[y] + top) * W + left) * 3,
        fy = sy.frac[y];
      for (let x = 0; x < n; x++) {
        const a = sx.low[x] * 3,
          b = sx.high[x] * 3,
          fx = sx.frac[x];
        for (let k = 0; k < 3; k++) {
          const v = (rgb[y0 + a + k] * (2048 - fx) + rgb[y0 + b + k] * fx) >> 4;
          const w = (rgb[y1 + a + k] * (2048 - fx) + rgb[y1 + b + k] * fx) >> 4;
          out[o++] = (((v * (2048 - fy)) >> 16) + ((w * fy) >> 16) + 2) >> 2;
        }
      }
    }
    return out;
  }
  function tensor(px, m) {
    if (!m) return H.chw(px);
    const n = 312 * 312,
      data = new Float32Array(n * 3);
    check(px.length === n * 3);
    const center = [0.485, 0.456, 0.406].map(Math.fround),
      sd = [0.229, 0.224, 0.225].map(Math.fround);
    for (let k = 0; k < 3; k++)
      for (let i = 0; i < n; i++)
        data[k * n + i] =
          Math.fround(Math.fround(px[i * 3 + k] / 255) - center[k]) / sd[k];
    return data;
  }

  function maskData(logits, i) {
    let result = "";
    const start = i * 78 * 78;
    for (let o = 0; o < 78 * 78; o += 8) {
      let byte = 0;
      for (let k = 0; k < 8 && o + k < 78 * 78; k++) {
        const value = logits[start + o + k];
        check(Number.isFinite(value));
        if (value > 0) byte |= 128 >> k;
      }
      result += String.fromCharCode(byte);
    }
    return btoa(result);
  }
  function decode(m, view, t) {
    const rows = [],
      isFull = t === FULL,
      [ox, oy] = isFull ? [0, 0] : tiles[t],
      w = isFull ? W : S,
      h = isFull ? Ht : S;
    const add = (x, y, right, bottom, p, j) => {
      check(
        [x, y, right, bottom, p].every(Number.isFinite) && p >= 0 && p <= 1,
      );
      const scale = (k, width, offset) =>
        even(Math.max(0, Math.min(1, k)) * width * 1000) + offset * 1000;
      const b = [
        scale(x, w, ox),
        scale(y, h, oy),
        scale(right, w, ox),
        scale(bottom, h, oy),
        even(p * 1e6),
      ];
      if (b[4] >= 250000 && b[0] < b[2] && b[1] < b[3]) rows.push({ b, j });
    };
    if (m === 1) {
      const { dets, labels, masks } = view;
      check(
        dets.dims.join() === "1,100,4" &&
          labels.dims.join() === "1,100,91" &&
          masks.dims.join() === "1,100,78,78",
      );
      check(
        dets.data.every(Number.isFinite) && labels.data.every(Number.isFinite),
      );
      const order = Array.from({ length: 9100 }, (_, j) => j).sort(
        (a, b) => labels.data[b] - labels.data[a],
      );
      for (const k of order.slice(0, 100))
        if (k % 91 === 1) {
          const j = Math.floor(k / 91),
            [x, y, u, v] = dets.data.subarray(j * 4, j * 4 + 4);
          add(
            x - u / 2,
            y - v / 2,
            x + u / 2,
            y + v / 2,
            1 / (1 + Math.exp(-labels.data[k])),
            j,
          );
        }
    } else {
      const [r] = Object.values(view),
        p = r.data;
      check(r.dims.join() === "1,300,6" && p.every(Number.isFinite));
      const top = isFull ? 140 : 0,
        d = 640 - top * 2;
      for (let i = 0; i < 300; i++) {
        const [x, y, r, b, score, kind] = p.subarray(i * 6, i * 6 + 6);
        if (kind === 0 && score > 0.24999)
          add(x / 640, (y - top) / d, r / 640, (b - top) / d, score, i);
      }
    }
    rows.sort((a, b) => b.b[4] - a.b[4]);
    return {
      boxes: rows.map((x) => x.b),
      masks: m ? rows.map((x) => maskData(view.masks.data, x.j)) : [],
    };
  }
  return {
    plan,
    gallery,
    limits,
    names,
    W,
    Ht,
    S,
    N,
    FULL,
    ALL,
    tiles,
    ids,
    check,
    choose,
    luma,
    motion,
    remaining,
    totals,
    decode64,
    touches,
    duplicate,
    merge,
    match,
    run,
    even,
    pixels,
    tensor,
    decode,
  };
});
