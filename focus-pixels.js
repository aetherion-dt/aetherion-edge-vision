// Pixel preparation for the reference geometries. Input is one in-memory
// RGBA snapshot. No drawing or decoding APIs are needed in the worker.
((root, factory) => {
  const api = factory();
  if (typeof module === "object" && module.exports) module.exports = api;
  else root.FocusPixels = api;
})(globalThis, () => {
  "use strict";
  const roundEven = (v) =>
    v % 1 === 0.5 ? Math.round(v / 2) * 2 : Math.round(v);
  function layout(region, head = false) {
    const [l, t, r, b] = region,
      w = r - l,
      h = b - t;
    const side = head ? 512 : 640,
      scale = side / Math.max(w, h);
    const width = head ? side : Math.max(1, roundEven(w * scale));
    const height = head ? side : Math.max(1, roundEven(h * scale));
    return {
      region,
      width,
      height,
      side,
      x: Math.floor((side - width) / 2),
      y: Math.floor((side - height) / 2),
    };
  }
  function coefficients(start, size, n, stride, vertical = false) {
    const table = new Int32Array(4 * n);
    for (let i = 0; i < n; i++) {
      const z = Math.fround(((i + 0.5) * size) / n - 0.5);
      const a = Math.max(0, Math.min(size - 1, Math.floor(z)));
      // At the top, both taps refer to row zero. Keep the fractional
      // weights because each product is truncated before summing.
      const base = vertical ? Math.floor(z) : a;
      const f = roundEven(Math.max(0, z - base) * 2048);
      const j = i * 4;
      table[j] = (a + start) * stride;
      table[j + 1] = (Math.min(base + 1, size - 1) + start) * stride;
      table[j + 2] = 2048 - f;
      table[j + 3] = f;
    }
    return table;
  }
  function prepare({ data, width: W }, geometry, head = false) {
    const {
      region: [l, t, r, b],
      width,
      height,
      x,
      y,
      side,
    } = geometry;
    const n = side * side;
    const values = new Float32Array(n * 3);
    const norm = head ? 1 : Math.fround(1 / 255);
    if (width !== side || height !== side) values.fill(114 * norm);
    const sx = coefficients(l, r - l, width, 4),
      sy = coefficients(t, b - t, height, W * 4, true);
    // Eight-bit linear sampling, with 11-bit weights and intermediate
    // truncation as used by the CPU resize path.
    for (let j = 0; j < height; j++) {
      const a = sy[4 * j],
        b = sy[4 * j + 1],
        u = sy[4 * j + 2],
        v = sy[4 * j + 3];
      let pos = (y + j) * side + x;
      for (let i = 0; i < width; i++, pos++) {
        const c = sx[4 * i],
          d = sx[4 * i + 1],
          p = sx[4 * i + 2],
          q = sx[4 * i + 3];
        for (let k = 0; k < 3; k++) {
          const high = (data[a + c + k] * p + data[a + d + k] * q) >> 4;
          const low = (data[b + c + k] * p + data[b + d + k] * q) >> 4;
          values[k * n + pos] =
            ((((high * u) >> 16) + ((low * v) >> 16) + 2) >> 2) * norm;
        }
      }
    }
    return values;
  }
  function cubic(z) {
    const x = Math.abs(z);
    return x < 1
      ? (1.5 * x - 2.5) * x * x + 1
      : x < 2
        ? ((-0.5 * x + 2.5) * x - 4) * x + 2
        : 0;
  }
  function weights(n) {
    const scale = n / 224,
      filter = Math.max(scale, 1);
    return Array.from({ length: 224 }, (_, i) => {
      const center = (i + 0.5) * scale;
      const first = Math.max(0, Math.trunc(center - 2 * filter + 0.5));
      const end = Math.min(n, Math.trunc(center + 2 * filter + 0.5));
      const w = Array.from({ length: end - first }, (_, j) =>
        cubic((first + j - center + 0.5) / filter),
      );
      const sum = w.reduce((a, b) => a + b, 0);
      return [first, w.map((val) => Math.round((val / sum) * 4194304))];
    });
  }
  const byte = (value) =>
    Math.min(255, Math.max(0, Math.floor(value / 4194304 + 0.5)));
  function headPixels(image, boxes) {
    const W = image.width,
      H = image.height,
      channels = 224 * 224,
      out = new Float32Array(3 * channels * boxes.length);
    boxes.forEach(([l, t, r, b], i) => {
      const half = 0.65 * Math.max(r - l, b - t),
        cx = (l + r) / 2,
        cy = (t + b) / 2;
      const sx = Math.trunc(cx - half),
        sy = Math.trunc(cy - half);
      const w = Math.trunc(cx + half) - sx,
        h = Math.trunc(cy + half) - sy;
      if (w < 1 || h < 1) throw Error("Empty crop");
      const horizontal = weights(w),
        vertical = weights(h);
      // Two bicubic passes, integer pixel bounds. Pixels beyond the source
      // are black. Round between passes as for a byte-valued RGB image.
      const tmp = new Uint8Array(h * 224 * 3);
      for (let y = 0; y < h; y++) {
        if (y + sy < 0 || y + sy >= H) continue;
        for (let x = 0; x < 224; x++) {
          const [a, s] = horizontal[x];
          for (let k = 0; k < 3; k++) {
            let sum = 0;
            for (let j = 0; j < s.length; j++) {
              const ix = sx + a + j;
              if (ix >= 0 && ix < W)
                sum += s[j] * image.data[((sy + y) * W + ix) * 4 + k];
            }
            tmp[(y * 224 + x) * 3 + k] = byte(sum);
          }
        }
      }
      for (let y = 0; y < 224; y++) {
        const [a, s] = vertical[y];
        for (let x = 0; x < 224; x++)
          for (let k = 0; k < 3; k++) {
            let sum = 0;
            for (let j = 0; j < s.length; j++)
              sum += s[j] * tmp[((a + j) * 224 + x) * 3 + k];
            out[(i * 3 + k) * channels + y * 224 + x] = byte(sum);
          }
      }
    });
    return out;
  }
  return { layout, prepare, headPixels };
});
