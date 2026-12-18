// Keep score byte-for-byte aligned with the pinned trial. The original CLI writes a file.
// Here, receive one clip through stdin. No paths, labels, faces or participant fields.
const { gapStream } = require("../gap.js"),
  head = require("../expanded-head.json");

function score(row, step, mask) {
  const stream = gapStream(head);
  let instant = false,
    temporal = false,
    streak = 0,
    usable = 0,
    total = 0,
    ready = false;
  row.samples.forEach((frame, i) => {
    if (i % step) return;
    total++;
    const p = frame?.map((a) => (a[1] >= 1 - mask ? [0, 0, 0] : a));
    const z = stream(p, i / 5);
    if (z === null) {
      streak = 0;
      return;
    }
    usable++;
    const delta = (j) => Math.abs(p[6][j] + p[7][j] - p[0][j] - p[1][j]) / 2;
    const dx = (delta(0) * 16) / 9;
    if (dx > delta(1) && dx > 0.045) instant = true;
    if (++streak >= 3) {
      ready = true;
      if (z >= 0) temporal = true;
    }
  });
  return {
    instant: usable ? instant : null,
    temporal: ready ? temporal : null,
    usable,
    total,
  };
}

if (require.main === module) {
  const rows = JSON.parse(require("node:fs").readFileSync(0, "utf8"));
  const results = rows.map(({ samples, step, mask }) =>
    score({ samples }, step, mask),
  );
  process.stdout.write(JSON.stringify(results));
}
module.exports = { score };
