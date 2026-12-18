// Count matched reference locations without decoding a video or running a model.
// One bit per reference, valid only for this camera, instant and render pair.
((host, create) => {
  if (typeof module === "object" && module.exports)
    module.exports = create(
      require("./zoom-core.js"),
      require("./warehouse-core.js"),
    );
  else host.ZoomCounts = create(host.ZoomCore, host.WarehouseCore);
})(globalThis, (Z, H) => {
  "use strict";
  const { check, N, ids, FULL, ALL } = Z;
  const policies = [
    "baseline",
    "center",
    "uniform",
    "motion",
    "residual",
    "swapped",
    "hindsight",
    "all",
  ];
  const filters = {
    native: [50, null],
    iou30: [30, null],
    iou70: [70, null],
    score35: [50, 350000],
    score50: [50, 500000],
  };
  const keys = Object.keys(filters);
  const zeros = (n) => Array(n).fill(0);
  const empty = () => policies.map(() => zeros(30));
  const equal = (x, y) => JSON.stringify(x) === JSON.stringify(y);
  const maskOf = (arr, fn) =>
    arr.reduce((s, x, j) => (fn(x) ? s | (1 << j) : s), 0);
  function count(bits) {
    let k = 0;
    while (bits) {
      bits &= bits - 1;
      k++;
    }
    return k;
  }
  function groups(ref) {
    check(ref.length <= 30);
    return [
      ...[0, 1, 2].map((v) => maskOf(ref, (r) => H.band(r) === v)),
      maskOf(
        ref,
        (r) =>
          H.band(r) === 0 &&
          H.inside(r) &&
          r[3] - r[1] >= 12 &&
          r[2] - r[0] >= 3,
      ),
    ];
  }
  function population(rows) {
    let references = 0,
      maxBoxes = 0,
      empty = 0,
      border = 0,
      onePixel = 0;
    const bands = zeros(4);
    for (const [, , , ref] of rows) {
      references += ref.length;
      maxBoxes = Math.max(maxBoxes, ref.length);
      empty += +(ref.length === 0);
      groups(ref).forEach((v, i) => (bands[i] += count(v)));
      for (const box of ref) {
        border += +!H.inside(box);
        onePixel += +(Math.min(box[2] - box[0], box[3] - box[1]) === 1);
      }
    }
    return {
      pairs: rows.length,
      references,
      bands,
      empty,
      maxBoxes,
      border,
      onePixel,
    };
  }
  function positions(rows, m) {
    const motion = zeros(N),
      residual = zeros(N),
      samePositionAB = [0, 0],
      tiedMax = [0, 0],
      noActivity = [0, 0];
    let changed = 0;
    for (const [, , , , pair] of rows) {
      samePositionAB[0] += +(pair[0][2] === pair[1][2]);
      samePositionAB[1] += +(pair[0][3][m][1] === pair[1][3][m][1]);
      for (const [, raw, best, models] of pair) {
        const [sums, choice] = models[m];
        check(Z.choose(raw) === best && Z.choose(sums) === choice);
        motion[best]++;
        residual[choice]++;
        changed += +(best !== choice);
        for (const [i, arr] of [raw, sums].entries()) {
          const highest = Math.max(...arr);
          tiedMax[i] += +(arr.indexOf(highest) !== arr.lastIndexOf(highest));
          noActivity[i] += +(highest === 0);
        }
      }
    }
    return { motion, residual, changed, samePositionAB, tiedMax, noActivity };
  }
  function compare(ref, slots, cut, iou) {
    const results = [],
      targets = ref.map((b) => b.map((v) => v * 1000));
    for (let j = FULL; j <= ALL; j++) {
      const boxes = Z.merge(slots, j, cut).map((v) => v.b);
      const hit = maskOf(H.match(targets, boxes, iou), (k) => k !== -1);
      results[j + 1] = {
        hit,
        n: boxes.length,
        extra: boxes.length - count(hit),
      };
      check((results[0].hit & ~hit) === 0);
    }
    return results;
  }
  // An annotated, common window chosen with hindsight is never a deployable selector.
  function hindsight(a, b, masks) {
    let best, choice;
    for (const j of ids) {
      const i = j + 1,
        common = a[i].hit & b[i].hit;
      const obj = [
        count(common & masks[0]),
        count(common & masks[1]),
        count(common),
        -a[i].extra - b[i].extra,
      ];
      const first = best ? obj.findIndex((x, k) => x !== best[k]) : -1;
      if (!best || (first >= 0 && obj[first] > best[first])) {
        best = obj;
        choice = i;
      }
    }
    return choice;
  }
  function comparePair(row, m, rule) {
    const [, , , ref, views] = row;
    const [iou, threshold] = filters[rule];
    const masks = groups(ref);
    const [a, b] = views.map((view) =>
      compare(ref, view[3][m][2], threshold ?? Z.limits[m], iou),
    );
    // Window numbers here include the full field at 0 and all windows at 16.
    const raw = views.map((v) => v[2] + 1),
      chosen = views.map((v) => v[3][m][1] + 1);
    const known = hindsight(a, b, masks);
    const slots = [
      [0, 0],
      [8, 8],
      null,
      raw,
      chosen,
      [chosen[1], chosen[0]],
      [known, known],
      [16, 16],
    ];
    const aim = a[chosen[0]].hit & b[chosen[1]].hit;
    const values = empty();
    function put(t, i, j, weight) {
      const x = a[i],
        y = b[j];
      const both = x.hit & y.hit;
      const tests = [
        both,
        x.hit & ~y.hit,
        y.hit & ~x.hit,
        ~(x.hit | y.hit),
        aim & ~both,
        both & ~aim,
      ];
      for (let g = 0; g < 4; g++)
        for (let k = 0; k < 6; k++)
          t[g * 6 + k] += weight * count(masks[g] & tests[k]);
      t[24] += weight * x.n;
      t[25] += weight * y.n;
      t[26] += weight * x.extra;
      t[27] += weight * y.extra;
      if (ref.length === 0) {
        t[28] += weight * x.n;
        t[29] += weight * y.n;
      }
    }
    for (const [p, where] of slots.entries()) {
      if (where === null) for (let j = 1; j <= N; j++) put(values[p], j, j, 1);
      else put(values[p], where[0], where[1], N);
    }
    return { values, slots, a, b, masks };
  }
  function combine(dest, src, sign = 1) {
    for (let i = 0; i < policies.length; i++)
      for (let k = 0; k < 30; k++) dest[i][k] += sign * src[i][k];
    return dest;
  }
  function summarize(rows, m, rule) {
    const scenes = Array.from({ length: 4 }, empty);
    for (const row of rows)
      combine(scenes[row[0]], comparePair(row, m, rule).values);
    const overall = scenes.reduce((all, v) => combine(all, v), empty());
    const omit = scenes.map((v) => {
      const sub = combine(combine(empty(), overall), v, -1),
        a = sub[4],
        b = sub[2];
      const gain = a[0] - b[0];
      check(gain === b[4] - b[5]);
      return [gain, a[0] + a[1] + a[2] + a[3], a[26] + a[27] - b[26] - b[27]];
    });
    return { overall, scenes, omit };
  }
  function audit(rows, info, progress = () => {}) {
    check(equal(population(rows), info.population));
    for (let i = 0; i < 4; i++)
      check(equal(population(rows.filter((r) => r[0] === i)), info.byScene[i]));
    for (let m = 0; m < 2; m++)
      check(equal(positions(rows, m), info.positions[m]));
    let checked = 0;
    for (const rule of keys)
      for (let m = 0; m < 2; m++) {
        const actual = summarize(rows, m, rule);
        check(equal(actual, info.tables[rule][m]));
        checked += policies.length;
        progress(checked);
      }
    return checked;
  }
  return {
    policies,
    filters,
    keys,
    groups,
    count,
    population,
    positions,
    comparePair,
    empty,
    combine,
    summarize,
    audit,
    equal,
  };
});
