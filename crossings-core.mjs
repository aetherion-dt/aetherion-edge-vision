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
