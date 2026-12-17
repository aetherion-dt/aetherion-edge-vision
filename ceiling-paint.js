// Both associations paint from the same captured frame and crop transform.
window.CeilingPaint = (() => {
  "use strict";
  const C = CeilingCore,
    F = FocusCore;
  const ink = "#071827",
    paper = "#f8fbff",
    mint = "#58ffe0",
    amber = "#ffce72";
  const sides = [mint, amber];
  function rectPath(g, x, y, w, h, r = 0) {
    g.beginPath();
    if (r > 0 && g.roundRect) g.roundRect(x, y, w, h, r);
    else g.rect(x, y, w, h);
  }
  function disc(g, x, y, r) {
    g.beginPath();
    g.arc(x, y, r, 0, Math.PI * 2);
  }
  function stroke(g, color, n, dash = []) {
    g.save();
    g.lineJoin = "round";
    g.lineCap = "round";
    g.setLineDash(dash);
    g.strokeStyle = "#03101cdb";
    g.lineWidth = n + 3;
    g.stroke();
    g.strokeStyle = color;
    g.lineWidth = n;
    g.stroke();
    g.restore();
  }
  function tag(g, n, x, y, chosen) {
    const r = chosen ? 21 : 17;
    x = F.clamp(x, 2 + r, g.canvas.width - 2 - r);
    y = F.clamp(y, 2 + r, g.canvas.height - 2 - r);
    disc(g, x, y, r);
    g.fillStyle = chosen ? mint : ink;
    g.fill();
    g.lineWidth = 2;
    g.strokeStyle = chosen ? ink : paper;
    g.stroke();
    g.font = `bold ${chosen ? 25 : 21}px system-ui,sans-serif`;
    g.textAlign = "center";
    g.textBaseline = "middle";
    g.fillStyle = chosen ? ink : paper;
    g.fillText(String(n), x, y + 1);
  }
  function robot(scene) {
    const c = document.createElement("canvas");
    c.width = c.height = 1040;
    const g = c.getContext("2d", { alpha: false });
    const grad = g.createRadialGradient(485, 440, 35, 515, 520, 685);
    grad.addColorStop(0, "#233f58");
    grad.addColorStop(1, "#0c1829");
    g.fillStyle = grad;
    g.fillRect(0, 0, c.width, c.height);
    g.scale(2, 2);
    g.translate(260, 260);
    for (let x = -260; x <= 260; x += 20) {
      g.beginPath();
      g.moveTo(x, -260);
      g.lineTo(x, 260);
      g.moveTo(-260, x);
      g.lineTo(260, x);
      g.strokeStyle = "#88d8fb18";
      g.lineWidth = 0.7;
      g.stroke();
    }
    g.rotate((scene.angle * Math.PI) / 180);
    function limb(x, y, a, b, w, col) {
      g.beginPath();
      g.moveTo(x, y);
      g.lineTo(a, b);
      g.lineWidth = w;
      g.lineCap = "round";
      g.strokeStyle = col;
      g.stroke();
    }
    function block(x, y, w, h, r, col) {
      rectPath(g, x, y, w, h, r);
      g.fillStyle = col;
      g.fill();
    }
    for (const d of [-1, 1]) {
      limb(22 * d, 9, 31 * d, 92, 34, "#3b617e");
      limb(31 * d, 92, 34 * d, 168, 31, "#355774");
      limb(34 * d, 172, 47 * d, 183, 23, "#101e30");
      limb(34 * d, 180, 51 * d, 184, 7, "#8097ab");
      limb(44 * d, -89, 64 * d, -34, 27, "#63859e");
      limb(64 * d, -34, 60 * d, 16, 25, "#527896");
      limb(60 * d, 13, 59 * d, 32, 22, "#92aebd");
    }
    block(-44, -111, 88, 135, 21, "#7295a9");
    block(-43, -104, 86, 111, 12, "#e58b37");
    block(-29, -103, 10, 108, 4, "#fbeac6");
    block(19, -103, 10, 108, 4, "#fbeac6");
    block(-43, -53, 86, 10, 2, "#fbeac6");
    block(-43, -18, 86, 10, 2, "#fbeac6");
    block(-40, 6, 80, 12, 3, "#243b51");
    block(-12, -135, 24, 38, 6, "#749cb4");
    block(-29, -178, 58, 65, 23, "#abc5d5");
    block(-27, -154, 54, 22, 9, "#2b445f");
    if (scene.signal !== "noHelmet") {
      g.beginPath();
      g.arc(0, -157, 33, Math.PI, 0);
      g.fillStyle = "#ffc25a";
      g.fill();
      block(-6, -192, 12, 35, 4, "#ffd981");
      block(-42, -162, 84, 10, 5, "#ffcf66");
    }
    g.setTransform(2, 0, 0, 2, 0, 0);
    const mid = (i, j) => [
      (scene.joints[i][0] + scene.joints[j][0]) / 2,
      (scene.joints[i][1] + scene.joints[j][1]) / 2,
    ];
    if (scene.pose !== "unmatched") {
      for (const [p, q] of [
        [scene.joints[0], scene.joints[1]],
        [scene.joints[2], scene.joints[3]],
        [mid(0, 1), mid(2, 3)],
      ]) {
        g.beginPath();
        g.moveTo(p[0], p[1]);
        g.lineTo(q[0], q[1]);
        stroke(g, paper, 1.5);
      }
      for (const [x, y, p] of scene.joints) {
        disc(g, x, y, 5.5);
        g.fillStyle = p < 0.5 ? "#e85c5f" : mint;
        g.fill();
        g.lineWidth = 2;
        g.strokeStyle = ink;
        g.stroke();
      }
    }
    return c;
  }
  function layout(canvas, frame, i, zoom, full = false) {
    const { width: w, height: h } = frame,
      W = canvas.width,
      H = canvas.height;
    let scale = Math.min(W / w, H / h),
      x = w / 2,
      y = h / 2;
    if (!full && frame.slots[i] && zoom) {
      const [l, t, r, b] = frame.slots[i][1];
      const span = Math.max(68, (b - t) * 0.85, (r - l) * 1.18);
      scale = Math.max(scale, Math.min(W, H) / span);
      x = (l + r) / 2;
      y = t + 0.29 * (b - t);
      x = W / scale <= w ? F.clamp(x, W / scale / 2, w - W / scale / 2) : w / 2;
      y = H / scale <= h ? F.clamp(y, H / scale / 2, h - H / scale / 2) : h / 2;
    }
    const dx = W / 2 - scale * x,
      dy = H / 2 - scale * y;
    return {
      dx,
      dy,
      scale,
      xy: ([u, v]) => [dx + scale * u, dy + scale * v],
      box: ([l, t, r, b]) => [
        dx + scale * l,
        dy + scale * t,
        scale * (r - l),
        scale * (b - t),
      ],
    };
  }
  function base(canvas, image, frame, i, zoom, full = false) {
    const geom = layout(canvas, frame, i, zoom, full);
    const { dx, dy, scale } = geom;
    const g = canvas.getContext("2d", { alpha: false });
    g.fillStyle = ink;
    g.fillRect(0, 0, canvas.width, canvas.height);
    g.imageSmoothingEnabled = true;
    g.imageSmoothingQuality = "high";
    g.drawImage(image, dx, dy, frame.width * scale, frame.height * scale);
    return { g, ...geom };
  }
  const marks = new WeakMap();
  function scene(canvas, image, frame, i, overlay) {
    const tags = [];
    marks.set(canvas, tags);
    const { g, box } = base(canvas, image, frame, i, false, true);
    if (!overlay) return;
    if (frame.slots[i]) {
      g.beginPath();
      g.rect(0, 0, canvas.width, canvas.height);
      g.rect(...box(frame.slots[i][1]));
      g.fillStyle = "#08142543";
      g.fill("evenodd");
    }
    const order = frame.slots
      .map((_, j) => j)
      .sort((a, b) => Number(a === i) - Number(b === i));
    for (const j of order) {
      const [l, t, w, h] = box(frame.slots[j][1]);
      rectPath(g, l, t, w, h, 3);
      stroke(g, j === i ? mint : paper, j === i ? 4 : 2, j === i ? [] : [7, 7]);
    }
    const labels = [];
    for (const j of [...order].reverse()) {
      const [l, t, w, h] = box(frame.slots[j][1]);
      const choices = [
        [l - 20, t],
        [l + w + 20, t],
        [l, t + h + 20],
        [l + w, t + h + 20],
        [l + w / 2, t - 21],
      ];
      const [x, y] =
        choices.find(
          ([u, v]) =>
            u >= 19 &&
            u <= canvas.width - 19 &&
            v >= 19 &&
            v <= canvas.height - 19 &&
            labels.every(([a, b]) => Math.hypot(u - a, v - b) > 44),
        ) || choices[0];
      labels.push([x, y]);
      const radius = j === i ? 21 : 17;
      tags.push([
        j,
        F.clamp(x, 2 + radius, canvas.width - 2 - radius),
        F.clamp(y, 2 + radius, canvas.height - 2 - radius),
      ]);
      tag(g, j + 1, x, y, i === j);
    }
  }
  function pick(canvas, frame, e) {
    const r = canvas.getBoundingClientRect(),
      { box } = layout(canvas, frame, 0, false, true);
    const x = (canvas.width * (e.clientX - r.left)) / r.width,
      y = (canvas.height * (e.clientY - r.top)) / r.height;
    for (const [j, u, v] of marks.get(canvas) || []) {
      if (Math.hypot(u - x, v - y) <= 24) return j;
    }
    let distance = Infinity,
      best = null;
    frame.slots.forEach(([, b], i) => {
      const [l, t, w, h] = box(b);
      const d = Math.hypot(x - F.clamp(x, l, l + w), y - F.clamp(y, t, t + h));
      if (d <= Math.max(28, (canvas.width / r.width) * 15) && d < distance) {
        distance = d;
        best = i;
      }
    });
    return best;
  }
  function compare(canvas, image, frame, i, rule, obs, result, side, settings) {
    const { g, xy, box, scale } = base(canvas, image, frame, i, settings.zoom);
    if (!settings.overlay || !frame.slots[i]) return;
    const tone = sides[side];
    const [l, t, w, h] = box(frame.slots[i][1]);
    const gate = C.gate(frame.areas[i], rule);
    g.save();
    g.beginPath();
    g.rect(l, t, w, h);
    g.clip();
    if (typeof gate === "string")
      rectPath(g, l, t, w, h * (gate === "band" ? 0.4 : 1));
    else disc(g, ...xy(gate), gate[2] * scale);
    g.fillStyle = tone + "33";
    g.fill();
    stroke(g, tone, 5);
    g.restore();
    rectPath(g, l, t, w, h);
    stroke(g, paper, 2, [9, 10]);
    if (typeof gate !== "string") {
      const [x, y] = xy(gate);
      g.beginPath();
      g.moveTo(x - 9, y);
      g.lineTo(x + 9, y);
      g.moveTo(x, y - 9);
      g.lineTo(x, y + 9);
      stroke(g, tone, 3.5);
    }
    const chosen = new Set(result.rows[i].filter(Boolean).map((v) => v[2]));
    obs.forEach(([owner, cls, p, rect], j) => {
      if (owner !== null && owner !== i) return;
      const [x, y] = xy(C.center(rect));
      if (x < 0 || y < 0 || x >= canvas.width || y >= canvas.height) return;
      const [a, b, c, d] = box(rect);
      rectPath(g, a, b, c, d, 3);
      stroke(
        g,
        chosen.has(j) ? tone : paper,
        chosen.has(j) ? 5 : 3,
        chosen.has(j) ? [] : [9, 8],
      );
      disc(g, x, y, 8);
      g.fillStyle = paper;
      g.fill();
      g.strokeStyle = ink;
      g.lineWidth = 3;
      g.stroke();
    });
  }
  return { scene, pick, compare, robot, layout };
})();
