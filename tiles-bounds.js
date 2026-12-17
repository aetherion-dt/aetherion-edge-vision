// Experimental rescoring of FIXED clusters. Does not change peak search,
// box geometry, member selection or the scores stored in the original study.
// A sum of per-pass maxima A is bounded by M*U, where M is the strongest
// member score and U sums the largest weight in each pass. These scores
// are for ranking and have no probability interpretation.
((host, build) => {
  const api = build();
  if (typeof module === "object" && module.exports) module.exports = api;
  else host.TileBounds = api;
})(globalThis, () => {
  "use strict";
  const eps = 1e-6,
    methods = Object.freeze(["F3", "aligned", "floor", "omit"]);
  function check(ok) {
    if (!ok) throw new RangeError("Inconsistent peak or ranking evidence");
  }
  function scores({ row, cover, numerator, support, probability, sigma }) {
    check(Array.isArray(row) && row.length === 5 && row.every(Number.isFinite));
    check(
      [cover, numerator, support, probability, sigma].every(Number.isFinite) &&
        sigma > 0 &&
        cover >= 0 &&
        cover <= 1 + 1e-12 &&
        numerator > 0 &&
        support > 0 &&
        probability > 0 &&
        probability <= 1,
    );
    const F3 = numerator / (cover + eps);
    check(F3 === row[0]);
    const aligned = numerator / (Math.max(cover, support) + eps);
    const floor = numerator / (Math.max(1, cover, support) + eps);
    check(
      numerator <= support * probability + 1e-12 &&
        floor <= aligned &&
        aligned <= F3 &&
        aligned <= probability + 1e-12,
    );
    return { F3, aligned, floor, omit: cover === 0 ? null : F3 };
  }
  function compare(trace) {
    check(Array.isArray(trace) && trace.length <= 500);
    const values = trace.map((p, i) => {
      check(!i || trace[i - 1].row[0] >= p.row[0]);
      return scores(p);
    });
    const orders = {},
      ranks = {};
    for (const method of methods) {
      const ids = values
        .map((_, i) => i)
        .filter((i) => values[i][method] !== null)
        .sort((a, b) => values[b][method] - values[a][method] || a - b);
      orders[method] = ids.slice(0, 24);
      ranks[method] = orders[method].map((i) => [
        values[i][method],
        ...trace[i].row.slice(1),
      ]);
    }
    return { ranks, orders };
  }
  return Object.freeze({ scores, methods, compare });
});
