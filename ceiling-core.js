// One frame and one candidate list. No identity, upload or persistence.
((root, factory) => {
  if (typeof module === "object" && module.exports)
    module.exports = factory(require("./focus-core.js"));
  else root.CeilingCore = factory(root.FocusCore);
})(globalThis, (F) => {
  "use strict";
  const { check, positive } = F;
  const plan =
    "4bbe6a1e40477f24ca74b02268755201362e5bdb70c721710757d7117139228d";
  const scenes =
    "4c36324f8ab73b511216b7aa8c9943c6e6825a6ee1c9a378df85db2be6b3188c";
  const manifest =
    "9f0b108a5e0fd6e703e72dcaabd054e9993d71b89716ea59fa818d3385a2e966";
  const media =
    "703accd70551b0ca61cc7a33ec5e9c33456c29c2a30d02d141d02785d8452490";
  const rules = ["band", "box", "upright", "axis"];
  const reasons = ["unmatched", "unclear", "short", "usable"];
  const mid = ([a, b], [c, d]) => [(a + c) / 2, (b + d) / 2];
  const center = ([x, y, r, b]) => [(x + r) / 2, (y + b) / 2];
  function anchor(rect, joints, w, h) {
    if (!joints) return ["unmatched", null];
    check(
      joints.length === 4 &&
        joints.every(
          (v) =>
            v.length === 3 &&
            v.every(Number.isFinite) &&
            v[2] >= 0 &&
            v[2] <= 1,
        ),
    );
    if (
      joints.some(([x, y, p]) => p < 0.5 || x < 0 || x >= w || y < 0 || y >= h)
    )
      return ["unclear", null];
    const [a, b, c, d] = joints,
      [x, y] = mid(a, b),
      [hx, hy] = mid(c, d),
      L = Math.hypot(x - hx, y - hy);
    if (L < Math.max(8, 0.1 * (rect[3] - rect[1]))) return ["short", null];
    const r = Math.max(8, 0.8 * Math.hypot(a[0] - b[0], a[1] - b[1]), 0.5 * L);
    return [
      "usable",
      {
        axis: [x + 0.35 * (x - hx), y + 0.35 * (y - hy), r],
        upright: [x, y - 0.35 * L, r],
      },
    ];
  }
  // The same score order and IoU tie break as focus_core.match.
  // Mappings last only for this frame. Unmatched boxes stay visible.
  function crosswalk(source, target) {
    const assigned = new Set(),
      paired = source.map(() => null);
    for (const [i, [, rect]] of [...source.entries()].sort(
      (a, b) => b[1][0] - a[1][0],
    )) {
      let best = -1,
        score = 0;
      for (const [j, [, box]] of target.entries()) {
        if (assigned.has(j)) continue;
        const q = F.iou(rect, box);
        if (q >= 0.5 && q > score) {
          score = q;
          best = j;
        }
      }
      if (best >= 0) {
        assigned.add(best);
        paired[i] = best;
      }
    }
    return paired;
  }
  function regions(slots, poses, w, h) {
    return crosswalk(slots, poses).map((p, i) =>
      anchor(slots[i][1], p === null ? null : poses[p][2], w, h),
    );
  }
  function orient(data, g) {
    const n = 8400,
      { region, width, height, x, y } = g,
      [, , w, h] = region;
    check(data.length === 56 * n && data.every(Number.isFinite));
    const poses = [];
    for (let i = 0; i < n; i++) {
      const p = data[4 * n + i];
      if (p < 0.35) continue;
      const u = data[i] - x,
        v = data[n + i] - y,
        r = data[2 * n + i] / 2,
        b = data[3 * n + i] / 2;
      const rect = F.restore(region, [
        (u - r) / width,
        (v - b) / height,
        (u + r) / width,
        (v + b) / height,
      ]);
      if (!rect) continue;
      const joints = [5, 6, 11, 12].map((k) => {
        const j = (5 + k * 3) * n + i;
        return [
          ((data[j] - x) / width) * w,
          ((data[j + n] - y) / height) * h,
          data[j + 2 * n],
        ];
      });
      poses.push([p, rect, joints]);
    }
    return F.nms(poses, 0.5);
  }
  function gate(area, rule) {
    check(rules.includes(rule) && reasons.includes(area[0]));
    if (rule === "box") return "box";
    if (rule === "band" || !area[1]) return "band";
    return area[1][rule];
  }
  function locate(frame, rule, rect) {
    const [x, y] = center(rect),
      matches = [];
    frame.slots.forEach(([, [l, t, r, b]], i) => {
      if (x < l || x >= r || y < t || y >= b) return;
      const q = gate(frame.areas[i], rule);
      if (
        q === "box" ||
        (q === "band"
          ? y < t + 0.4 * (b - t)
          : (x - q[0]) ** 2 + (y - q[1]) ** 2 <= q[2] ** 2)
      )
        matches.push(i);
    });
    return matches;
  }
  function assign(frame, rule, obs) {
    check(rules.includes(rule) && frame.areas.length === frame.slots.length);
    const rows = frame.slots.map(() => [null, null]),
      reasons = { accepted: 0, outside: 0, ambiguous: 0, owner: 0 };
    const detail = obs.map(([owner, cls, p, rect], index) => {
      check(
        (owner === null || (Number.isInteger(owner) && frame.slots[owner])) &&
          (cls === 0 || cls === 1) &&
          p >= 0 &&
          p <= 1 &&
          positive(rect),
      );
      const fits = locate(frame, rule, rect);
      const reason =
        fits.length > 1
          ? "ambiguous"
          : !fits.length
            ? "outside"
            : owner !== null && owner !== fits[0]
              ? "owner"
              : "accepted";
      reasons[reason]++;
      if (reason === "accepted") {
        const row = rows[fits[0]];
        if (!row[cls] || p > row[cls][0]) row[cls] = [p, rect, index];
      }
      return { reason, fits };
    });
    return { rows, detail, reasons, states: rows.map(F.state) };
  }
  // A drawn, articulated figure with a rotated camera. The hard hat and
  // body move together. These coordinates are never treated as measurements.
  function diagram(angle, pose = "usable", signal = "helmet") {
    check(
      Number.isFinite(angle) &&
        angle >= -100 &&
        angle <= 100 &&
        ["usable", "unclear", "unmatched", "short"].includes(pose) &&
        ["helmet", "noHelmet", "conflict", "absent"].includes(signal),
    );
    const a = (Math.PI * angle) / 180,
      sn = Math.sin(a),
      cs = Math.cos(a),
      size = 520;
    const xy = (x, y) => [260 + cs * x - sn * y, 260 + sn * x + cs * y];
    const box = (x, y, r, s) => {
      const q = [
        xy(x - r, y - s),
        xy(x - r, y + s),
        xy(x + r, y - s),
        xy(x + r, y + s),
      ];
      const xx = q.map((v) => v[0]),
        yy = q.map((v) => v[1]);
      return [
        Math.min(...xx),
        Math.min(...yy),
        Math.max(...xx),
        Math.max(...yy),
      ];
    };
    const body = box(0, 0, 80, 197),
      slots = [[1, body]];
    const joints = [
      [-49, -96],
      [49, -96],
      [-36, 20],
      [36, 20],
    ].map(([x, y], i) => [
      ...xy(x, pose === "short" && i < 2 ? 14 : y),
      pose === "unclear" && i === 0 ? 0.49 : 1,
    ]);
    const areas = [
      anchor(body, pose === "unmatched" ? null : joints, size, size),
    ];
    const obs = [];
    if (signal === "helmet" || signal === "conflict")
      obs.push([0, 0, 1, box(0, -167, 42, 23)]);
    if (signal === "noHelmet" || signal === "conflict")
      obs.push([0, 1, 1, box(0, -151, 32, 38)]);
    return {
      width: size,
      height: size,
      slots,
      areas,
      obs,
      joints,
      overflow: 0,
      angle,
      pose,
      signal,
    };
  }
  return Object.freeze({
    plan,
    scenes,
    manifest,
    media,
    rules,
    reasons,
    center,
    anchor,
    regions,
    crosswalk,
    orient,
    gate,
    locate,
    assign,
    diagram,
  });
});
