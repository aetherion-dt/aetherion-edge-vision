// Simulate three missed detector outputs. No identity annotations.
const { createTracker } = require("../track.js");
const source = require("../outputs/field.json");
const result = {};
for (const key of ["works", "parking", "hall", "paired"]) {
  const rows = source[key];
  let eligible = 0,
    base = 0,
    recovered = 0;
  for (let i = 2; i + 4 < rows.length; i++) {
    if (Math.abs(rows[i + 4].t - rows[i].t - 0.8) > 0.01) continue;
    const a = rows[i].pose[1].filter((b) => b.p >= 0.35),
      b = rows[i + 4].pose[1].filter((b) => b.p >= 0.35);
    if (!a.length || !b.length) continue;
    eligible++;
    for (const opt of [false, true]) {
      const tr = createTracker(true, true, opt);
      let ids = [];
      for (let j = i - 2; j <= i; j++)
        ids = tr(rows[j].pose[1], rows[j].t, 540).map((v) => v.id);
      for (let j = i + 1; j < i + 4; j++) tr([], rows[j].t, 540);
      const n = tr(b, rows[i + 4].t, 540).filter((v) =>
        ids.includes(v.id),
      ).length;
      if (opt) recovered += n;
      else base += n;
    }
  }
  result[key] = { eligible, base, recovered };
}
console.log(JSON.stringify(result, null, 2));
