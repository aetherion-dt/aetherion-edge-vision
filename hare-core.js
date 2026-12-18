/* Replay only aggregate count tables. No pixels, poses, names or per-clip decisions. */
((root) => {
  "use strict";
  const methods = ["instant", "temporal", "trajectory"];
  const states = ["flag", "clear", "hold"];
  const cohorts = ["all", "DAY", "NIGHT", "complete"];
  const activity = ["Fall", "NGD", "NGU", "SIT", "WALK"];
  const variants = ["intact", "blackout", "censor"];
  const models = ["fall", "multi"];
  const sum = (a) => a.reduce((x, y) => x + y, 0);
  const add = (rows) => rows[0].map((_, i) => sum(rows.map((r) => r[i])));
  const rate = (n, d) => (d ? n / d : null);
  const check = (ok) => {
    if (!ok) throw Error("Invalid study tables");
  };
  const count = (n) => Number.isSafeInteger(n) && n >= 0;
  const keys = (obj, expected) =>
    check(
      Object.keys(obj).length === expected.length &&
        expected.every((k) => Object.hasOwn(obj, k)),
    );
  const close = (v, expected) =>
    expected === null
      ? v === null
      : Number.isFinite(v) && Math.abs(v - expected) < 5.01e-9;
  function chosen(block, act) {
    const a = Object.keys(block.paired);
    if (act === "daily") return a.filter((x) => x !== "Fall");
    check(a.includes(act));
    return [act];
  }
  const paired = (block, act) =>
    add(chosen(block, act).map((a) => block.paired[a]));
  function outcomes(block, rule, act) {
    if (rule === "trajectory")
      return add(chosen(block, act).map((a) => block.wholeClip[a]));
    const cells = paired(block, act);
    check(methods.slice(0, 2).includes(rule));
    const byRow = rule === "instant";
    return [0, 1, 2].map((i) =>
      sum([0, 1, 2].map((j) => cells[byRow ? i * 3 + j : j * 3 + i])),
    );
  }
  function score(block, rule) {
    const [tp, fn, holdPos] = outcomes(block, rule, "Fall");
    const [fp, tn, holdNeg] = outcomes(block, rule, "daily");
    const positives = tp + fn + holdPos,
      negatives = fp + tn + holdNeg;
    return {
      tp,
      fp,
      tn,
      fn,
      holdPos,
      holdNeg,
      precision: rate(tp, tp + fp),
      recall: rate(tp, positives),
      falseFlagRate: rate(fp, negatives),
      holdRate: rate(holdPos + holdNeg, positives + negatives),
    };
  }
  function validate(data) {
    check(
      data.schema === 1 &&
        data.panels.length === 12 &&
        data.forwards === data.ticks * 4 &&
        count(data.ticks) &&
        data.ticks > 0 &&
        count(data.sourceFrames) &&
        data.sourceFrames >= data.ticks,
    );
    keys(data.leaveOneOut, ["recall", "falseFlagRate", "holdRate"]);
    for (const endpoints of Object.values(data.leaveOneOut)) {
      const [lo, hi] = endpoints;
      check(
        endpoints.length === 2 &&
          Number.isFinite(lo) &&
          Number.isFinite(hi) &&
          lo >= -1 &&
          hi <= 1 &&
          lo <= hi,
      );
    }
    data.panels.forEach(({ model, step, input, groups }, i) => {
      check(
        model === models[Math.floor(i / 6)] &&
          step === (i % 6 < 3 ? 1 : 2) &&
          input === variants[i % 3],
      );
      keys(groups, cohorts);
      for (const [k, id] of cohorts.entries()) {
        const block = groups[id];
        const labels = k === 3 ? ["Fall", "daily"] : activity;
        const n = [18, 9, 9, 15][k];
        for (const field of ["paired", "wholeClip"]) {
          keys(block[field], labels);
          for (const label of labels) {
            const row = block[field][label];
            const want =
              label === "daily" ? 60 : label === "SIT" && k !== 1 ? n - 3 : n;
            check(
              Array.isArray(row) &&
                row.length === (field === "paired" ? 9 : 3) &&
                row.every(count) &&
                sum(row) === want,
            );
            if (!k)
              check(
                row.every(
                  (v, j) =>
                    v ===
                    groups.DAY[field][label][j] + groups.NIGHT[field][label][j],
                ),
              );
          }
        }
        keys(block.metrics, methods);
        const scores = methods.map((rule) => {
          const actual = score(block, rule),
            published = block.metrics[rule];
          keys(published, Object.keys(actual));
          for (const [key, v] of Object.entries(actual))
            check(
              Number.isInteger(v)
                ? published[key] === v
                : close(published[key], v),
            );
          return actual;
        });
        keys(block.difference, ["recall", "falseFlagRate", "holdRate"]);
        for (const [key, v] of Object.entries(block.difference))
          check(close(v, scores[1][key] - scores[0][key]));
        keys(block.inputs, ["absent", "multiple", "usable", "ticks"]);
        const { absent, multiple, usable, ticks } = block.inputs;
        check(
          Object.values(block.inputs).every(count) &&
            ticks >= n &&
            absent + multiple + usable <= ticks,
        );
        if (!k) {
          check(
            Object.keys(block.inputs).every(
              (x) =>
                block.inputs[x] ===
                groups.DAY.inputs[x] + groups.NIGHT.inputs[x],
            ),
          );
          check(
            step === 1
              ? ticks === data.ticks
              : 2 * ticks >= data.ticks && 2 * ticks <= data.ticks + 87,
          );
        }
        if (input === "censor") {
          const ref = data.panels[i - 2].groups[id].inputs;
          check(
            ticks === ref.ticks &&
              absent === ref.absent &&
              multiple === ref.multiple &&
              usable <= ref.usable,
          );
        }
      }
    });
    return data;
  }
  function csv(data) {
    const rows = [
      [
        "detector",
        "hz",
        "input",
        "cohort",
        "activity",
        "instant",
        "temporal",
        "clips",
      ],
    ];
    for (const panel of data.panels) {
      for (const cohort of cohorts) {
        const items = panel.groups[cohort];
        for (const [activity, cells] of Object.entries(items.paired)) {
          cells.forEach((value, i) =>
            rows.push([
              panel.model,
              5 / panel.step,
              panel.input,
              cohort,
              activity,
              states[Math.floor(i / 3)],
              states[i % 3],
              value,
            ]),
          );
        }
      }
    }
    return rows.map((r) => r.join(",")).join("\r\n") + "\r\n";
  }
  const lib = {
    methods,
    states,
    cohorts,
    activity,
    variants,
    models,
    sum,
    paired,
    outcomes,
    score,
    validate,
    csv,
  };
  if (typeof module !== "undefined" && module.exports) module.exports = lib;
  else root.HareCounts = lib;
})(globalThis);
