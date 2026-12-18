// Select one window using only information available after the full-field call.
// No camera ID, labels, paired render, history or crop outputs are accepted.
((host, factory) => {
  if (typeof module === "object" && module.exports)
    module.exports = factory(require("./zoom-core.js"));
  else host.ZoomRoute = factory(host.ZoomCore);
})(globalThis, (Z) => {
  "use strict";
  const plan =
    "37d1cf7efeaa61f5da65de4a46a2b39bbb82854bd8f67b2e0ea70b97d2da467a";
  const weightsHash =
    "ec5f370807039aad0c8d89037b36c821d9aff8a021841f9130edaef86035c037";
  const { ids, N, check } = Z;
  const controls = ["position", "content", "shifted", "full"];
  const spans = [
    [0, 15],
    [15, 28],
    [0, 67],
    [0, 67],
  ];
  const validWeight = (w, n = 67) =>
    Array.isArray(w) &&
    w.length === n &&
    w.every(Number.isSafeInteger) &&
    Number.isSafeInteger(w.reduce((a, v) => a + 256 * Math.abs(v), 0));
  function checkRefit(data) {
    check(
      data.schema === 1 &&
        data.input.plan === plan &&
        data.input.parent === Z.plan &&
        data.features === 67 &&
        data.coefficientScale === 1e9 &&
        data.w.length === 2 &&
        data.w.every((w) => validWeight(w)) &&
        data.detectors.every((v, i) => v === Z.names[i]) &&
        data.detectors.length === 2,
    );
    return data.w;
  }
  function features(motion, remaining, boxes, m) {
    check(m === 0 || m === 1);
    check(
      motion?.length === N &&
        remaining?.length === N &&
        ids.every(
          (i) =>
            Number.isInteger(motion[i]) &&
            Number.isInteger(remaining[i]) &&
            remaining[i] >= 0 &&
            remaining[i] <= motion[i] &&
            motion[i] <= 63 * 72 * 72,
        ),
    );
    const columns = [
      motion,
      remaining,
      ids.map((j) => motion[j] - remaining[j]),
    ];
    const peak = columns.map((v) => Math.max(1, ...v));
    const full = boxes.filter((b) => b[4] >= Z.limits[m]);
    return Z.tiles.map(([x, y], j) => {
      const content = [];
      columns.forEach((values, k) => {
        const v = values[j];
        let below = 0;
        for (const u of values) if (u < v) below++;
        content.push(
          Math.floor((256 * v) / peak[k]),
          Math.floor((256 * below) / (N - 1)),
          Math.min(256, 16 * (32 - Math.clz32(v))),
        );
      });
      const counts = [0, 0, 0, 0];
      for (const b of full) {
        const cx = (b[2] + b[0]) / 2000,
          cy = (b[3] + b[1]) / 2000;
        if (cx < x + 24 || cx >= x + 456 || cy < y + 24 || cy >= y + 456)
          continue;
        const h = b[3] - b[1];
        counts[h < 48000 ? 0 : h < 96000 ? 1 : h < 192000 ? 2 : 3]++;
      }
      content.push(...counts.map((k) => 64 * Math.min(k, 4)));
      const row = Math.floor(j / 5);
      return [
        ...ids.map((i) => (i === j ? 256 : 0)),
        ...content,
        ...[0, 1, 2].flatMap((k) => content.map((v) => (k === row ? v : 0))),
      ];
    });
  }
  function score(x, w, control = "full") {
    const range = spans[controls.indexOf(control)];
    check(range && validWeight(w, range[1] - range[0]) && x.length === N);
    return x.map((row) => {
      let sum = 0;
      for (let i = 0; i < w.length; i++) sum += row[range[0] + i] * w[i];
      check(Number.isSafeInteger(sum));
      return sum;
    });
  }
  function route(motion, remaining, boxes, m, w) {
    const x = features(motion, remaining, boxes, m);
    const scores = score(x, w);
    return { scores, choice: Z.choose(scores) };
  }
  return { plan, weightsHash, controls, checkRefit, features, score, route };
});
