const fs = require("node:fs"),
  { fieldRows, createTracker } = require("../track"),
  db = require("../outputs/field.json"),
  refs = require("./points.cjs"),
  raw = require("../outputs/signals.json");
function overlap(a, b) {
  const area = (z) => (z[3] - z[1]) * (z[4] - z[2]);
  const cross =
    Math.max(0, Math.min(a[3], b[3]) - Math.max(a[1], b[1])) *
    Math.max(0, Math.min(a[4], b[4]) - Math.max(a[2], b[2]));
  return cross / (area(a) + area(b) - cross || 1);
}
function persistence(seq, threshold) {
  return seq.map((boxes, i) =>
    boxes.filter(
      (b) =>
        b[0] >= threshold &&
        seq
          .slice(Math.max(0, i - 2), i)
          .some((prev) =>
            prev.some((a) => a[0] >= threshold && overlap(a, b) > 0.25),
          ),
    ),
  );
}
const flame = {};
for (const [name, seq] of Object.entries(raw)) {
  const filtered = persistence(seq, 0.5);
  flame[name] = {
    filtered,
    raw: seq.filter((a) => a.length).length,
    stable: filtered.filter((a) => a.length).length,
  };
}
const links = [];
for (const skip of [0, 1, 2]) {
  for (const motion of [false, true]) {
    let ok = 0,
      total = 0;
    for (const [name, start, points] of refs) {
      for (let j = 1; j < points.length; j++) {
        const end = start + j,
          tracker = createTracker(true, motion);
        let before, after;
        for (const r of db[name]) {
          if (r.t > end) break;
          const people = tracker(
            r.t > end - (skip + 0.5) / 5 && r.t < end ? [] : r.pose[1],
            r.t,
            540,
          );
          function at([x, y]) {
            const m = people.filter(
              (p) => p.x <= x && p.r >= x && p.y <= y && p.d >= y,
            );
            return m.length === 1 ? m[0].id : null;
          }
          if (r.t === end - 1) before = at(points[j - 1]);
          if (r.t === end) after = at(points[j]);
        }
        total++;
        if (before != null && before === after) ok++;
      }
    }
    links.push({ skip, motion, ok, total });
  }
}
const ppe = {};
for (const name of ["site", "works", "helmet", "parking"]) {
  const rows = fieldRows(db[name], 1),
    boxes = rows.map((r) =>
      r.hats
        .filter((b) => b.label === "no-helmet")
        .map((b) => [b.p, b.x, b.y, b.r, b.d]),
    );
  const stable = persistence(boxes, 0.3);
  const points = require("../outputs/field-points.json")[name] || [];
  ppe[name] = {
    raw: boxes.filter((a) => a.length).length,
    stable: stable.filter((a) => a.length).length,
  };
  if (name === "site")
    ppe[name].hits = [boxes, stable].map(
      (arr) =>
        points.filter(([x, y], j) =>
          arr[rows.findIndex((r) => r.t === j / 2)].some(
            ([, l, t, r, b]) => x >= l && x <= r && y >= t && y <= b,
          ),
        ).length,
    );
}
fs.writeFileSync(
  "outputs/monitor.json",
  JSON.stringify({ flame, links, ppe }) + "\n",
);
