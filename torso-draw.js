// Paint body marks only. No face points, personal labels or track history.
((root) => {
  "use strict";
  const limbs = [
    [0, 2],
    [2, 4],
    [1, 3],
    [3, 5],
    [6, 8],
    [8, 10],
    [7, 9],
    [9, 11],
  ];
  const trunk = [0, 1, 7, 6];
  const pass = (a) => a.strong && (a.votes === null || a.votes >= 3);
  function totals(boxes) {
    const bins = [0, 0, 0, 0, 0];
    let count = 0;
    for (const b of boxes)
      if (b.strong) {
        count++;
        if (b.votes !== null) bins[b.votes]++;
      }
    return { boxes: boxes.length, strong: count, bins };
  }
  function marks(canvas, result, view) {
    const c = canvas.getContext("2d");
    const [sx, sy, w, h] = view;
    c.clearRect(0, 0, canvas.width, canvas.height);
    c.save();
    c.scale(canvas.width / w, canvas.height / h);
    c.translate(-sx, -sy);
    c.lineJoin = c.lineCap = "round";
    const unit = Math.max(w, h) / 960;
    const boxes = [...result.boxes].sort(
      (a, b) => Number(pass(a)) - Number(pass(b)) || a.y - b.y,
    );
    const col = (a) => (pass(a) ? "#4bffcf" : "#ffc358");
    for (const a of boxes) {
      const bw = a.r - a.x,
        bh = a.d - a.y;
      const k = unit * Math.min(1.32, Math.max(0.73, bh / (180 * unit)));
      const cap = Math.min(18 * k, bw * 0.24, bh * 0.15);
      const corners = new Path2D();
      for (const [x, y, i, j] of [
        [a.x, a.y, 1, 1],
        [a.r, a.y, -1, 1],
        [a.x, a.d, 1, -1],
        [a.r, a.d, -1, -1],
      ]) {
        corners.moveTo(x + i * cap, y);
        corners.lineTo(x, y);
        corners.lineTo(x, y + j * cap);
      }
      function line(shape, color, size) {
        c.strokeStyle = "rgba(0,13,25,.86)";
        c.lineWidth = (size + 2.6) * k;
        c.stroke(shape);
        c.strokeStyle = color;
        c.lineWidth = size * k;
        c.stroke(shape);
      }
      if (!pass(a)) c.setLineDash([4 * k, 3 * k]);
      line(corners, col(a), 2);
      c.setLineDash([]);
      if (a.strong) {
        const quad = new Path2D();
        for (const [j, index] of trunk.entries())
          quad[j === 0 ? "moveTo" : "lineTo"](...a.points[index].slice(0, 2));
        quad.closePath();
        c.fillStyle = pass(a) ? "rgba(65,250,201,.25)" : "rgba(251,185,76,.2)";
        c.fill(quad);
        if (!pass(a)) c.setLineDash([5 * k, 3 * k]);
        line(quad, col(a), 2.4);
        c.setLineDash([]);
      }
      const legs = new Path2D();
      for (const [i, j] of limbs) {
        const [x, y, p] = a.points[i],
          [r, d, q] = a.points[j];
        if (Math.min(p, q) < 0.3) continue;
        legs.moveTo(x, y);
        legs.lineTo(r, d);
      }
      line(legs, col(a), 1.9);
      for (const [j, [x, y, p]] of a.points.entries()) {
        if (p < 0.3) continue;
        c.beginPath();
        c.arc(x, y, k * (trunk.includes(j) ? 3.5 : 2.45), 0, Math.PI * 2);
        c.fillStyle = trunk.includes(j) ? "#fff" : col(a);
        c.fill();
        c.lineWidth = 1.6 * k;
        c.strokeStyle = "#061a2b";
        c.stroke();
      }
    }
    c.restore();
    return totals(boxes);
  }
  root.TorsoDraw = { marks, totals };
})(globalThis);
