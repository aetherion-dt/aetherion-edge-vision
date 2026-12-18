// Reconstruct the held-out choices with compiled integer coefficients. The
// four-pair demonstration model has no role here. No video or inference runtime.
((host, factory) => {
  if (typeof module === "object" && module.exports)
    module.exports = factory(
      require("./zoom-core.js"),
      require("./zoom-counts.js"),
      require("./zoom-route.js"),
    );
  else
    host.SelectorCounts = factory(
      host.ZoomCore,
      host.ZoomCounts,
      host.ZoomRoute,
    );
})(globalThis, (Z, T, R) => {
  "use strict";
  const { check, ids, N } = Z;
  const { controls } = R;
  const policies = ["baseline", "uniform", "residual", ...controls];
  const fixed = policies.filter((p) => p !== "uniform"),
    tests = fixed.slice(1),
    checkMisses = ["baseline", "residual", "full"];
  const indexed = (keys, fn) => Object.fromEntries(keys.map((k) => [k, fn(k)]));
  const zeros = (n) => Array(n).fill(0);
  function empty() {
    return {
      count: 0,
      images: 0,
      refs: zeros(3),
      empty: 0,
      outcomes: indexed(policies, () => zeros(22)),
      same: indexed(tests, () => 0),
      windows: indexed(tests, () => zeros(N)),
      switched: indexed(controls, () => 0),
      missed: indexed(checkMisses, () => zeros(5)),
    };
  }
  function decision(view, m, w) {
    const model = view[3][m];
    const features = R.features(view[1], model[0], model[2][0], m);
    const scores = indexed(controls, (k) => R.score(features, w[k], k));
    const picks = indexed(controls, (k) => Z.choose(scores[k]));
    return { picks, scores };
  }
  function evaluate(row, m, fold) {
    const [i, cam, frame, ref, pair] = row;
    check(
      i === fold.held &&
        T.equal(
          fold.train,
          [0, 1, 2, 3].filter((j) => j !== i),
        ),
    );
    const d = pair.map((v) => decision(v, m, fold.w));
    const signature = d
      .map(
        ({ picks, scores }, u) =>
          JSON.stringify([
            i,
            cam,
            frame,
            u,
            controls.map((k) => picks[k]),
            controls.map((k) => scores[k]),
          ]) + "\n",
      )
      .join("");
    // The comparison engine stores the whole field at index 0.
    const routes = {
      baseline: [0, 0],
      residual: pair.map((v) => v[3][m][1] + 1),
      ...indexed(controls, (k) => d.map((part) => part.picks[k] + 1)),
    };
    const x = T.comparePair(row, m, "native");
    const low = x.masks[0],
      seen = x.a[0].hit & x.b[0].hit;
    const outcomes = indexed(policies, () => zeros(22));
    const both = {},
      missed = {};
    const bothFor = (l, r) => x.a[l].hit & x.b[r].hit;
    const base = bothFor(...routes.residual);
    function step(k, l, r, scale) {
      const s = outcomes[k],
        a = x.a[l],
        b = x.b[r],
        ok = a.hit & b.hit;
      check((ok & seen) === seen);
      for (let g = 0; g < 3; g++) {
        const mask = x.masks[g],
          offset = 6 * g;
        const tests = [
          ok,
          a.hit & ~b.hit,
          b.hit & ~a.hit,
          ~(a.hit | b.hit),
          ok & ~base,
          base & ~ok,
        ];
        tests.forEach((v, j) => {
          s[offset + j] += scale * T.count(mask & v);
        });
      }
      s[18] += scale * a.extra;
      s[19] += scale * b.extra;
      if (!ref.length) {
        s[20] += scale * a.n;
        s[21] += scale * b.n;
      }
      if (k !== "uniform") both[k] = ok;
    }
    for (const k of fixed) step(k, ...routes[k], N);
    let a = 0,
      b = 0,
      shared = 0;
    for (const j of ids) {
      step("uniform", j + 1, j + 1, 1);
      a |= x.a[j + 1].hit;
      b |= x.b[j + 1].hit;
      shared |= bothFor(j + 1, j + 1);
    }
    const opportunity = [shared, a & b & ~shared, a & ~b, b & ~a, ~(a | b)];
    for (const k of checkMisses) {
      const mask = low & ~both[k];
      missed[k] = opportunity.map((v) => T.count(v & mask));
      check(missed[k].reduce((u, v) => u + v, 0) === T.count(mask));
    }
    return {
      routes,
      signature,
      outcomes,
      missed,
      both,
      opportunity,
      low,
      ref,
      x,
      d,
    };
  }
  function add(y, r) {
    y.count++;
    y.images += 2;
    y.empty += Number(!r.ref.length);
    for (let g = 0; g < 3; g++) y.refs[g] += T.count(r.x.masks[g]);
    for (const k of policies) {
      r.outcomes[k].forEach((v, i) => {
        y.outcomes[k][i] += v;
      });
      if (k === "uniform" || k === "baseline") continue;
      const [a, b] = r.routes[k];
      y.same[k] += Number(a === b);
      y.windows[k][a-1]++;
      y.windows[k][b-1]++;
      if (k !== "residual")
        y.switched[k] +=
          Number(a !== r.routes.residual[0]) +
          Number(b !== r.routes.residual[1]);
    }
    for (const k of checkMisses)
      r.missed[k].forEach((v, i) => {
        y.missed[k][i] += v;
      });
  }
  function verify(rows, model, m, onRow) {
    const scenes = Array.from({ length: 4 }, empty),
      overall = empty();
    const signatures = [];
    check(model.folds.length === 4);
    for (const [n, row] of rows.entries()) {
      const i = row[0],
        r = evaluate(row, m, model.folds[i]);
      signatures.push(r.signature);
      add(scenes[i], r);
      add(overall, r);
      if (onRow) onRow(r, n);
    }
    check(T.equal(overall, model.overall) && T.equal(scenes, model.scenes));
    model.folds.forEach((fold, i) =>
      check(fold.nTrain === (overall.images - scenes[i].images) * N),
    );
    return signatures.join("");
  }
  return { policies, controls, empty, evaluate, verify };
});
