((root) => {
  "use strict";
  const center = (b) => [(b[0] + b[2]) / 2, (b[1] + b[3]) / 2];
  function series(frames, bridge = true, skip = false) {
    let pool = [],
      serial = 0;
    return frames.map((boxes, i) => {
      pool = pool.filter((p) => i - p.f <= (bridge ? 3 : 1));
      if (skip && i % 5 === 2) return [];
      let edges = [];
      boxes.forEach((b, j) => {
        const [x, y] = center(b),
          h = b[3] - b[1];
        for (const p of pool) {
          const dt = i - p.f;
          if (Math.min(h, p.h) < 0.55 * Math.max(h, p.h) || h <= 0) continue;
          const dist =
            Math.hypot(
              ((x - p.x - (bridge ? p.dx * dt : 0)) * 16) / 9,
              y - p.y - (bridge ? p.dy * dt : 0),
            ) / Math.max(h, p.h);
          if (dist < 0.65) edges.push({ p, j, cost: dist + 0.07 * (dt - 1) });
        }
      });
      const picked = new Map(),
        used = new Set();
      for (const { p, j } of edges.sort((a, b) => a.cost - b.cost)) {
        if (!used.has(p) && !picked.has(j)) {
          picked.set(j, p);
          used.add(p);
        }
      }
      return boxes.map((b, j) => {
        const [x, y] = center(b),
          old = picked.get(j),
          p = old || { id: ++serial, path: [] };
        if (!old) pool.push(p);
        const dt = old ? i - p.f : 1;
        const dx = old ? (x - p.x) / dt : 0,
          dy = old ? (y - p.y) / dt : 0;
        const path = p.path.concat([[x, b[3]]]).slice(-12);
        Object.assign(p, { x, y, dx, dy, f: i, path, h: b[3] - b[1] });
        return { id: p.id, b, path, gap: dt - 1 };
      });
    });
  }
  function zone(frames, x, width = 0.24) {
    const run = new Map(),
      events = [];
    return frames.map((frame, i) => {
      let count = 0,
        max = 0;
      for (const { id, b } of frame) {
        const foot = center(b)[0];
        if (foot < x || foot > x + width) continue;
        const last = run.get(id),
          n = last?.i === i - 1 ? last.n + 1 : 1;
        if (n === 6) events.push({ id, i });
        count++;
        max = Math.max(max, n);
        run.set(id, { i, n });
      }
      return {
        count,
        seconds: Math.max(0, max - 1) / 5,
        events: events.slice(),
      };
    });
  }
  function pose(frames, hz = 20, mask = false) {
    const result = [];
    let consecutive = 0;
    for (let i = 0; i < frames.length; i += 20 / hz) {
      const [time, k] = frames[i],
        valid =
          k &&
          [0, 1, 6, 7].every((j) => k[j]?.[2] >= 0.4) &&
          !(mask && time >= 1.8 && time < 2.8);
      if (!valid) {
        consecutive = 0;
        result.push({ time, hold: true });
        continue;
      }
      const mean = (j, d) => (k[j][d] + k[j + 1][d]) / 2;
      const hip = mean(6, 1),
        angle =
          (Math.atan2(
            (Math.abs(mean(0, 0) - mean(6, 0)) * 16) / 9,
            hip - mean(0, 1),
          ) *
            180) /
          Math.PI;
      const instant = angle >= 60;
      consecutive = instant ? consecutive + 1 : 0;
      const past = result.filter((r) => !r.hold && time - r.time <= 1.5);
      const enough =
        past.length >= Math.ceil(0.4 * hz) &&
        !result.slice(-Math.ceil(0.4 * hz)).some((r) => r.hold);
      const temporal =
        enough &&
        consecutive >= Math.ceil(0.35 * hz) + 1 &&
        hip - Math.min(...past.map((r) => r.hip)) >= 0.1;
      result.push({ time, k, angle, hip, instant, temporal, enough });
    }
    return result;
  }
  function overlap(a, b) {
    const w = Math.min(a[2], b[2]) - Math.max(a[0], b[0]),
      h = Math.min(a[3], b[3]) - Math.max(a[1], b[1]);
    if (w <= 0 || h <= 0) return 0;
    const area = (r) => (r[2] - r[0]) * (r[3] - r[1]);
    return (w * h) / (area(a) + area(b) - w * h);
  }
  // Boxes from two models that mark the same person, one to one and closest
  // first. The rest were marked by one model only. Neither side is the truth.
  function compare(a, b, least = 0.5) {
    const pairs = a
      .flatMap((x, i) => b.map((y, j) => [overlap(x, y), i, j]))
      .filter(([v]) => v >= least)
      .sort((x, y) => y[0] - x[0]);
    const usedA = new Set(),
      usedB = new Set();
    for (const [, i, j] of pairs) {
      if (usedA.has(i) || usedB.has(j)) continue;
      usedA.add(i);
      usedB.add(j);
    }
    const rest = (all, used) => all.map((_, i) => i).filter((i) => !used.has(i));
    return { both: usedA.size, only: [rest(a, usedA), rest(b, usedB)] };
  }
  const apart = ({ only }) => only[0].length + only[1].length;
  // Moments to stop at: more people differ than in the 0.4 s before, and no
  // fewer than in the 0.4 s after.
  function stops(frames) {
    const n = frames.map(apart);
    return n.flatMap((v, i) =>
      v &&
      n.slice(Math.max(0, i - 2), i).every((x) => x < v) &&
      n.slice(i + 1, i + 3).every((x) => x <= v)
        ? [i]
        : [],
    );
  }
  // Tied maxima are visited in time order, just like the smaller peaks.
  function peakTargets(frames, index) {
    const peaks = stops(frames);
    const max = peaks.reduce((n, i) => Math.max(n, apart(frames[i])), 0);
    const highest = peaks.filter((i) => apart(frames[i]) === max);
    const next = (list) => list.find((i) => i > index) ?? list[0] ?? null;
    return {
      prevPeak: peaks.filter((i) => i < index).pop() ?? peaks[peaks.length - 1] ?? null,
      jump: next(peaks),
      maxPeak: next(highest),
      max,
    };
  }
  // How often the two models marked different people, and how often that was
  // hidden by equal counts.
  function disagreement(frames) {
    const differ = frames.filter(apart);
    return {
      frames: differ.length,
      equalCounts: differ.filter(({ only }) => only[0].length === only[1].length)
        .length,
      both: frames.reduce((n, f) => n + f.both, 0),
      only: [0, 1].map((m) => frames.reduce((n, f) => n + f.only[m].length, 0)),
    };
  }
  // Fixed square in source pixels. Count boxes by center, without linking identities.
  function regionFrames(boxes, anchor, [x, y, r, b]) {
    const size = Math.min(720, Math.max(72, (r - x) * 2304, (b - y) * 1296));
    const left = Math.max(0, Math.min(1280 - size, (x + r) * 640 - size / 2));
    const top = Math.max(0, Math.min(720 - size, (y + b) * 360 - size / 2));
    const frames = [anchor - 1, anchor, anchor + 1]
      .filter((i) => i >= 0 && i < boxes[0].length)
      .map((i) => ({
        i,
        marks: boxes.map((model) => model[i].filter(([a, c, d, e]) => {
          const u = (a + d) * 640 - left, v = (c + e) * 360 - top;
          return u >= 0 && u < size && v >= 0 && v < size;
        })),
      }));
    return { left, top, size, frames };
  }
  const api = { regionFrames, series, zone, pose, compare, apart, stops, peakTargets, disagreement };
  if (typeof module !== "undefined") module.exports = api;
  else root.WatchCore = api;
})(globalThis);
