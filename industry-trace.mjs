// Twelve-second conveyor fixture. Coordinates are metres along the belt.
// The review below only receives timestamped tracks and optional event data.
export function position(t, i, jam) {
  const free = -1.65 + t * 0.9 - 1.54 * i;
  return jam ? Math.min(free, 0.6 - i * 0.91) : free;
}

export function recording(mode) {
  const samples = Array.from({ length: 121 }, (_, tick) => {
    const time = tick / 10;
    return {
      time,
      tracks: [0, 1, 2, 3].map((i) => {
        const x = position(time, i, mode !== "clear");
        return x < -4.21 || x > 4.3 ? null : x;
      }),
    };
  });
  const log =
    mode === "offline"
      ? []
      : [
          { time: 1.2, type: "request" },
          mode === "clear"
            ? { time: 1.6, type: "open" }
            : { time: 1.8, type: "timeout" },
        ];
  return { samples, log };
}

// Require 0.5 s within a 1 cm band. Discontinuities reset the dwell window.
// Keep the onset separate from the time the evidence became available.
export function firstStop(samples, index) {
  let start, last, anchor;
  for (const { time, tracks } of samples) {
    const x = tracks?.[index];
    if (!Number.isFinite(x) || !Number.isFinite(time)) {
      start = undefined;
      continue;
    }
    if (
      start === undefined ||
      time <= last ||
      time - last > 0.15 ||
      Math.abs(anchor - x) > 0.01
    ) {
      start = time;
      anchor = x;
    }
    last = time;
    if (time - start >= 0.5 - 1e-8)
      return { time: start, confirmed: time, x: anchor };
  }
  return null;
}

export function review({ samples, log }, until) {
  const visible = samples.filter((s) => s.time <= until);
  const stops = [0, 1, 2, 3].map((i) => firstStop(visible, i));
  const first = stops.filter(Boolean).sort((a, b) => a.time - b.time)[0];
  let request = null,
    timeout = null;
  for (const e of log) {
    if (
      !Number.isFinite(e.time) ||
      e.time > until ||
      (first && e.time > first.time)
    )
      continue;
    if (e.type === "request") {
      request = e.time;
      timeout = null;
    }
    if (e.type === "open") {
      request = timeout = null;
    }
    if (e.type === "timeout" && request !== null && e.time >= request)
      timeout = e.time;
  }
  const candidate = Boolean(
    first &&
      Math.abs(first.x - 0.6) < 0.1 &&
      timeout !== null &&
      first.time - timeout <= 1,
  );
  return { stops, first, timeout, candidate };
}

// Rectified overhead view. The two reference strips run parallel to X.
// Reject fragmented strips, stray matches and missing references.
export function readGap({ width, height, data }) {
  if (width !== 800 || height !== 450 || data?.length !== width * height * 4)
    return null;
  const points = [];
  for (let x = 360; x <= 440; x += 10) {
    const stripes = [];
    let last = -2;
    for (let y = 0; y < height; y++) {
      const i = 4 * (y * width + x);
      if (
        data[i + 3] !== 255 ||
        Math.abs(data[i] - 229) > 10 ||
        Math.abs(data[i + 1] - 27) > 10 ||
        Math.abs(data[i + 2] - 130) > 10
      )
        continue;
      if (y > last + 1) stripes.push({ start: y, end: y });
      else stripes.at(-1).end = y;
      last = y;
    }
    if (stripes.length !== 2 || stripes.some((s) => s.end - s.start !== 3))
      return null;
    points.push(stripes.map((s) => (s.start + s.end + 1) / 2));
  }
  const [a, b] = points[4];
  if (points.some(([y, z]) => Math.abs(a - y) > 1 || Math.abs(b - z) > 1))
    return null;
  return { a, b, cm: b - a };
}
