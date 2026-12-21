// Each array position is one full minute. Default to the original last-minute test.
export function compareMinutes(values, end, hide = false, offset = 9) {
  if (
    !Array.isArray(values) ||
    !Number.isInteger(offset) ||
    offset < 0 ||
    offset > 9 ||
    !Number.isInteger(end) ||
    end < 9 ||
    end >= values.length
  )
    throw new RangeError("Select ten consecutive minutes");
  const sample = values.slice(end - 9, end + 1);
  for (const n of sample) {
    if (n !== null && (!Number.isSafeInteger(n) || n < 0))
      throw new TypeError("Expected a count or null");
  }
  if (hide) sample[offset] = null;
  const total = (part) => part.reduce((a, v) => a + (v ?? 0), 0);
  const prior = total(sample.slice(0, 5));
  const recent = total(sample.slice(5));
  const valid = sample.filter((n) => n !== null).length;
  return {
    prior,
    recent,
    valid,
    filled: recent - prior,
    complete: valid === 10 ? recent - prior : null,
  };
}

export function reversals(values) {
  const ends = [];
  for (let i = 9; i < values.length; i++) {
    const recorded = compareMinutes(values, i).complete;
    const masked = compareMinutes(values, i, true).filled;
    if (recorded > 0 && masked < 0) ends.push(i);
  }
  return ends;
}

// Independently omit each minute once. Ties do not count as reversals.
export function sensitivity(values, end) {
  const base = compareMinutes(values, end).complete;
  if (base === null) return null;
  const changes = Array.from(
    { length: 10 },
    (_, k) => compareMinutes(values, end, true, k).filled,
  );
  return {
    low: Math.min(...changes),
    high: Math.max(...changes),
    flips: changes.filter((d) => base * d < 0).length,
  };
}

// Pair minute k in the first window with minute k in the second.
// The five signed differences must add up to the change between totals.
export function explainChange(values, end, hidden = null) {
  const source = compareMinutes(values, end);
  if (
    hidden !== null &&
    (!Number.isInteger(hidden) || hidden < 0 || hidden > 9)
  )
    throw new RangeError("Invalid minute");
  if (source.complete === null) return null;
  const start = end - 9;
  const pairs = Array.from({ length: 5 }, (_, k) => {
    const before = values[start + k],
      after = values[start + k + 5];
    const recorded = after - before;
    const effect = hidden === k ? before : hidden === k + 5 ? -after : 0;
    return {
      before,
      after,
      recorded,
      filled: recorded + effect,
      affected: hidden !== null && hidden % 5 === k,
    };
  });
  const largest = Math.max(...pairs.map((pair) => Math.abs(pair.recorded)));
  return {
    pairs,
    largest,
    effect: pairs.reduce(
      (total, pair) => total + pair.filled - pair.recorded,
      0,
    ),
  };
}

// Solve recent - prior = 0 using only nine observed counts. The unknown
// count is a nonnegative integer and may belong to either five-minute half.
export function recoveryRanges(sample) {
  if (!Array.isArray(sample) || sample.length !== 10)
    throw new RangeError("Expected a ten-minute window");
  const { valid, prior, recent } = compareMinutes(sample, 9);
  if (valid !== 9) return null;
  const inPrior = sample.indexOf(null) < 5;
  const tie = inPrior ? recent - prior : prior - recent;
  if (
    !Number.isSafeInteger(prior) ||
    !Number.isSafeInteger(recent) ||
    !Number.isSafeInteger(tie + 1)
  )
    throw new RangeError("Count outside safe range");
  const below = tie > 0 ? [0, tie - 1] : null;
  const above = [Math.max(0, tie + 1), null];
  return {
    decrease: inPrior ? above : below,
    equal: tie >= 0 ? [tie, tie] : null,
    increase: inPrior ? below : above,
  };
}

// A conditional range, never an imputation. Only the missing minute varies.
export function boundedChange(sample, low, high) {
  // null means no additional evidence on that side. Counts are nonnegative.
  if (low === null && high === null) return null;
  if (low === null) low = 0;
  if (
    !Number.isSafeInteger(low) ||
    (high !== null && !Number.isSafeInteger(high)) ||
    low < 0 ||
    (high !== null && high < low)
  )
    throw new RangeError("Invalid bounds");
  if (!recoveryRanges(sample)) return null;
  const { prior, recent } = compareMinutes(sample, 9);
  const earlier = sample.indexOf(null) < 5;
  if (!Number.isSafeInteger((earlier ? prior : recent) + (high ?? low)))
    throw new RangeError("Unsafe count");
  const min =
    earlier && high === null ? null : recent - prior + (earlier ? -high : low);
  const max =
    !earlier && high === null ? null : recent - prior + (earlier ? -low : high);
  const direction =
    min !== null && min > 0
      ? "increase"
      : max !== null && max < 0
        ? "decrease"
        : min === 0 && max === 0
          ? "equal"
          : "hold";
  return { min, max, direction };
}

// Inclusive review cutoff on the magnitude of the five-minute change.
// Null endpoints represent an open-ended scenario, not a zero.
export function reviewMagnitude(change, cutoff) {
  if (!Number.isSafeInteger(cutoff) || cutoff < 1)
    throw new RangeError("Use a positive crossing count");
  if (!change) return null;
  const lo = change.min ?? -Infinity,
    hi = change.max ?? Infinity;
  if (lo >= cutoff || hi <= -cutoff) return "all";
  if (lo > -cutoff && hi < cutoff) return "none";
  return "some";
}

// Compare review decisions, not counts of people or independent incidents.
// One trial is a (window end, omitted position) pair.
export function reviewDifferences(values, cutoff, duration = 1) {
  if (!Number.isInteger(duration) || duration < 1 || duration > 5)
    throw new RangeError("Select a gap of one to five minutes");
  if (!Number.isSafeInteger(cutoff) || cutoff < 1)
    throw new RangeError("Use a positive crossing count");
  const result = { missed: [], extra: [], unchanged: 0, trials: 0 };
  for (let end = 9; end < values.length; end++) {
    const original = compareMinutes(values, end).complete;
    if (original === null) continue;
    const review = Math.abs(original) >= cutoff;
    for (let offset = 0; offset + duration <= 10; offset++) {
      // Removing a count from the earlier half increases the measured
      // difference. Removing it from the later half decreases it.
      let filled = original;
      for (let k = offset; k < offset + duration; k++) {
        filled += (k < 5 ? 1 : -1) * values[end - 9 + k];
      }
      result.trials++;
      if (Math.abs(filled) >= cutoff === review) result.unchanged++;
      else
        result[review ? "missed" : "extra"].push({
          end,
          offset,
          original,
          filled,
        });
    }
  }
  return result;
}

// Subsets partition the same trials. No padding at either end of the window.
export function durationStudy(values, cutoff) {
  return Array.from({ length: 5 }, (_, i) => {
    const duration = i + 1;
    const { trials, missed, extra } = reviewDifferences(
      values,
      cutoff,
      duration,
    );
    const crossing = ({ offset }) => offset < 5 && offset + duration > 5;
    const counts = (n, m, a) => ({ trials: n, missed: m, extra: a });
    const across = counts(
      (trials / (11 - duration)) * (duration - 1),
      missed.filter(crossing).length,
      extra.filter(crossing).length,
    );
    return {
      duration,
      all: counts(trials, missed.length, extra.length),
      across,
      within: counts(
        trials - across.trials,
        missed.length - across.missed,
        extra.length - across.extra,
      ),
    };
  });
}

// Keep one missing timestamp fixed as the two five-minute periods slide.
// Include the first window after it leaves, if recorded. Never pad the hour.
export function gapTimeline(values, minute, cutoff) {
  if (!Number.isInteger(minute) || minute < 0 || minute >= values.length)
    throw new RangeError("Invalid minute");
  if (!Number.isSafeInteger(cutoff) || cutoff < 1)
    throw new RangeError("Invalid cutoff");
  const rows = [];
  for (
    let end = Math.max(9, minute);
    end <= Math.min(values.length - 1, minute + 10);
    end++
  ) {
    const offset = minute + 9 - end;
    const original = compareMinutes(values, end).complete;
    const filled =
      original === null
        ? null
        : offset < 0
          ? original
          : compareMinutes(values, end, true, offset).filled;
    const state =
      original === null
        ? "unknown"
        : offset < 0
          ? "outside"
          : Math.abs(original) >= cutoff === Math.abs(filled) >= cutoff
            ? "same"
            : Math.abs(original) >= cutoff
              ? "missed"
              : "extra";
    rows.push({ end, offset, original, filled, state });
  }
  return rows;
}

// Prefer missed reviews, then extra reviews. Rank by the magnitude that
// triggered review on the relevant side, with the earliest end as tie-break.
function rankedChanges(rows) {
  return ["missed", "extra"].flatMap((state) => {
    const key = state === "missed" ? "original" : "filled";
    return rows
      .filter((r) => r.state === state)
      .sort((a, b) => Math.abs(b[key]) - Math.abs(a[key]) || a.end - b.end);
  });
}
export function priorityWindow(rows) {
  return rankedChanges(rows)[0] ?? null;
}

// The restored count arrives before the window ending at minute + delay.
function beforeRecovery(rows, delay) {
  if (!Number.isInteger(delay) || delay < 1 || delay > 10)
    throw new RangeError("Expected a delay from one to ten minutes");
  return rows.filter((row) => row.offset >= 0 && 9 - row.offset < delay);
}

// Only decisions issued with zero filling that change after backfill.
export function correctionQueue(rows, delay) {
  return rankedChanges(beforeRecovery(rows, delay)).map((row) => ({
    ...row,
    ageMinutes: delay - (9 - row.offset),
  }));
}

export function recoveryPlan(rows, delay) {
  const result = {
    windows: 0,
    unknown: 0,
    missed: 0,
    extra: 0,
    waitMinutes: 0,
  };
  for (const row of beforeRecovery(rows, delay)) {
    const age = 9 - row.offset;
    if (row.state === "unknown") {
      result.unknown++;
      continue;
    }
    result.windows++;
    result.waitMinutes += delay - age;
    if (row.state === "missed" || row.state === "extra") result[row.state]++;
  }
  return result;
}

// Each scenario delays exactly one count. Compare equal exposure only.
export function rankGapStarts(values, cutoff, delay, target = null) {
  if (target !== null) checkTarget(delay, target);
  recoveryPlan([], delay);
  reviewMagnitude(null, cutoff);
  const ranked = [];
  for (let minute = 9; minute + delay <= values.length; minute++) {
    const rows = gapTimeline(values, minute, cutoff);
    const plan = recoveryPlan(rows, delay);
    if (plan.windows !== delay) continue;
    const { missed, extra } = plan;
    if (target === null) ranked.push({ minute, missed, extra });
    else {
      // Replay exactly the same start. The saved decisions lie in [target, delay).
      const after = recoveryPlan(rows, target);
      ranked.push({
        minute,
        missed: missed - after.missed,
        extra: extra - after.extra,
        before: { missed, extra },
        after: { missed: after.missed, extra: after.extra },
      });
    }
  }
  return ranked.sort(
    (a, b) => b.missed - a.missed || b.extra - a.extra || a.minute - b.minute,
  );
}

function checkTarget(delay, target) {
  if (!Number.isInteger(target) || target < 1 || target >= delay)
    throw new RangeError("Expected a shorter recovery delay");
}

// Assess each decision at issue time, before any retrospective correction.
export function compareRecoveryWindows(rows, delay, target) {
  checkTarget(delay, target);
  const original = beforeRecovery(rows, delay);
  if (original.length !== delay || original.some((r) => r.state === "unknown"))
    return null;
  return original.map(({ end, offset, state, filled, original }) => {
    const restored = 9 - offset >= target;
    const after = restored ? "same" : state;
    return {
      end,
      before: state,
      after,
      from: filled,
      to: restored ? original : filled,
    };
  });
}
