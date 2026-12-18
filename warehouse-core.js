// Published predictions use integer millipixels and scores in millionths.
// This module is shared by the chart, the ONNX worker and an independent rescore.
((host, factory) => {
  const core = factory();
  if (typeof module === "object" && module.exports) module.exports = core;
  else host.WarehouseCore = core;
})(globalThis, () => {
  "use strict";
  const plan =
    "65cac1996c560f6ab8540253c8d8b17712de022cc20e843542410692c7adbb39";
  const models =
    "6e0f72db2a038ad8548ac7d9d863bcf95d4d03d38d8cde0d3bd51c4facb4e636";
  const keys = ["vehicle", "newcar", "scale", "rtv4"],
    sizes = [10720228, 10249081, 38264385, 41782086],
    cameras = [0, 1, 2, 3, 4, 5, 9, 10, 11, 12, 13, 15, 16, 17, 18, 19];
  function check(value) {
    if (!value) throw new RangeError("Incompatible warehouse input");
  }
  const band = (b) => Number(b[3] - b[1] >= 48) + Number(b[3] - b[1] >= 96);
  const inside = (b, off = 0) =>
    b[0] !== 0 && b[1] !== 0 && b[2] !== 1920 - off && b[3] !== 1080 - off;
  const area = (a) => (a[2] - a[0]) * (a[3] - a[1]);
  const inter = (a, b) =>
    Math.max(0, Math.min(a[2], b[2]) - Math.max(a[0], b[0])) *
    Math.max(0, Math.min(a[3], b[3]) - Math.max(a[1], b[1]));
  const zero = (n = 4) => Array(n).fill(0);
  function match(targets, boxes, iou = 50) {
    const hits = Array(targets.length).fill(-1);
    for (let j = 0; j < boxes.length; j++) {
      const b = boxes[j];
      let best = -1,
        num = 0,
        den = 1;
      for (let i = 0; i < targets.length; i++) {
        if (hits[i] !== -1) continue;
        const g = targets[i],
          n = inter(b, g);
        if (!n) continue;
        const d = area(g) + area(b) - n;
        if (100 * n < iou * d) continue;
        // Only cross-products can exceed Number.MAX_SAFE_INTEGER.
        if (best < 0 || BigInt(n) * BigInt(den) > BigInt(num) * BigInt(d)) {
          num = n;
          den = d;
          best = i;
        }
      }
      if (best >= 0) hits[best] = j;
    }
    return hits;
  }
  function compare(ref, predictions, cut, iou = 50) {
    const boxes = predictions.map((bs) => bs.filter((b) => b[4] >= cut)),
      targets = ref.map((b) => b.map((v) => v * 1000)),
      hits = boxes.map((b) => match(targets, b, iou)),
      states = ref.map(
        (_, i) => Number(hits[0][i] < 0) * 2 + Number(hits[1][i] < 0),
      ),
      totals = zero(6);
    for (const s of states) totals[s]++;
    totals[4] = boxes[0].length;
    totals[5] = boxes[1].length;
    return { ref, boxes, hits, states, totals };
  }
  function single(
    record,
    model,
    { score, iou = 50, exclusive = false, setting = 0 } = {},
  ) {
    const ref = exclusive
      ? record[2]
          .filter(([x, y, r, b]) => r - x > 1 && b - y > 1)
          .map(([x, y, r, b]) => [x, y, r - 1, b - 1])
      : record[2];
    return compare(
      ref,
      record[4].map((v) => v[4 * setting + model]),
      score ?? (model === 3 ? 510000 : 350000),
      iou,
    );
  }
  function summarize(rows, model, config) {
    const all = zero(6),
      cams = cameras.map(() => zero(6)),
      bands = [zero(), zero(), zero()],
      interior = zero(),
      subsets = cameras.map(() => [zero(), zero(), zero(), zero()]),
      emptyPredictions = zero(2),
      equal = { positive: 0, changed: 0, byCamera: cameras.map(() => zero(2)) };
    for (const record of rows) {
      const k = cameras.indexOf(record[0]);
      check(k >= 0);
      const a = single(record, model, config);
      a.totals.forEach((n, j) => {
        all[j] += n;
        cams[k][j] += n;
      });
      a.states.forEach((s, j) => {
        bands[band(a.ref[j])][s]++;
        subsets[k][band(a.ref[j])][s]++;
        if (inside(a.ref[j], config?.exclusive ? 1 : 0)) {
          interior[s]++;
          subsets[k][3][s]++;
        }
      });
      if (!a.ref.length)
        for (let j = 0; j < 2; j++) emptyPredictions[j] += a.totals[4 + j];
      const [both, left, right, , na, nb] = a.totals;
      // Exploratory extension. Both raw counts and positive match counts must tie.
      if (na === nb && left === right && left + both > 0) {
        equal.positive++;
        equal.byCamera[k][0]++;
        if (left > 0) {
          equal.changed++;
          equal.byCamera[k][1]++;
        }
      }
    }
    return {
      all,
      cameras: cams,
      bands,
      interior,
      subsets,
      emptyPredictions,
      equal,
    };
  }

  const even = (x) => (x % 1 === 0.5 ? 2 * Math.round(x / 2) : Math.round(x));
  const clamp = (v, cap) => Math.min(cap, Math.max(0, v));
  function decode(model, data, dims) {
    const dense = model < 2;
    check(
      keys[model] &&
        dims.join() === (dense ? "1,84,8400" : "1,300,6") &&
        data.length === (dense ? 705600 : 1800) &&
        data.every(Number.isFinite),
    );
    const out = [];
    for (let i = 0; i < (dense ? 8400 : 300); i++) {
      const v = (j) => data[dense ? i + 8400 * j : i * 6 + j];
      const score = even(v(4) * 1e6);
      if (score < 150000 || (!dense && v(5) !== 0)) continue;
      let x = v(0),
        y = v(1),
        r = v(2),
        b = v(3);
      if (dense) {
        let keep = true;
        for (let j = 5; j < 84; j++)
          if (v(j) > v(4)) {
            keep = false;
            break;
          }
        if (!keep) continue;
        const w = r,
          h = b;
        r = x + w / 2;
        b = y + h / 2;
        x -= w / 2;
        y -= h / 2;
      }
      const X = (k) => even(clamp(model === 3 ? k : k / 640, 1) * 1920000);
      const Y = (k) =>
        even(clamp(model === 3 ? k : (k - 140) / 360, 1) * 1080000);
      const rect = [X(x), Y(y), X(r), Y(b), score];
      if (rect[0] < rect[2] && rect[1] < rect[3]) out.push(rect);
    }
    out.sort((a, b) => b[4] - a[4]);
    if (!dense) return out;
    const selected = [];
    for (const b of out)
      if (!selected.some((a) => 3 * inter(a, b) > area(a) + area(b)))
        selected.push(b);
    return selected;
  }
  function rgb(image) {
    check(
      image.width === 1920 &&
        image.height === 1080 &&
        image.data.length === 1920 * 1080 * 4,
    );
    const r = new Uint8Array(1920 * 1080 * 3);
    for (let i = 0, j = 0; i < image.data.length; i += 4) {
      r[j++] = image.data[i];
      r[j++] = image.data[i + 1];
      r[j++] = image.data[i + 2];
    }
    return r;
  }
  function pixels(source, stretch = false) {
    check(source.length === 1920 * 1080 * 3);
    const out = new Uint8Array(640 * 640 * 3).fill(114);
    if (stretch) {
      // 1080/640 = 27/16. Match the two vertical integer shifts of
      // OpenCV's uint8 linear path. Horizontal centers are exact in both cases.
      for (let y = 0; y < 640; y++) {
        const t = 54 * y + 11,
          j = Math.floor(t / 32),
          f = t % 32;
        for (let x = 0; x < 640; x++) {
          const a = (j * 1920 + 3 * x + 1) * 3,
            b = (y * 640 + x) * 3;
          for (let k = 0; k < 3; k++)
            out[b + k] =
              (((source[a + k] * (32 - f)) >> 3) +
                ((source[a + 5760 + k] * f) >> 3) +
                2) >>
              2;
        }
      }
      return out;
    }
    for (let y = 0; y < 360; y++)
      for (let x = 0; x < 640; x++) {
        let a = ((y * 3 + 1) * 1920 + x * 3 + 1) * 3,
          b = ((y + 140) * 640 + x) * 3;
        out[b] = source[a];
        out[b + 1] = source[a + 1];
        out[b + 2] = source[a + 2];
      }
    return out;
  }
  function chw(source) {
    const n = 640 * 640;
    check(source.length === n * 3);
    const tensor = new Float32Array(n * 3);
    for (let i = 0; i < n; i++) {
      tensor[i] = source[i * 3] / 255;
      tensor[i + n] = source[i * 3 + 1] / 255;
      tensor[i + 2 * n] = source[i * 3 + 2] / 255;
    }
    return tensor;
  }
  return {
    plan,
    models,
    keys,
    sizes,
    cameras,
    check,
    band,
    inside,
    area,
    inter,
    match,
    compare,
    single,
    summarize,
    decode,
    rgb,
    pixels,
    chw,
  };
});
