// Rebuild each recording from the signed-off scalar traces. The browser uses
// its own small matrix solver. No video, raw sensor files or weights are needed.
import { features, train, byDate } from "./indoor-fit.js";

export const versionNames = ["exact", "hundredth", "cut"];
export const anchors = ["first", "middle", "last"];
export const widths = [12, 24, 35];
export const choices = [
  "whole",
  ...anchors.flatMap((a) => widths.map((n) => a + n)),
];
export const methods = {
  C: { sensors: 0 },
  S: { camera: false },
  "C+S": {},
  duration: { duration: true },
};
export const modes = Object.keys(methods);
export const rowKey = (span, kind) => span + "." + kind;
const must = (v) => {
  if (!v) throw Error("Window comparison could not be reproduced");
};
const equal = (a, b) => JSON.stringify(a) === JSON.stringify(b);
const indices = (n) => Array.from({ length: n }, (_, i) => i);

export function bounds(span, row) {
  must(
    choices.includes(span) && row.paired >= 35 && row.paired <= row.scheduled,
  );
  if (span === "whole") return [0, row.scheduled];
  const n = Number(span.slice(-2));
  const a = span.startsWith("first")
    ? 0
    : span.startsWith("middle")
      ? Math.floor((row.paired - n) / 2)
      : row.paired - n;
  return [a, a + n];
}

export function quantize(v, kind) {
  must(Number.isInteger(v) && v >= 0 && v <= 10000);
  if (kind === "exact") return v;
  if (kind === "hundredth") return 100 * Math.round(v / 100);
  must(kind === "cut");
  return v < 2500 ? 0 : v;
}

function rebuild(row, trace, cols, span, kind) {
  const [start, end] = bounds(span, row);
  const vision = trace.camera
    .slice(start, end)
    .map((pair) => cols.map((k) => quantize(pair[k], kind)));
  const sensors = trace.sensor.slice(start, end);
  const vector = features(vision, sensors, [0, 1]);
  must(vector?.length === 8);
  const { day, id, material, condition } = row;
  return { day, id, material, condition, vector, n: end - start };
}

function checkPairCounts(outcomes, initial, stored) {
  outcomes.days.forEach(({ wins, ties, losses, matrix }, i) => {
    const ref = initial.days[i].matrix.flat();
    must(
      equal(stored.days[i], [wins, ties, losses]) &&
        stored.changed[i] ===
          matrix.flat().filter((s, j) => s !== ref[j]).length,
    );
  });
}
export function counts(rows, values) {
  return [true, false].map(
    (truth) =>
      rows.filter((r, i) => r.material === truth && values[i] >= 0).length,
  );
}

export function confirm(rows, traces, prior, data) {
  must(
    rows.length === 33 &&
      traces.records.length === 33 &&
      data.schema === 1 &&
      equal(
        rows.map((r) => r.id),
        data.ids,
      ),
  );
  const cols = ["viewer.flame", "viewer.smoke"].map((k) =>
    traces.fields.indexOf(k),
  );
  must(cols.every((k) => k >= 0));
  rows.forEach((r, i) => {
    const rec = traces.records[i];
    must(
      r.id === rec.id &&
        rec.camera.length === r.scheduled &&
        rec.sensor.length === r.scheduled &&
        r.paired === r.scheduled - (r.id === "R22" ? 19 : 0) &&
        rec.camera.every((x) => Array.isArray(x)) &&
        rec.sensor.every((v, j) =>
          j < r.paired ? Array.isArray(v) && v.length === 6 : v === null,
        ),
    );
  });
  const full = Object.fromEntries(
    modes.map((mode) => [mode, rows.map((r) => r.scores[mode])]),
  );
  const result = new Map();
  for (const span of choices) {
    const ranges = data.bounds[span];
    must(
      equal(
        ranges,
        rows.map((r) => bounds(span, r)),
      ),
    );
    for (const kind of versionNames) {
      const key = rowKey(span, kind);
      const expected = data.conditions[key];
      const design = rows.map((row, i) =>
        rebuild(row, traces.records[i], cols, span, kind),
      );
      const scores = {},
        ranks = {};
      for (const mode of modes) {
        const values = train(design, methods[mode]);
        must(
          equal(values, expected.scores[mode]) &&
            equal(counts(rows, values), expected.marked[mode]),
        );
        if (mode === "duration" && span !== "whole")
          must(values.every((v) => v === 0));
        if (span === "whole" && kind === "exact")
          must(equal(values, full[mode]));
        scores[mode] = values;
        for (const omit of [false, true]) {
          const rank = byDate(rows, values, omit);
          const original = byDate(rows, full[mode], omit);
          checkPairCounts(
            rank,
            original,
            expected.ranks[mode][omit ? "omitBlank" : "all"],
          );
          if (!omit) {
            ranks[mode] = rank;
            must(Math.round(rank.mean * 240) === expected.ranks[mode].units);
          }
        }
      }
      const delta = ranks["C+S"].mean - ranks.C.mean;
      must(Math.round(delta * 240) === expected.delta);
      result.set(key, { ranks, scores, design, delta, ranges });
    }
  }
  must(result.size === 30 && Object.keys(data.conditions).length === 30);
  for (const span of ["whole", "first35"]) {
    const actual = data.conditions[rowKey(span, "exact")];
    for (const metric of [...modes, "delta"]) {
      const v = data.diagnostic[span][metric];
      const expected =
        metric === "delta" ? actual.delta : actual.ranks[metric].units;
      must(
        v.observed === expected &&
          v.histogram.every(
            ([x, n], i) =>
              Number.isInteger(x) &&
              Number.isInteger(n) &&
              n > 0 &&
              (i === 0 || v.histogram[i - 1][0] < x) &&
              x >= (metric === "delta" ? -240 : 0) &&
              x <= 240,
          ),
      );
      const count = (pred) =>
        v.histogram.filter(([x]) => pred(x)).reduce((a, [, n]) => a + n, 0);
      must(
        count(() => true) === 2310 &&
          count((x) => x === expected) === v.equal &&
          v.equal > 0 &&
          count((x) => x >= expected) === v.atLeast,
      );
    }
  }
  must(data.inputs["outputs/indoor-study.json"] === prior);
  return result;
}

function assignments(rows, day) {
  const ids = indices(rows.length).filter((i) => rows[i].day === day);
  const used = ids.filter((i) => rows[i].material).length;
  const sets = [];
  function pick(rest, position, chosen) {
    if (rest === 0) {
      sets.push({ yes: chosen, no: ids.filter((i) => !chosen.includes(i)) });
      return;
    }
    for (let i = position; i <= ids.length - rest; ++i)
      pick(rest - 1, i + 1, [...chosen, ids[i]]);
  }
  pick(used, 0, []);
  return sets;
}

// Vary training labels on one mixed date at a time. For each test date the
// label of its own records is used only when scoring the held-out predictions.
export function enumerate(rows, progress = () => {}) {
  const small = assignments(rows, 4),
    large = assignments(rows, 10);
  must(small.length === 5 && large.length === 462);
  const counter = Object.fromEntries(
    [...modes, "delta"].map((k) => [k, new Map()]),
  );
  const predict = (group, day) => {
    const reclassified = rows.map((r, i) =>
      r.day === day ? { ...r, material: group.yes.includes(i) } : r,
    );
    return Object.fromEntries(
      modes.map((k) => [k, train(reclassified, methods[k])]),
    );
  };
  const retained = small.map((g) => predict(g, 4));
  const twice = (g, values) => {
    let points = 0;
    for (const i of g.yes)
      for (const j of g.no) points += Math.sign(values[i] - values[j]) + 1;
    return points;
  };
  for (const [i, b] of large.entries()) {
    const onFour = predict(b, 10);
    for (const [j, a] of small.entries()) {
      const values = {};
      for (const k of modes)
        values[k] = 15 * twice(a, onFour[k]) + 2 * twice(b, retained[j][k]);
      values.delta = values["C+S"] - values.C;
      for (const [k, v] of Object.entries(values))
        counter[k].set(v, (counter[k].get(v) || 0) + 1);
    }
    if (i % 24 === 23 || i === large.length - 1)
      progress((i + 1) * small.length);
  }
  return Object.fromEntries(
    Object.entries(counter).map(([k, v]) => [
      k,
      [...v].sort(([x], [y]) => x - y),
    ]),
  );
}

export function verifyHistogram(result, reference) {
  for (const metric of [...modes, "delta"])
    must(equal(result[metric], reference[metric].histogram));
}
