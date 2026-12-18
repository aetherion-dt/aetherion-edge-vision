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
  const api = { series, zone, pose };
  if (typeof module !== "undefined") module.exports = api;
  else root.WatchCore = api;
})(globalThis);
