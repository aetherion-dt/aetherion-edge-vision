// Independent, local check of the recording-day protocol. No photos or network.
const requireValue = (test) => {
  if (!test) throw new Error("Inconsistent recording-day inputs");
};
const seq = (n) => Array.from({ length: n }, (_, i) => i);
const mean = (xs) => xs.reduce((a, b) => a + b, 0) / xs.length;
const sum = (xs, f) => xs.reduce((a, v, i) => a + f(v, i), 0);
const nearest = (xs, percent) => {
  requireValue(xs.length && percent > 0 && percent <= 100);
  const index = Math.ceil((percent * xs.length) / 100) - 1;
  return [...xs].sort((a, b) => a - b)[index];
};
const ppm = (score) => {
  requireValue(Number.isFinite(score));
  const x = score * 1e6,
    n = Math.floor(x);
  return x - n === 0.5 ? n + Math.abs(n % 2) : Math.round(x);
};

export function features(video, sensors, columns) {
  requireValue(video.length === sensors.length);
  const slots = seq(video.length).filter((i) => video[i] && sensors[i]);
  if (slots.length < 12 || slots.length * 10 < video.length * 7) return null;
  const visual = columns.map((k) =>
    nearest(
      slots.map((i) => video[i][k]),
      95,
    ),
  );
  const spans = seq(6).map((k) => {
    const values = slots.map((i) => sensors[i][k]);
    return nearest(values, 95) - nearest(values, 5);
  });
  return [...visual, ...spans];
}

export function recordings(rows, traces) {
  const keys = ["viewer.flame", "viewer.smoke"].map((k) =>
    traces.fields.indexOf(k),
  );
  requireValue(
    keys.every((k) => k >= 0) && rows.length === traces.records.length,
  );
  return rows.map((row, index) => {
    const t = traces.records[index];
    requireValue(
      row.id === t.id &&
        t.camera.length === row.scheduled &&
        t.camera.filter((v) => v).length === row.camera &&
        t.sensor.filter((v, i) => v && t.camera[i]).length === row.paired,
    );
    const vector = features(t.camera, t.sensor, keys);
    requireValue(Boolean(vector) === Boolean(row.scores));
    return {
      id: row.id,
      day: row.day,
      material: row.material,
      condition: row.condition,
      vector,
      n: row.scheduled,
    };
  });
}

// Partial pivoting on a tiny, regularized normal equation, at most 9 x 9.
function solve(matrix) {
  const n = matrix.length;
  for (let k = 0; k < n; ++k) {
    let r = k;
    for (let i = k + 1; i < n; i++)
      if (Math.abs(matrix[i][k]) > Math.abs(matrix[r][k])) r = i;
    [matrix[k], matrix[r]] = [matrix[r], matrix[k]];
    const div = matrix[k][k];
    requireValue(Math.abs(div) > 1e-14);
    for (let i = k + 1; i < n; i++) {
      const scale = matrix[i][k] / div;
      for (let j = k; j <= n; j++) matrix[i][j] -= scale * matrix[k][j];
    }
  }
  const result = Array(n).fill(0);
  for (let k = n - 1; k >= 0; k--) {
    let rhs = matrix[k][n];
    for (let j = k + 1; j < n; j++) rhs -= matrix[k][j] * result[j];
    result[k] = rhs / matrix[k][k];
  }
  return result;
}

function fold(training, test, pick) {
  const pos = training.filter((r) => r.material).length,
    neg = training.length - pos;
  requireValue(pos && neg);
  const y = training.map((r) => (r.material ? 1 : -1));
  const w = y.map((sign) => 0.5 / (sign > 0 ? pos : neg));
  const x = training.map(pick);
  const stats = [];
  for (const j of seq(x[0].length)) {
    const col = x.map((v) => v[j]);
    if (col.every((v) => v === col[0])) continue;
    const m = sum(col, (v, k) => v * w[k]);
    const sd = Math.sqrt(sum(col, (v, k) => w[k] * (v - m) ** 2));
    requireValue(sd > 0);
    stats.push([j, m, sd]);
  }
  const normalized = (v) => [
    1,
    ...stats.map(([j, m, sd]) => Math.min(5, Math.max(-5, (v[j] - m) / sd))),
  ];
  const input = x.map(normalized),
    n = stats.length + 1;
  const mat = seq(n).map((i) =>
    seq(n + 1).map((j) => {
      const v = sum(input, (z, k) => w[k] * z[i] * (j === n ? y[k] : z[j]));
      return v + (i !== 0 && i === j ? 0.25 : 0);
    }),
  );
  const beta = solve(mat);
  return test.map((r) => ppm(sum(normalized(pick(r)), (v, j) => v * beta[j])));
}

export function train(rows, options = {}) {
  const { camera = true, sensors = 63, duration = false } = options;
  requireValue(Number.isInteger(sensors) && sensors >= 0 && sensors <= 63);
  requireValue(duration || camera || sensors);
  const pick = (r) =>
    duration
      ? [r.n]
      : r.vector.filter((_, j) => (j < 2 ? camera : sensors & (1 << (j - 2))));
  const eligible = rows.filter((r) => r.vector);
  const scores = new Map();
  for (const day of new Set(eligible.map((r) => r.day))) {
    const test = eligible.filter((r) => r.day === day);
    const fitted = fold(
      eligible.filter((r) => r.day !== day),
      test,
      pick,
    );
    test.forEach((r, i) => scores.set(r.id, fitted[i]));
  }
  return rows.map((r) => scores.get(r.id) ?? null);
}

export function byDate(rows, scores, omitBlank = false) {
  requireValue(scores.length === rows.length);
  const days = [4, 10].map((day) => {
    const ids = seq(rows.length).filter(
      (i) =>
        rows[i].day === day &&
        scores[i] !== null &&
        (!omitBlank || rows[i].condition !== "blank"),
    );
    const positive = ids.filter((i) => rows[i].material);
    const control = ids.filter((i) => !rows[i].material);
    const matrix = positive.map((i) =>
      control.map((j) => Math.sign(scores[i] - scores[j])),
    );
    const cells = matrix.flat(),
      n = cells.length;
    const wins = cells.filter((x) => x > 0).length,
      ties = cells.filter((x) => x === 0).length;
    return {
      day,
      positive,
      control,
      matrix,
      n,
      wins,
      ties,
      losses: n - wins - ties,
      auc: n ? (wins + ties / 2) / n : null,
    };
  });
  return {
    days,
    mean: days.every((d) => d.n) ? mean(days.map((d) => d.auc)) : null,
  };
}

export function reproduce(report, traces) {
  const rows = recordings(report.sessions, traces);
  const modes = {
    C: { sensors: 0 },
    S: { camera: false },
    "C+S": {},
    duration: { duration: true },
  };
  const scaled = {};
  for (const [mode, opts] of Object.entries(modes)) {
    const scores = train(rows, opts);
    rows.forEach((row, k) => {
      const target = report.sessions[k].scores?.[mode] ?? null;
      requireValue(scores[k] === target);
    });
    for (const omit of [false, true]) {
      const raw = byDate(rows, scores, omit);
      const ref = omit ? report.noBlank : report.sameDay;
      raw.days.forEach((g, i) => {
        const row = ref.dates[i].rows[mode];
        requireValue(
          row.pairs === g.n &&
            row.ties === g.ties &&
            row.wins === g.wins &&
            row.losses === g.losses,
        );
      });
    }
    scaled[mode] = scores;
  }
  return { rows, scaled };
}

export function presence(sequence, cutoff) {
  let supported = 0,
    matches = 0,
    adjacent = 0,
    confirmed = 0;
  for (let i = 0; i < sequence.length; i++) {
    const here = sequence[i];
    if (!here) continue;
    supported++;
    const marked = here.some((x) => x >= cutoff);
    if (marked) matches++;
    const prev = sequence[i - 1];
    if (!prev) continue;
    adjacent++;
    if (marked && prev.some((x) => x >= cutoff)) confirmed++;
  }
  return [
    supported ? Number(matches > 0) : null,
    adjacent ? Number(confirmed > 0) : null,
  ];
}
