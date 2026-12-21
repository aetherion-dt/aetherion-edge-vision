import test from "node:test";
import assert from "node:assert/strict";
import { readFileSync } from "node:fs";
import {
  compareMinutes,
  reversals,
  sensitivity,
  explainChange,
  recoveryRanges,
  boundedChange,
  reviewMagnitude,
  reviewDifferences,
  durationStudy,
  gapTimeline,
  priorityWindow,
  recoveryPlan,
  rankGapStarts,
  compareRecoveryWindows,
  correctionQueue,
} from "./crossings-core.mjs";

const { crossings } = JSON.parse(
  readFileSync(new URL("outputs/crossings.json", import.meta.url), "utf8"),
);

test("recording and displayed five-minute totals", () => {
  assert.equal(crossings.length, 60);
  assert.equal(
    crossings.reduce((a, b) => a + b),
    1908,
  );
  assert.deepEqual(compareMinutes(crossings, 48, true), {
    prior: 157,
    recent: 115,
    valid: 9,
    filled: -42,
    complete: null,
  });
  assert.equal(compareMinutes(crossings, 48).complete, 13);
});

test("sweep agrees with an independent sum and strict sign reversal", () => {
  const cases = [];
  for (let end = 9; end < 60; end++) {
    let before = 0,
      after = 0;
    for (let j = 0; j < 5; j++) {
      before += crossings[end - 5 - j];
      after += crossings[end - j];
    }
    if (after > before && after - crossings[end] < before) cases.push(end);
    assert.equal(compareMinutes(crossings, end, true).complete, null);
  }
  assert.equal(cases.length, 25);
  assert.deepEqual(reversals(crossings), cases);
});

test("zeros remain valid, ties do not reverse, missing values block comparisons", () => {
  const ten = Array(10).fill(0);
  assert.equal(compareMinutes(ten, 9).complete, 0);
  ten[9] = 4;
  assert.deepEqual(reversals(ten), []);
  ten[0] = null;
  assert.equal(compareMinutes(ten, 9).complete, null);
  assert.deepEqual(reversals(ten), []);
  assert.throws(() => compareMinutes(ten, 8));
  ten[3] = -1;
  assert.throws(() => compareMinutes(ten, 9));
});

test("all 510 position trials match direct subtraction without altering the recording", () => {
  const frozen = Object.freeze([...crossings]);
  let flips = 0;
  for (let end = 9; end < 60; end++) {
    const raw = compareMinutes(frozen, end).complete;
    const expected = [];
    for (let k = 0; k < 10; k++) {
      const masked = compareMinutes(frozen, end, true, k);
      const delta = raw + (k < 5 ? 1 : -1) * frozen[end - 9 + k];
      assert.equal(masked.filled, delta);
      assert.equal(masked.complete, null);
      expected.push(delta);
    }
    const count = expected.filter((d) => raw * d < 0).length;
    assert.deepEqual(sensitivity(frozen, end), {
      low: Math.min(...expected),
      high: Math.max(...expected),
      flips: count,
    });
    flips += count;
  }
  assert.equal(flips, 210);
  assert.deepEqual(sensitivity(frozen, 48), { low: -42, high: 54, flips: 5 });
});
test("position sweep excludes ties and requires a complete baseline", () => {
  const flat = Array(10).fill(3);
  assert.equal(sensitivity(flat, 9).flips, 0);
  for (const pos of [-1, 10, 2.5])
    assert.throws(() => compareMinutes(flat, 9, true, pos), RangeError);
  flat[1] = null;
  assert.equal(sensitivity(flat, 9), null);
});

test("minute pairs explain the recorded change and zero-fill error for every window", () => {
  for (let i = 9; i < crossings.length; i++) {
    const base = compareMinutes(crossings, i);
    for (const hidden of [null, 0, 1, 2, 3, 4, 5, 6, 7, 8, 9]) {
      const { pairs, effect } = explainChange(crossings, i, hidden);
      const trial = compareMinutes(crossings, i, hidden !== null, hidden ?? 9);
      assert.equal(
        pairs.reduce((a, p) => a + p.recorded, 0),
        base.complete,
      );
      assert.equal(
        pairs.reduce((a, p) => a + p.filled, 0),
        trial.filled,
      );
      assert.equal(effect, trial.filled - base.complete);
      assert.equal(
        pairs.filter((p) => p.affected).length,
        hidden === null ? 0 : 1,
      );
    }
  }
});

test("the simulated error is distinct from the largest recorded change", () => {
  const { pairs, largest, effect } = explainChange(crossings, 48, 9);
  assert.deepEqual(
    pairs.map((p) => p.recorded),
    [-13, 1, 5, -10, 30],
  );
  assert.equal(largest, 30);
  assert.equal(effect, -55);
  assert.equal(pairs[4].filled, -25);
  assert.equal(explainChange(crossings, 48, 0).effect, 41);
  assert.equal(explainChange(Array(10).fill(null), 9), null);
  assert.throws(() => explainChange(crossings, 48, 10), RangeError);
});

test("one unknown minute: every candidate count has exactly one outcome without reading the hidden observation", () => {
  const outcomes = [0, 0, 0, 0];
  for (let end = 9; end < 60; end++)
    for (let k = 0; k < 10; k++) {
      const sample = crossings.slice(end - 9, end + 1);
      sample[k] = null;
      const result = recoveryRanges(sample);
      outcomes[Object.values(result).filter(Boolean).length]++;
      for (let count = 0; count <= 300; count++) {
        const matches = Object.entries(result).filter(
          ([, range]) =>
            range &&
            range[0] <= count &&
            (range[1] === null || count <= range[1]),
        );
        const recovered = sample.with(k, count);
        const delta = recovered.reduce(
          (sum, n, i) => sum + (i < 5 ? -n : n),
          0,
        );
        assert.equal(matches.length, 1);
        assert.equal(
          matches[0][0],
          delta < 0 ? "decrease" : delta > 0 ? "increase" : "equal",
        );
      }
    }
  assert.deepEqual(outcomes, [0, 41, 4, 465]);
});
test("threshold includes a possible tie at zero and rejects incomplete evidence", () => {
  const sample = crossings.slice(39, 49);
  sample[9] = null;
  assert.deepEqual(recoveryRanges(sample), {
    decrease: [0, 41],
    equal: [42, 42],
    increase: [43, null],
  });
  assert.deepEqual(recoveryRanges([...Array(9).fill(0), null]), {
    decrease: null,
    equal: [0, 0],
    increase: [1, null],
  });
  sample[1] = null;
  assert.equal(recoveryRanges(sample), null);
  assert.equal(recoveryRanges(crossings.slice(0, 10)), null);
  assert.throws(() => recoveryRanges([null]), RangeError);
});

test("conditional changes respect ties, reversed halves, invalid limits and incomplete evidence", () => {
  const sample = crossings.slice(39, 49);
  sample[9] = null;
  for (const [lo, hi, min, max, direction] of [
    [0, 41, -42, -1, "decrease"],
    [42, 42, 0, 0, "equal"],
    [43, 55, 1, 13, "increase"],
    [42, 43, 0, 1, "hold"],
    [41, 42, -1, 0, "hold"],
    [40, 55, -2, 13, "hold"],
  ])
    assert.deepEqual(boundedChange(sample, lo, hi), { min, max, direction });
  for (const [lo, hi] of [
    [-1, 1],
    [1, 0],
    [1, 1.5],
    [0, Infinity],
    [0, Number.MAX_SAFE_INTEGER],
  ])
    assert.throws(() => boundedChange(sample, lo, hi), RangeError);
  sample[0] = null;
  assert.equal(boundedChange(sample, 0, 1), null);
  sample[9] = 55;
  assert.deepEqual(boundedChange(sample, 40, 50), {
    min: 4,
    max: 14,
    direction: "increase",
  });
});
test("interval decisions match explicit completion across all 510 omissions", () => {
  for (let i = 9; i < 60; i++)
    for (let k = 0; k < 10; k++) {
      const window = crossings.slice(i - 9, i + 1);
      window[k] = null;
      const results = Array.from(
        { length: 31 },
        (_, n) => compareMinutes(window.with(k, n + 20), 9).complete,
      );
      const signs = new Set(results.map(Math.sign));
      const direction =
        signs.size > 1
          ? "hold"
          : results[0] > 0
            ? "increase"
            : results[0] < 0
              ? "decrease"
              : "equal";
      assert.deepEqual(boundedChange(window, 20, 50), {
        min: Math.min(...results),
        max: Math.max(...results),
        direction,
      });
    }
});

test("one-sided evidence distinguishes missing limits from zero, including ties", () => {
  const recent = crossings.slice(39, 49);
  recent[9] = null;
  assert.deepEqual(boundedChange(recent, 43, null), {
    min: 1,
    max: null,
    direction: "increase",
  });
  assert.deepEqual(boundedChange(recent, 42, null), {
    min: 0,
    max: null,
    direction: "hold",
  });
  assert.deepEqual(boundedChange(recent, null, 41), {
    min: -42,
    max: -1,
    direction: "decrease",
  });
  assert.deepEqual(boundedChange(recent, null, 0), {
    min: -42,
    max: -42,
    direction: "decrease",
  });
  assert.deepEqual(boundedChange(recent, 0, null), {
    min: -42,
    max: null,
    direction: "hold",
  });
  assert.equal(boundedChange(recent, null, null), null);
  const prior = crossings.slice(39, 49);
  prior[0] = null;
  assert.deepEqual(boundedChange(prior, 55, null), {
    min: null,
    max: -1,
    direction: "decrease",
  });
  assert.deepEqual(boundedChange(prior, null, 53), {
    min: 1,
    max: 54,
    direction: "increase",
  });
  for (const [a, b] of [
    [null, -1],
    [1.1, null],
    [null, Infinity],
    [NaN, null],
  ])
    assert.throws(() => boundedChange(prior, a, b), RangeError);
});
test("all one-sided decisions match independent endpoint checks for every omission", () => {
  for (let i = 9; i < 60; i++)
    for (let k = 0; k < 10; k++) {
      const window = crossings.slice(i - 9, i + 1);
      window[k] = null;
      const complete = (n) => compareMinutes(window.with(k, n), 9).complete;
      for (const [a, b] of [
        [0, null],
        [35, null],
        [null, 35],
        [null, 0],
      ]) {
        const ends = [complete(a ?? 0), complete(b ?? 10000)];
        const direction = ends.every((x) => x > 0)
          ? "increase"
          : ends.every((x) => x < 0)
            ? "decrease"
            : ends.every((x) => x === 0)
              ? "equal"
              : "hold";
        assert.equal(boundedChange(window, a, b).direction, direction);
      }
    }
});

test("review magnitude separates direction from action at inclusive limits", () => {
  for (const [min, max, expected] of [
    [10, null, "all"],
    [null, -10, "all"],
    [-10, -10, "all"],
    [1, 10, "some"],
    [-10, 9, "some"],
    [-9, 9, "none"],
    [0, 0, "none"],
    [-80, 80, "some"],
    [null, 0, "some"],
    [0, null, "some"],
  ])
    assert.equal(reviewMagnitude({ min, max }, 10), expected);
  assert.equal(reviewMagnitude(null, 10), null);
  for (const cutoff of [0, -1, 0.1, NaN, Infinity, "10"])
    assert.throws(
      () => reviewMagnitude({ min: 1, max: 2 }, cutoff),
      RangeError,
    );
});
test("priority agrees with all explicit completions for 510 simulated gaps", () => {
  for (let end = 9; end < 60; end++)
    for (let k = 0; k < 10; k++) {
      const sample = crossings.slice(end - 9, end + 1);
      sample[k] = null;
      const changes = Array.from({ length: 31 }, (_, n) =>
        Math.abs(compareMinutes(sample.with(k, n + 20), 9).complete),
      );
      for (const cutoff of [1, 10, 30, 60]) {
        const hits = changes.filter((v) => v >= cutoff).length;
        assert.equal(
          reviewMagnitude(boundedChange(sample, 20, 50), cutoff),
          hits === 0 ? "none" : hits === changes.length ? "all" : "some",
        );
      }
    }
});

test("review differences classify omissions against the recorded magnitude, including equal cutoffs", () => {
  for (const cutoff of [1, 10, 14, 30, 1000]) {
    const expected = { missed: [], extra: [], unchanged: 0, trials: 510 };
    for (let end = 9; end < 60; end++) {
      const v = crossings.slice(end - 9, end + 1);
      const diff = (values) =>
        values.reduce((s, n, k) => s + (k < 5 ? -n : n), 0);
      const original = diff(v);
      for (let offset = 0; offset < 10; offset++) {
        const filled = diff(v.with(offset, 0));
        if (Math.abs(original) < cutoff && Math.abs(filled) >= cutoff)
          expected.extra.push({ end, offset, original, filled });
        else if (Math.abs(original) >= cutoff && Math.abs(filled) < cutoff)
          expected.missed.push({ end, offset, original, filled });
        else expected.unchanged++;
      }
    }
    assert.deepEqual(reviewDifferences(crossings, cutoff), expected);
  }
  const r = reviewDifferences(crossings, 10);
  assert.deepEqual(
    [r.missed.length, r.extra.length, r.unchanged],
    [66, 138, 306],
  );
});
test("opposite signs alone do not change review status and incomplete windows are excluded", () => {
  const r = reviewDifferences(crossings, 10);
  assert.ok(
    ![...r.missed, ...r.extra].some((x) => x.end === 48 && x.offset === 9),
  );
  assert.equal(reviewDifferences(crossings.with(20, null), 10).trials, 410);
  assert.equal(reviewDifferences(Array(10).fill(0), 10).unchanged, 10);
  for (const n of [0, -1, 1.5, NaN])
    assert.throws(() => reviewDifferences(crossings, n), RangeError);
});

test("every gap length and position agrees with direct zero replacement, including midpoint crossings", () => {
  for (const cutoff of [1, 10, 30, 1000]) {
    for (const row of durationStudy(crossings, cutoff)) {
      const d = row.duration;
      const fresh = () => ({ trials: 0, missed: 0, extra: 0 });
      const expected = {
        all: fresh(),
        across: fresh(),
        within: fresh(),
        duration: d,
      };
      for (let i = 0; i <= 50; i++) {
        const v = crossings.slice(i, i + 10);
        const review = (a) =>
          Math.abs(a.reduce((s, x, j) => s + (j < 5 ? -x : x), 0)) >= cutoff;
        const base = review(v);
        for (let j = 0; j <= 10 - d; j++) {
          const filled = review(v.slice().fill(0, j, j + d));
          const subset =
            j <= 4 && j + d - 1 >= 5 ? expected.across : expected.within;
          for (const counts of [expected.all, subset]) {
            counts.trials++;
            if (base !== filled) counts[base ? "missed" : "extra"]++;
          }
        }
      }
      assert.deepEqual(row, expected);
    }
  }
});
test("a missing baseline is excluded for all lengths and impossible strata have zero trials", () => {
  const rows = durationStudy(crossings.with(20, null), 10);
  assert.equal(rows[0].across.trials, 0);
  assert.equal(rows[4].all.trials, 41 * 6);
  assert.equal(rows[4].within.trials, 41 * 2);
  assert.deepEqual(durationStudy(crossings, 10)[1].across, {
    trials: 51,
    missed: 9,
    extra: 7,
  });
  for (const d of [0, 6, 1.5])
    assert.throws(() => reviewDifferences(crossings, 10, d), RangeError);
});

test("one fixed gap switches from missed to extra before leaving the window", () => {
  const rows = gapTimeline(crossings, 48, 30);
  assert.deepEqual(
    rows.slice(1, 3).map((r) => [r.original, r.filled, r.state]),
    [
      [31, -24, "missed"],
      [12, -43, "extra"],
    ],
  );
  assert.deepEqual(rows.at(-1), {
    end: 58,
    offset: -1,
    original: 39,
    filled: 39,
    state: "outside",
  });
});
test("each fixed minute follows an independent rolling sum through both halves", () => {
  for (let i = 0; i < crossings.length; i++) {
    const rows = gapTimeline(crossings, i, 10);
    assert.equal(rows[0].end, Math.max(9, i));
    assert.equal(rows.at(-1).end, Math.min(i + 10, 59));
    const copy = crossings.slice();
    copy[i] = 0;
    for (const [k, r] of rows.entries()) {
      assert.equal(r.end, rows[0].end + k);
      const diff = (a) =>
        a
          .slice(r.end - 9, r.end + 1)
          .reduce((v, n, j) => v + (j < 5 ? -n : n), 0);
      assert.equal(r.original, diff(crossings));
      assert.equal(r.filled, diff(copy));
      assert.equal(r.end - 9 + r.offset, i);
      const review = Math.abs(r.original) >= 10,
        simulated = Math.abs(r.filled) >= 10;
      assert.equal(
        r.state,
        r.end === i + 10
          ? "outside"
          : review === simulated
            ? "same"
            : review
              ? "missed"
              : "extra",
      );
    }
  }
});
test("source gaps withhold decisions, observed zero remains valid and inputs are checked", () => {
  const data = Array(20).fill(0);
  data[9] = null;
  const rows = gapTimeline(data, 9, 10);
  assert.ok(
    rows.slice(0, 10).every((r) => r.state === "unknown" && r.filled === null),
  );
  assert.equal(rows.at(-1).state, "outside");
  data[9] = 0;
  assert.equal(gapTimeline(data, 9, 10)[0].state, "same");
  assert.throws(() => gapTimeline(data, 20, 10), RangeError);
  assert.throws(() => gapTimeline(data, 0, 0), RangeError);
});

test("prioritize missed reviews over larger added changes at a fixed timestamp", () => {
  const rows = gapTimeline(crossings, 48, 30);
  const snapshot = structuredClone(rows);
  assert.deepEqual(priorityWindow(rows), {
    end: 52,
    offset: 5,
    original: 42,
    filled: -13,
    state: "missed",
  });
  assert.deepEqual(rows, snapshot);
  assert.equal(priorityWindow(gapTimeline(crossings, 48, 10)), null);
  assert.equal(priorityWindow(gapTimeline(crossings, 48, 80)).end, 55);
});
test("rank negative changes by magnitude and break ties by earliest end", () => {
  for (const state of ["extra", "missed"]) {
    const key = state === "extra" ? "filled" : "original";
    const rows = [-25, 25, 15].map((n, i) => ({
      state,
      end: 10 + i,
      [key]: n,
    }));
    assert.equal(priorityWindow(rows.reverse()).end, 10);
  }
  assert.equal(
    priorityWindow([{ state: "unknown" }, { state: "outside" }]),
    null,
  );
  assert.equal(priorityWindow([]), null);
});

test("a five-minute delay excludes the recovery minute and measures waiting per window", () => {
  const rows = gapTimeline(crossings, 48, 30);
  assert.deepEqual(recoveryPlan(rows, 5), {
    windows: 5,
    missed: 2,
    extra: 3,
    unknown: 0,
    waitMinutes: 15,
  });
  assert.deepEqual(recoveryPlan(rows, 10), {
    windows: 10,
    missed: 2,
    extra: 6,
    unknown: 0,
    waitMinutes: 55,
  });
  for (const invalid of [0, 1.5, 11])
    assert.throws(() => recoveryPlan(rows, invalid), RangeError);
});
test("use elapsed time at recording edges, excluding unknown baselines", () => {
  assert.equal(recoveryPlan(gapTimeline(crossings, 0, 30), 5).windows, 0);
  assert.equal(recoveryPlan(gapTimeline(crossings, 0, 30), 10).waitMinutes, 1);
  assert.equal(
    recoveryPlan(gapTimeline(crossings, 59, 30), 10).waitMinutes,
    10,
  );
  const data = crossings.slice();
  data[48] = null;
  assert.deepEqual(recoveryPlan(gapTimeline(data, 48, 30), 5), {
    windows: 0,
    missed: 0,
    extra: 0,
    unknown: 5,
    waitMinutes: 0,
  });
});

test("only affected decisions before recovery enter the correction queue", () => {
  const rows = gapTimeline(crossings, 48, 30);
  assert.deepEqual(
    correctionQueue(rows, 5).map((r) => [r.end, r.ageMinutes, r.state]),
    [
      [52, 1, "missed"],
      [49, 4, "missed"],
      [50, 3, "extra"],
      [51, 2, "extra"],
      [48, 5, "extra"],
    ],
  );
  assert.equal(correctionQueue(rows, 1)[0].end, 48);
  assert.deepEqual(correctionQueue(gapTimeline(crossings, 48, 10), 10), []);
  assert.throws(() => correctionQueue(rows, 0), RangeError);
});
test("replay correction decisions independently for every gap and delay", () => {
  const data = crossings.slice();
  data[24] = null;
  for (let m = 0; m < data.length; m++) {
    const rows = gapTimeline(data, m, 30);
    for (let delay = 1; delay <= 10; delay++) {
      const q = correctionQueue(rows, delay);
      const expected = rows.filter(
        (r) =>
          r.original !== null &&
          r.end < m + delay &&
          Math.abs(r.original) >= 30 !== Math.abs(r.filled) >= 30,
      );
      assert.deepEqual(
        q.map((r) => r.end).sort((a, b) => a - b),
        expected.map((r) => r.end),
      );
      assert.ok(q.every((r) => r.ageMinutes === m + delay - r.end));
    }
  }
});

test("compare equal recovery horizons, then break ties by added reviews and start", () => {
  const ranked = rankGapStarts(crossings, 30, 5);
  assert.equal(ranked.length, 47);
  assert.deepEqual(ranked.slice(0, 4), [
    { minute: 52, missed: 3, extra: 2 },
    { minute: 54, missed: 3, extra: 1 },
    { minute: 55, missed: 3, extra: 0 },
    { minute: 48, missed: 2, extra: 3 },
  ]);
  assert.deepEqual(
    rankGapStarts(Array(14).fill(0), 30, 4).map((r) => r.minute),
    [9, 10],
  );
  assert.throws(() => rankGapStarts([], 30, 0), RangeError);
  assert.throws(() => rankGapStarts([], 0, 5), RangeError);
});
test("compare every start against independent zero-filled slices, excluding incomplete histories", () => {
  const values = crossings.slice();
  values[32] = null;
  for (const d of [1, 5, 10]) {
    const result = rankGapStarts(values, 30, d);
    const expected = [];
    for (let m = 9; m + d <= values.length; m++) {
      if (values.slice(m - 9, m + d).includes(null)) continue;
      const filled = values.slice();
      filled[m] = 0;
      let missed = 0,
        extra = 0;
      for (let e = m; e < m + d; e++) {
        const review = (a) => Math.abs(compareMinutes(a, e).complete) >= 30;
        if (review(values) && !review(filled)) missed++;
        if (!review(values) && review(filled)) extra++;
      }
      expected.push({ minute: m, missed, extra });
    }
    assert.deepEqual(
      result.sort((a, b) => a.minute - b.minute),
      expected,
    );
  }
  assert.deepEqual(rankGapStarts(Array(60).fill(null), 30, 5), []);
});

test("the largest current impact need not offer the most recoverable reviews", () => {
  const ranked = rankGapStarts(crossings, 30, 5, 1);
  assert.deepEqual(ranked[0], {
    minute: 54,
    missed: 3,
    extra: 0,
    before: { missed: 3, extra: 1 },
    after: { missed: 0, extra: 1 },
  });
  assert.equal(ranked.find((r) => r.minute === 52).missed, 2);
  assert.equal(rankGapStarts(crossings, 30, 10, 5)[0].minute, 27);
  for (const bad of [0, 1.5, 5, 10])
    assert.throws(() => rankGapStarts(crossings, 30, 5, bad), RangeError);
});
test("recovery gains match the changed interval with identical eligible starts", () => {
  const data = crossings.slice();
  data[31] = null;
  for (const [delay, target] of [
    [10, 5],
    [5, 1],
  ]) {
    const ranked = rankGapStarts(data, 30, delay, target);
    const starts = (rs) => rs.map((r) => r.minute).sort((a, b) => a - b);
    assert.deepEqual(starts(ranked), starts(rankGapStarts(data, 30, delay)));
    for (const r of ranked) {
      const changed = gapTimeline(data, r.minute, 30).filter(
        (row) => row.end >= r.minute + target && row.end < r.minute + delay,
      );
      for (const key of ["missed", "extra"])
        assert.equal(r[key], changed.filter((row) => row.state === key).length);
    }
  }
});

test("one-minute recovery retains the first miss but restores subsequent decisions", () => {
  const rows = compareRecoveryWindows(gapTimeline(crossings, 52, 30), 5, 1);
  assert.deepEqual(
    rows.map((r) => [r.end, r.before, r.after, r.from, r.to]),
    [
      [52, "missed", "missed", -3, -3],
      [53, "extra", "same", -56, -11],
      [54, "extra", "same", -58, -13],
      [55, "missed", "same", -8, 37],
      [56, "missed", "same", -12, 33],
    ],
  );
});
test("per-window decisions reconcile with both totals and withhold incomplete comparisons", () => {
  for (const [delay, target] of [
    [10, 5],
    [5, 1],
  ]) {
    for (const r of rankGapStarts(crossings, 30, delay, target)) {
      const rows = compareRecoveryWindows(
        gapTimeline(crossings, r.minute, 30),
        delay,
        target,
      );
      for (const stage of ["before", "after"])
        for (const state of ["missed", "extra"])
          assert.equal(
            rows.filter((w) => w[stage] === state).length,
            r[stage][state],
          );
    }
  }
  const sparse = crossings.slice();
  sparse[53] = null;
  assert.equal(compareRecoveryWindows(gapTimeline(sparse, 52, 30), 5, 1), null);
  assert.equal(
    compareRecoveryWindows(gapTimeline(crossings, 59, 30), 5, 1),
    null,
  );
  assert.throws(() => compareRecoveryWindows([], 5, null), RangeError);
});
