// Counts from staged single-camera recordings. The arrays never identify a person.
((scope, factory) => {
  const api = factory();
  if (typeof module === "object" && module.exports) module.exports = api;
  else scope.CameraTransfer = api;
})(globalThis, () => {
  "use strict";
  const cams = ["G340", "G424", "G423"],
    sampleTimes = [10, 113, 207],
    cuts = [50, 30, 70];
  const names = [
    "center",
    "motion",
    "residual",
    "position",
    "content",
    "shifted",
    "full",
  ];
  const options = [
    "baseline",
    "center",
    "uniform",
    ...names.slice(1),
    "hindsight",
    "all",
  ];
  const range = (n) => Array.from({ length: n }, (_, i) => i);
  const check = (v) => {
    if (!v) throw Error("Invalid transfer data");
  };
  const integer = (v, max = 5000) => Number.isInteger(v) && v >= 0 && v <= max;
  const same = (a, b) => {
    if (a === b) return true;
    if (
      !a ||
      !b ||
      typeof a !== "object" ||
      typeof b !== "object" ||
      Array.isArray(a) !== Array.isArray(b)
    )
      return false;
    const k = Object.keys(a);
    return (
      k.length === Object.keys(b).length &&
      k.every((x) => Object.hasOwn(b, x) && same(a[x], b[x]))
    );
  };
  function ideal(grid) {
    const before = (a, b) =>
      a[0] !== b[0]
        ? a[0] > b[0]
        : a[1] !== b[1]
          ? a[1] > b[1]
          : a[2] !== b[2]
            ? a[2] > b[2]
            : a[8] < b[8];
    let first = 1;
    for (let i = 2; i <= 15; i++) if (before(grid[i], grid[first])) first = i;
    return first - 1;
  }
  function validate(row, i) {
    const [cam, sec, refs, ...models] = row;
    check(cam === Math.floor(i / 299) && sec === (i % 299) + 1);
    check(
      refs.length === 4 &&
        refs.every((v) => integer(v, 50)) &&
        refs[3] <= refs[0],
    );
    check(models.length === 2);
    for (const [sel, ...matrices] of models) {
      check(
        sel.length === 7 &&
          sel[0] === 7 &&
          sel.every((n) => integer(n, 14)) &&
          matrices.length === 3,
      );
      let total = null;
      for (const g of matrices) {
        check(g.length === 17);
        const n = g.map((a) => a[0] + a[1] + a[2] + a[8]);
        if (total) check(same(total, n));
        else total = n;
        for (let k = 0; k < g.length; k++) {
          const a = g[k];
          check(
            a.length === 9 &&
              a.every((v) => integer(v)) &&
              a[3] <= a[0] &&
              n[k] >= n[0],
          );
          check(refs.every((r, j) => g[0][j] <= a[j] && a[j] <= r));
          for (const [p, j] of [
            [sel[2] + 1, 4],
            [sel[3] + 1, 6],
          ]) {
            const x = g[p][0];
            check(
              a[j] - a[j + 1] === a[0] - x &&
                a[j] <= Math.min(a[0], refs[0] - x) &&
                a[j + 1] <= Math.min(x, refs[0] - a[0]) &&
                (k !== p || a[j] + a[j + 1] === 0),
            );
          }
        }
      }
    }
  }
  const dict = (keys, make) => Object.fromEntries(keys.map((k) => [k, make()]));
  function summary(rows, model, q) {
    const out = {
      images: 0,
      unlabeled: 0,
      refs: [0, 0, 0, 0],
      adjacent: 0,
      agreement: 0,
      moves: dict(names, () => 0),
      picks: dict(names, () => Array(15).fill(0)),
      values: dict(options, () => Array(10).fill(0)),
    };
    let prev = null;
    for (const row of rows) {
      const [camera, t, refs] = row,
        selected = row[model + 3][0],
        g = row[model + 3][q + 1];
      const adjacent = !!prev && prev[0] === camera && prev[1] + 1 === t;
      const empty = refs.every((a) => a === 0);
      out.images++;
      out.adjacent += Number(adjacent);
      out.unlabeled += Number(empty);
      refs.forEach((v, j) => {
        out.refs[j] += v;
      });
      out.agreement += Number(selected[2] === selected[6]);
      const picks = { baseline: 0, all: 16, hindsight: ideal(g) + 1 };
      names.forEach((k, j) => {
        const loc = selected[j];
        out.picks[k][loc]++;
        if (adjacent && prev[model + 3][0][j] !== loc) out.moves[k]++;
        picks[k] = loc + 1;
      });
      const accumulate = (k, i, w) => {
        const a = g[i],
          totals = out.values[k];
        for (let f = 0; f < 9; f++) totals[f] += w * a[f];
        if (empty) totals[9] += w * a[8];
      };
      for (const k in picks) accumulate(k, picks[k], 15);
      for (let i = 1; i <= 15; i++) accumulate("uniform", i, 1);
      prev = row;
    }
    return out;
  }
  function tables(rows) {
    check(rows.length === 897);
    rows.forEach(validate);
    return range(2).map((m) =>
      range(3).map((q) => {
        const score = (x) => summary(x, m, q),
          views = range(3);
        return {
          overall: score(rows),
          cameras: views.map((k) => score(rows.filter((r) => r[0] === k))),
          omitted: views.map((k) => score(rows.filter((r) => r[0] !== k))),
          blocks: views.map((k) =>
            range(5).map((b) =>
              score(
                rows.filter((r) => r[0] === k && Math.floor(r[1] / 60) === b),
              ),
            ),
          ),
        };
      }),
    );
  }
  async function digest(charts) {
    return Array.from(
      new Uint8Array(
        await crypto.subtle.digest(
          "SHA-256",
          new TextEncoder().encode(JSON.stringify(charts) + "\n"),
        ),
      ),
    )
      .map((v) => v.toString(16).padStart(2, "0"))
      .join("");
  }
  async function verify(input, report) {
    check(
      input.plan === report.plan &&
        report.schema === 1 &&
        input.schema === 1 &&
        report.runs === 2 &&
        report.callsEach === 28704 &&
        report.valueUnits === 15 &&
        same(cams, report.cameras) &&
        same(names, report.regions) &&
        same(names, input.choices) &&
        same(options, report.methods) &&
        same(cuts, report.iouPercent),
    );
    const rows = input.seconds;
    const computed = tables(rows);
    check(
      same(computed, report.tables) &&
        (await digest(computed)) === report.tableHashes[0],
    );
    const first = computed[0][0].overall;
    check(
      first.refs[0] === 1074 &&
        first.refs[0] + first.refs[1] + first.refs[2] === 3611 &&
        first.unlabeled === 221 &&
        first.images === 897 &&
        first.adjacent === 894,
    );
    const repeat = rows.slice();
    let last = -1;
    for (const row of input.secondPassChanges) {
      const idx = row[0] * 299 + row[1] - 1;
      check(idx > last && idx < rows.length && !same(row, rows[idx]));
      check(report.differences.some(([k, t]) => row[0] === k && row[1] === t));
      repeat[idx] = row;
      last = idx;
    }
    const second = input.secondPassChanges.length ? tables(repeat) : computed;
    check((await digest(second)) === report.tableHashes[1]);
    return { first: computed, second };
  }
  return {
    names,
    options,
    cams,
    sampleTimes,
    cuts,
    summary,
    verify,
    tables,
    ideal,
    same,
  };
});
