// A single 5 Hz clip per call. No lookahead, appearance features or camera joins.
// [confidence, left, top, right, bottom] -> [local number, ...detection].
module.exports = function motionLink(frames) {
  const blend = 0.8,
    gate = 0.16,
    alpha = 0.35;
  let tracks = [],
    next = 1;
  return frames.map((frame, i) => {
    tracks = tracks.filter((t) => i - t.i <= 3);
    const used = new Set(),
      result = [];
    for (const strong of [true, false]) {
      const rows = frame.filter(([p]) =>
        strong ? p >= 0.25 : p >= 0.1 && p < 0.25,
      );
      const edges = [];
      for (const b of rows) {
        const [, x, y, r, d] = b;
        for (const t of tracks) {
          if (used.has(t)) continue;
          const dt = i - t.i;
          function score(dx, dy) {
            const [, l, u, a, h] = t.b;
            const inter =
              Math.max(0, Math.min(a + dx, r) - Math.max(l + dx, x)) *
              Math.max(0, Math.min(h + dy, d) - Math.max(u + dy, y));
            return inter / ((a - l) * (h - u) + (r - x) * (d - y) - inter || 1);
          }
          const q =
            (1 - blend) * score(0, 0) + blend * score(t.vx * dt, t.vy * dt);
          if (q > gate) edges.push({ b, t, q });
        }
      }
      // Rank candidate pairs by geometry within each confidence band.
      // A weak detection can maintain a number but cannot create one.
      const assigned = new Map();
      for (const { b, t } of edges.sort((a, b) => b.q - a.q)) {
        if (used.has(t) || assigned.has(b)) continue;
        assigned.set(b, t);
        used.add(t);
      }
      for (const b of rows) {
        let t = assigned.get(b);
        if (!t) {
          if (!strong) continue;
          t = { id: next++, vx: 0, vy: 0 };
          tracks.push(t);
          used.add(t);
        } else {
          // Initialize from two observations, then smooth center displacement per sample.
          const k = t.moving ? alpha : 1;
          for (const [axis, j] of [
            ["vx", 1],
            ["vy", 2],
          ]) {
            const v =
              (b[j] - t.b[j] + (b[j + 2] - t.b[j + 2])) / (2 * (i - t.i));
            t[axis] = (1 - k) * t[axis] + k * v;
          }
          t.moving = true;
        }
        t.i = i;
        t.b = b;
        result.push([t.id, ...b]);
      }
    }
    return result;
  });
};
