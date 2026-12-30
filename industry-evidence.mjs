// The two fitted models consume different signals. Outcome/phase annotations,
// episode numbers, timestamps and future observations stay out of the decision.
export function stageModel(forest, input) {
  const scores = [0, 0, 0];
  for (const tree of forest) {
    let node = tree[0];
    while (node.length === 4) {
      const [i, split, a, b] = node;
      node = tree[input[i] <= split ? a : b];
    }
    node.forEach((x, i) => {
      scores[i] += x;
    });
  }
  const top = Math.max(...scores);
  return { phase: scores.indexOf(top), score: top / forest.length };
}

export function cableScore(model, vector) {
  let z = model.offset;
  for (let i = 0; i < model.weights.length; i++)
    z += (model.weights[i] * vector[i]) / 10000;
  return 1 / (1 + Math.exp(-z));
}

const distance = (a, b) => Math.hypot(...a.map((v, i) => v - b[i]));
const norm = (x) => Math.round(x * 100);
const onTime = (row, ...views) =>
  views.every((i) => Math.abs(row.age[i]) <= 25);

export function signals(record, phase, wrist) {
  const input = phase.episodes[record.episode].inputs;
  return record.frames.map((r) => ({
    ...r,
    ...stageModel(phase.model.trees, input[r.row]),
    left: cableScore(wrist, r.leftRGB),
    right: cableScore(wrist, r.rightRGB),
    distance: distance(r.xyz[0], r.xyz[1]),
  }));
}

// Replay a policy on a prefix. These are inspectable example gates for this
// fixture and camera mounting, not learned fault probabilities.
export function assess(rows, pick, { sensor = "both", lift = 90 } = {}) {
  let attempt = 0,
    start = null,
    peak = 0,
    min = 84,
    n = 0,
    consecutive = 0;
  let carried = false,
    loss = null,
    uncertain = false,
    released = false,
    moved = false;
  let releasePoint = null,
    touch = null,
    bin = 0,
    base = rows[0]?.binDark ?? 0;
  const front = sensor !== "wrist",
    wrist = sensor !== "front";
  return rows.map((r, i) => {
    const [l, g] = r.gap;
    if (pick) {
      if (!start && l <= 42) {
        start = r;
        attempt++;
        peak = 0;
        min = 84;
        consecutive = 0;
        released = false;
        releasePoint = null;
      }
      let rise = 0;
      if (start) {
        rise = start.xyz[0][1] - r.xyz[0][1];
        peak = Math.max(peak, rise);
        min = Math.min(min, l);
        if (l > 42) {
          released = true;
          releasePoint = r.xyz[0];
          start = null;
        }
      }
      const shape = front && onTime(r, 0) && r.patch?.[4] >= 0.2;
      const material =
        wrist && onTime(r, 2) && r.left >= 0.7 && r.leftRange[0] >= 0.22;
      consecutive =
        start && rise >= lift && shape && material ? consecutive + 1 : 0;
      const state = released
        ? peak < lift
          ? "retry"
          : "open"
        : !start
          ? "aim"
          : consecutive >= 3
            ? "lift"
            : rise >= lift
              ? shape || material
                ? "check"
                : "hidden"
              : "closed";
      return {
        state,
        releasePoint,
        attempt,
        rise,
        min,
        peak,
        shape: !!shape,
        material,
        consecutive,
      };
    }
    const prev = rows[i - 1];
    const recent = rows.slice(Math.max(0, i - 5), i);
    const baseline = recent
      .filter(
        (p) => p.gap[1] < 60 && Math.abs(p.gap[1] - g) < 5 && onTime(p, 3),
      )
      .reduce(
        (a, p) => (!a || a.rightRange[0] <= p.rightRange[0] ? p : a),
        null,
      );
    const locked = g < 60 && r.distance < 185;
    const held =
      wrist && onTime(r, 3) && r.right >= 0.7 && r.rightRange[0] >= 0.35;
    if (locked && !touch) touch = r;
    const nearDrop = !!(
      locked &&
      wrist &&
      onTime(r, 3) &&
      baseline &&
      baseline.rightRange[0] - r.rightRange[0] > 0.32 &&
      baseline.right >= 0.7
    );
    const down = !!(
      locked &&
      front &&
      prev?.motion &&
      r.motion &&
      onTime(prev, 0) &&
      onTime(r, 0) &&
      r.motion[4] > 2000 &&
      prev.motion[4] > 2000 &&
      r.motion[5] - prev.motion[5] > 55 &&
      distance(r.xyz[1], prev.xyz[1]) < 10
    );
    if (nearDrop || down) uncertain = true;
    if (nearDrop && down && !loss) {
      loss = {
        row: r.row,
        from: baseline.row,
        before: norm(baseline.rightRange[0]),
        after: norm(r.rightRange[0]),
        noReturn: norm(r.rightRange[1]),
        gap: g,
        shift: Math.round(r.motion[5] - prev.motion[5]),
      };
    }
    n = !uncertain && held && l >= 65 && g < 60 ? n + 1 : 0;
    if (n >= 3) carried = true;
    if (carried && r.uv[0][1][0] > 1000 && front && onTime(r, 0)) moved = true;
    if (moved && !released && g > 60) {
      released = true;
      releasePoint = r.xyz[1];
    }
    bin =
      released && front && onTime(r, 0) && r.binDark - base > 0.08
        ? bin + 1
        : 0;
    const state = loss
      ? "loss"
      : uncertain
        ? "uncertain"
        : bin >= 4
          ? "land"
          : released
            ? "verify"
            : moved
              ? "above"
              : carried && held
                ? "carry"
                : !touch
                  ? "approach"
                  : !held
                    ? "inspect"
                    : "contact";
    return {
      state,
      loss,
      releasePoint,
      touch: touch?.row,
      held,
      nearDrop,
      down,
      carried,
      bin,
      base,
    };
  });
}

// Measure simple, deliberately incomplete acceptance rules against the annotated
// trials. A successful trial yields one object, even if the jaws closed twice.
// The durations below come from state samples, not from force measurements.
export function replayThreshold(records, pick, threshold) {
  const trials = records
    .filter((x) => pick || x.passed != null)
    .map((x) => {
      const count = pick
        ? x.closes.filter((x) => x <= threshold).length
        : Number(x.overlap >= Math.round(30 * threshold));
      const expected = Number(pick ? x.picked : x.passed);
      return {
        id: x.id,
        count,
        expected,
        extra: Math.max(0, count - expected),
        missed: Math.max(0, expected - count),
      };
    });
  const total = (name) => trials.reduce((sum, r) => sum + r[name], 0);
  return {
    trials,
    counted: total("count"),
    expected: total("expected"),
    extra: total("extra"),
    missed: total("missed"),
  };
}

// Convert a click on a contain-fit frame into sensor coordinates. Exclude the
// bars so the depth readout cannot silently refer to a different surface.
export function containedPixel(width, height, x, y) {
  const scale = Math.min(width / 16, height / 9);
  if (!(scale > 0)) return null;
  const u = (x - width / 2) / (scale * 16) + 0.5,
    v = (y - height / 2) / (scale * 9) + 0.5;
  return u >= 0 && u < 1 && v >= 0 && v < 1 ? [u, v] : null;
}

// Right flange torque is a separate diagnostic. It is not jaw pressure.
// The reference uses only successful transfers in the development partition.
// Do not expose a comparison until all 15 original 30 Hz rows have arrived.
const torqueNorm = (sample) => Math.hypot(...sample.slice(3));
const validWrench = (row) => row?.length === 6 && row.every(Number.isFinite);
function loadMedian(span) {
  if (
    !span ||
    span.readings?.length !== 15 ||
    !span.readings.every(validWrench)
  )
    return null;
  return span.readings.map(torqueNorm).sort((a, b) => a - b)[7];
}
export function compareLoad(record, archive) {
  const baseline = (archive?.success || [])
    .map(loadMedian)
    .filter((x) => x != null)
    .sort((a, b) => a - b);
  const span = archive?.held?.[record.episode];
  const median = loadMedian(span);
  if (!baseline.length || !span || median == null) return () => null;
  const anchor = span.start;
  const idx = record.frames.findIndex((r) => r.row >= anchor);
  if (idx < 1) return () => null;
  // A full recording can have a different start row from its RGB-only copy.
  // Cross-check the displayed samples against the original 30 Hz segment.
  const matching = record.frames.filter(
    (r) => r.row >= anchor && r.row < anchor + 15,
  );
  if (
    matching.length < 7 ||
    !matching.every(
      (r) =>
        validWrench(r.wrench) &&
        r.wrench.every(
          (v, i) => Math.abs(v - span.readings[r.row - anchor][i]) < 1e-5,
        ),
    )
  )
    return () => null;
  const range = {
    low: baseline[0],
    high: baseline.at(-1),
    population: baseline.length,
    baseline,
  };
  return (row) => {
    const active = row >= anchor;
    const count = active ? Math.min(15, 1 + row - anchor) : 0;
    return {
      ...range,
      anchor: active ? anchor : null,
      count,
      median: count === 15 ? median : null,
      outside:
        count === 15
          ? median < range.low
            ? "low"
            : median > range.high
              ? "high"
              : "within"
          : null,
    };
  };
}

// Independent record-level check on the 25-trial release. No reference
// outcome is passed to the decision. Missing observations abstain.
export function reviewSignals(candidate, minimum = 3) {
  if (!Number.isInteger(minimum) || minimum < 1 || minimum > 5)
    throw RangeError("Invalid support");
  if (
    !candidate ||
    !Array.isArray(candidate.scores) ||
    candidate.scores.length > 5 ||
    !Array.isArray(candidate.frames) ||
    candidate.frames.length !== candidate.scores.length ||
    !candidate.frames.every(
      (k, i, rows) =>
        Number.isInteger(k) && k >= 0 && (i === 0 || k > rows[i - 1]),
    ) ||
    !candidate.scores.every((v) => Number.isFinite(v) && v >= 0 && v <= 1)
  )
    return { matches: 0, pass: false };
  const matches = candidate.scores.filter((v) => v >= 0.7).length;
  return { matches, pass: matches >= minimum };
}

export function replayReview(records, pick, minimum = 3) {
  const trials = records
    .filter((d) => pick || d.passed != null)
    .map((d) => {
      const signals = pick ? d.review.pick : [d.review.handoff];
      const decisions = signals.map((s) => reviewSignals(s, minimum));
      const count = decisions.filter((x) => x.pass).length;
      const expected = Number(pick ? d.picked : d.passed);
      return {
        id: d.id,
        count,
        expected,
        extra: Math.max(0, count - expected),
        missed: Math.max(0, expected - count),
        support: decisions.map((x) => x.matches),
        peak: pick ? signals.map((x) => x.rise) : null,
        load: !pick ? signals[0]?.torque : null,
      };
    });
  const sum = (key) => trials.reduce((s, r) => s + r[key], 0);
  const check = trials.filter((r) =>
    pick ? r.missed || r.extra : !r.count || r.extra,
  );
  return {
    trials,
    check,
    counted: sum("count"),
    expected: sum("expected"),
    extra: sum("extra"),
    missed: sum("missed"),
  };
}

// This check is retrospective. It must never feed the per-frame replay.
// The arm can reach the bin after losing the object. Conversely, the dark
// area can shrink when a new cable settles on top of another cable.
export function receiverTrace(frames, wrist) {
  if (!Array.isArray(frames) || !frames.length) throw Error("Missing trace");
  const rows = frames.map((r) => ({
    ...r,
    right: cableScore(wrist, r.rightRGB),
    distance: distance(r.xyz[0], r.xyz[1]),
  }));
  const states = assess(rows, false);
  const loss = states.find((d) => d.loss)?.loss;
  const carried = states.findIndex((d) => d.carried);
  const release = states.findIndex(
    (d, i) => i > carried && carried >= 0 && rows[i].gap[1] > 60,
  );
  const last = rows.at(-1);
  return {
    loss: loss?.row ?? null,
    carry: carried >= 0 ? rows[carried].row : null,
    open: release >= 0 ? rows[release].row : null,
    last: last.row,
  };
}

export function receiverCheck(measures, trace, mm = 15) {
  const level = measures.levels.find((d) => d.mm === mm);
  const total = measures.area;
  const { dark, paired, newDark, obstruction } = measures;
  if (
    !level ||
    !Number.isSafeInteger(total) ||
    total <= 0 ||
    !Array.isArray(dark) ||
    dark.length !== 3 ||
    ![
      ...dark,
      paired,
      newDark,
      obstruction,
      level.near,
      level.both,
      level.control,
    ].every((n) => Number.isSafeInteger(n) && n >= 0 && n <= total) ||
    level.both > Math.min(newDark, level.near) ||
    level.near > paired ||
    newDark > dark[2] ||
    !Number.isSafeInteger(trace.last) ||
    trace.last < measures.starts[2] + 12
  )
    throw Error("Incomplete bin evidence");
  // A trial-specific illustration: no learned probability of delivery.
  const blocked = obstruction / total > 0.1;
  const enough = paired / total >= 0.5;
  const joint = level.both / total >= 0.02 && level.both > level.control * 3;
  const state =
    trace.loss != null
      ? "lost"
      : blocked
        ? "blocked"
        : !enough
          ? "sparse"
          : trace.carry == null ||
              trace.open == null ||
              trace.open > measures.starts[2]
            ? "unverified"
            : joint
              ? "supported"
              : "ambiguous";
  return {
    state,
    coverage: paired / total,
    areaDelta: (dark[2] - dark[1]) / total,
    joint: level.both / total,
    noise: level.control / total,
    near: level.near / total,
    newDark: newDark / total,
    obstruction: obstruction / total,
  };
}
