// Session-local two-pass IoU association. No descriptors or persistent IDs.
function affinity(a, b) {
  const area = (o) => (o.r - o.x) * (o.d - o.y);
  const q =
    Math.max(0, Math.min(a.r, b.r) - Math.max(a.x, b.x)) *
    Math.max(0, Math.min(a.d, b.d) - Math.max(a.y, b.y));
  return q / (area(a) + area(b) - q || 1);
}
function createTracker(enhanced = true, motion = false, recover = false) {
  let tracks = [],
    next = 1,
    last = -1;
  return (input, t, h) => {
    if (t <= last || t - last > (recover ? 0.95 : 0.65)) {
      tracks = [];
      if (t <= last) next = 1;
    }
    last = t;
    tracks = tracks.filter(
      (a) => t - a.t <= (recover ? 0.95 : enhanced ? 0.61 : 0.25),
    );
    const seen = new Set(),
      result = [];
    function associate(boxes, spawn) {
      for (const b of boxes.sort((a, b) => b.p - a.p)) {
        let best = null,
          score = enhanced ? 0.16 : 0.3;
        for (const tr of tracks) {
          if (seen.has(tr)) continue;
          let q = affinity(tr.box, b);
          if (motion && tr.v && t - tr.t > 0.25) {
            const dx = tr.v[0] * (t - tr.t),
              dy = tr.v[1] * (t - tr.t),
              a = tr.box;
            const predicted = affinity(
              { x: a.x + dx, r: a.r + dx, y: a.y + dy, d: a.d + dy },
              b,
            );
            q = Math.max(q, 0.9 * predicted);
          }
          if (recover && t - tr.t > 0.61) {
            // Reject ambiguous hand-offs. Do not resume the previous pose history.
            if (
              b.p < 0.35 ||
              q < 0.42 ||
              tracks.some(
                (other) => other !== tr && affinity(other.box, b) > 0.15,
              ) ||
              input.some(
                (other) => other !== b && affinity(tr.box, other) > 0.15,
              )
            )
              continue;
          }
          if (q > score) {
            score = q;
            best = tr;
          }
        }
        if (!best) {
          if (!spawn) continue;
          best = { id: next++, past: [], trail: [] };
          tracks.push(best);
        }
        seen.add(best);
        if (t - best.t > 0.55) best.past = [];
        if (motion && best.box) {
          const a = best.box,
            dt = 2 * (t - best.t);
          best.v = [(b.x + b.r - a.x - a.r) / dt, (b.y + b.d - a.y - a.d) / dt];
        }
        const restored = recover && !!best.box && t - best.t > 0.61;
        best.box = b;
        best.t = t;
        best.trail = [...best.trail, [Math.round((b.x + b.r) / 2), b.d]].slice(
          -10,
        );
        const p = b.points,
          ok = [5, 6, 11, 12].every((i) => p[i][2] >= 0.3);
        if (!ok) best.past = [];
        const hip = (p[11][1] + p[12][1]) / 2,
          dx = Math.abs(p[11][0] + p[12][0] - p[5][0] - p[6][0]) / 2,
          dy = hip - (p[5][1] + p[6][1]) / 2;
        const scale = enhanced ? Math.max(b.r - b.x, b.d - b.y) : h;
        if (ok)
          best.past.push({
            t,
            hip,
            up: dy > dx && dy > 0.08 * scale,
            flat: dx > Math.abs(dy) && dx > 0.045 * scale,
            scale,
          });
        best.past = best.past.filter((v) => t - v.t <= 1.5);
        const history = best.past,
          recent = history.filter((v) => t - v.t <= 0.55);
        const fall =
          (!enhanced || b.r - b.x > b.d - b.y) &&
          ok &&
          recent.every((v) => v.flat) &&
          t - recent[0].t >= 0.2 &&
          history.some((v) => v.up && hip - v.hip > 0.1 * v.scale);
        result.push({
          ...b,
          id: best.id,
          ...(restored ? { restored: true } : {}),
          trail: best.trail,
          state: !ok ? "hold" : fall ? "fall" : "observe",
        });
      }
    }
    associate(
      input.filter((b) => b.p >= (enhanced ? 0.25 : 0.35)),
      true,
    );
    if (enhanced)
      associate(
        input.filter((b) => b.p >= 0.1 && b.p < 0.25),
        false,
      );
    if (!enhanced && result.length !== 1) {
      for (const tr of tracks) tr.past = [];
      for (const b of result) b.state = "hold";
    }
    return result;
  };
}
function fieldRows(rows, i) {
  const track = createTracker(!!i);
  return rows.map((row) => {
    const people = track(row.pose[i], row.t, 540);
    const hats = [];
    let uncertain = 0;
    if (row.ppe) {
      const boxes = i ? row.ppe.flat() : row.ppe[0];
      for (const [label, p, x, y, r, d] of boxes
        .slice()
        .sort((a, b) => b[1] - a[1])) {
        if (p < (i ? (label === "helmet" ? 0.55 : 0.3) : 0.35)) continue;
        const box = { label, p, x, y, r, d };
        if (
          i &&
          !people.some(
            (b) =>
              (x + r) / 2 >= b.x - 5 &&
              (x + r) / 2 <= b.r + 5 &&
              (y + d) / 2 >= b.y - 10 &&
              (y + d) / 2 <= b.y + 0.32 * (b.d - b.y),
          )
        )
          continue;
        if (i && label === "no-helmet" && Math.min(r - x, d - y) < 20) {
          uncertain++;
          continue;
        }
        if (i && hats.some((a) => affinity(a, box) > 0.4)) continue;
        hats.push(box);
      }
    }
    return { people, hats, uncertain, t: row.t };
  });
}
if (typeof module !== "undefined")
  module.exports = { fieldRows, createTracker };
