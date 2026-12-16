// Geometry uses fractions of the original image. Counting requires no video.
(function (root, make) {
  const api = make();
  if (typeof module === "object" && module.exports) module.exports = api;
  else root.CampusCore = api;
})(globalThis, () => {
  "use strict";
  const models = ["vehicle", "scale", "rtv4"];
  const views = ["full", "halves", "squares", "grid"];
  const cuts = [0.15, 0.35, 0.51, 0.65];
  const cameras = [17, 24];
  const groups = ["small", "all"];
  const pairs = views.flatMap((a, i) => views.slice(i + 1).map((b) => [a, b]));
  const columns = [
    "reference",
    "both",
    "onlyA",
    "onlyB",
    "neither",
    "matchedA",
    "matchedB",
    "candidatesA",
    "candidatesB",
    "unverifiedA",
    "unverifiedB",
  ];
  const count = (values) => values.reduce((s, n) => s + n, 0);
  const check = (valid) => {
    if (!valid) throw Error("Invalid paired-view measurements");
  };
  const same = (a, b) => JSON.stringify(a) === JSON.stringify(b);
  const range = (k) => Array.from({ length: k }, (_, i) => i);
  const seconds = range(15).map((i) => 180 + i);
  function crops(view) {
    if (view === "full") return [[0, 0, 1, 1, 0, 1]];
    if (view === "halves")
      return [
        [0, 0, 0.5, 1, 0, 0.5],
        [0.5, 0, 0.5, 1, 0.5, 1],
      ];
    if (view === "squares")
      return [
        [0, 0, 9 / 16, 1, 0, 0.5],
        [7 / 16, 0, 9 / 16, 1, 0.5, 1],
      ];
    check(view === "grid");
    return range(9).map((i) => [
      (i % 3) / 3,
      Math.floor(i / 3) / 3,
      1 / 3,
      1 / 3,
      (i % 3) / 3,
      ((i % 3) + 1) / 3,
    ]);
  }
  function median(row) {
    const values = [...row].sort((a, b) => a - b);
    check(
      values.length % 2 === 1 &&
        values.every((k) => Number.isSafeInteger(k) && k > 0),
    );
    return values[Math.floor(values.length / 2)];
  }
  function at(frame, idx, group, a, b) {
    const cell = frame.counts[idx],
      bins = cell.small.map((n, i) => n + cell.other[i]);
    const chosen = group === "small" ? cell.small : bins;
    const state = [0, 0, 0, 0];
    let candidatesA = cell.unverified[a],
      candidatesB = cell.unverified[b];
    for (let mask = 0; mask < 16; mask++) {
      const x = (mask >> a) & 1,
        y = (mask >> b) & 1;
      state[x + 2 * y] += chosen[mask];
      candidatesA += x * bins[mask];
      candidatesB += y * bins[mask];
    }
    const [neither, onlyA, onlyB, both] = state;
    return {
      second: frame.second,
      reference: count(state),
      both,
      onlyA,
      onlyB,
      neither,
      matchedA: onlyA + both,
      matchedB: onlyB + both,
      candidatesA,
      candidatesB,
      unverifiedA: cell.unverified[a],
      unverifiedB: cell.unverified[b],
      medianUSA: median(frame.durationUS[a]),
      medianUSB: median(frame.durationUS[b]),
    };
  }
  function series(data, row) {
    const frameData = data.frames.find((k) => k.model === row.model);
    const sel = frameData.samples.filter((s) => s.camera === row.camera);
    const a = views.indexOf(row.a),
      b = views.indexOf(row.b);
    const entries = sel.map((s) =>
      at(s, cuts.indexOf(row.threshold), row.subset, a, b),
    );
    return { entries, sel, a, b };
  }
  function validate(data) {
    check(
      data.schema === 1 &&
        data.doi === "10.5281/zenodo.3697806" &&
        data.version === "2.0.0" &&
        data.license === "CC BY 4.0",
    );
    check(
      same(data.layouts, views) &&
        same(data.calls, [1, 2, 2, 9]) &&
        same(data.thresholds, cuts),
    );
    check(
      same(
        data.models.map((m) => m.id),
        models,
      ) &&
        same(
          data.frames.map((m) => m.model),
          models,
        ),
    );
    check(
      data.measuredCalls === 3780 &&
        data.warmupCalls === 6 &&
        data.rows.length === 288,
    );
    check(
      same(data.selection.cameras, cameras) &&
        data.selection.start === 180 &&
        data.selection.stop === 195,
    );
    for (const cam of cameras) {
      const error = data.frameErrorUS[cam];
      check(
        error.length === 15 &&
          error.every((x) => Number.isSafeInteger(x) && Math.abs(x) <= 50000),
      );
    }
    for (const r of data.frames) {
      check(r.samples.length === 30);
      r.samples.forEach((s, i) => {
        const n = i % 2,
          t = Math.floor(i / 2);
        check(
          s.camera === cameras[n] &&
            s.second === seconds[t] &&
            s.counts.length === 4,
        );
        check(
          s.durationUS.length === 4 &&
            s.durationUS.every((d) => d.length === 3),
        );
        for (const z of s.counts) {
          check(
            z.small.length === 16 &&
              z.other.length === 16 &&
              z.unverified.length === 4,
          );
          check(
            [...z.small, ...z.other, ...z.unverified].every(
              (x) => Number.isSafeInteger(x) && x >= 0,
            ),
          );
          check(
            count(z.small) === data.selection.small[n][t] &&
              count(z.other) + count(z.small) === data.selection.all[n][t],
          );
        }
      });
    }
    const seen = new Set();
    for (const row of data.rows) {
      const key = [
        row.model,
        row.camera,
        row.threshold,
        row.subset,
        row.a,
        row.b,
      ].join("/");
      check(
        models.includes(row.model) &&
          cameras.includes(row.camera) &&
          cuts.includes(row.threshold) &&
          groups.includes(row.subset) &&
          pairs.some(([x, y]) => x === row.a && y === row.b) &&
          !seen.has(key),
      );
      seen.add(key);
      const { entries, sel, a, b } = series(data, row);
      for (const k of columns)
        check(count(entries.map((x) => x[k])) === row[k]);
      check(
        row.medianUSA === median(sel.flatMap((s) => s.durationUS[a])) &&
          row.medianUSB === median(sel.flatMap((s) => s.durationUS[b])),
      );
      check(
        row.more === entries.filter((x) => x.matchedB > x.matchedA).length &&
          row.fewer === entries.filter((x) => x.matchedB < x.matchedA).length &&
          row.equal === 15 - row.more - row.fewer,
      );
    }
    return data;
  }
  function csv(data) {
    const fields = [
      "model",
      "camera",
      "threshold",
      "subset",
      "a",
      "b",
      "second",
      "pts_error_us",
      ...columns,
      "medianUSA",
      "medianUSB",
    ];
    const rows = [fields.join(",")];
    for (const row of data.rows) {
      const { entries } = series(data, row);
      entries.forEach((step, i) => {
        const values = {
          ...row,
          ...step,
          pts_error_us: data.frameErrorUS[row.camera][i],
        };
        rows.push(fields.map((k) => values[k]).join(","));
      });
    }
    return rows.join("\r\n") + "\r\n";
  }
  return {
    models,
    views,
    cuts,
    cameras,
    groups,
    pairs,
    seconds,
    columns,
    crops,
    series,
    validate,
    csv,
  };
});
