// Draw the actual source pixels under a common crop. No smoothing or
// reconstruction beyond standard browser image scaling. Coordinates use
// the original frame, even for the two detail canvases.
window.TilesPaint = (() => {
  "use strict";
  const H = TilesCore;
  const palette = ["#ffbe47", "#3affce"];
  const shadow = "#051224";
  function setup(canvas) {
    const w = Math.max(1, canvas.clientWidth),
      h = Math.max(1, canvas.clientHeight);
    const ratio = Math.min(3, Math.max(2, window.devicePixelRatio || 1));
    const ww = Math.round(w * ratio),
      hh = Math.round(h * ratio);
    if (canvas.width !== ww || canvas.height !== hh) {
      canvas.width = ww;
      canvas.height = hh;
    }
    const g = canvas.getContext("2d");
    g.setTransform(ww / w, 0, 0, hh / h, 0, 0);
    g.fillStyle = "#07131e";
    g.fillRect(0, 0, w, h);
    g.imageSmoothingEnabled = true;
    g.imageSmoothingQuality = "high";
    return { g, w, h };
  }
  function frame(g, source, rect, box) {
    const [x, y, r, b] = box;
    const [a, c, w, h] = rect;
    const scale = Math.min(r / w, b / h);
    const l = x + (r - w * scale) / 2,
      t = y + (b - h * scale) / 2;
    g.drawImage(source, a, c, w, h, l, t, w * scale, h * scale);
    return {
      width: w * scale,
      height: h * scale,
      x: l,
      y: t,
      point: (x, y) => [l + (x - a) * scale, t + (y - c) * scale],
      box: ([x1, y1, x2, y2]) => [
        l + (x1 - a) * scale,
        t + (y1 - c) * scale,
        (x2 - x1) * scale,
        (y2 - y1) * scale,
      ],
      inverse: (u, v) => [a + (u - l) / scale, c + (v - t) / scale],
    };
  }
  function line(g, rect, c, width = 2, dashed = false) {
    g.save();
    g.lineJoin = "round";
    if (dashed) g.setLineDash([6, 4]);
    g.lineWidth = width + 2.3;
    g.strokeStyle = shadow + "b8";
    g.strokeRect(...rect);
    g.lineWidth = width;
    g.strokeStyle = c;
    g.strokeRect(...rect);
    g.restore();
  }
  function aim(g, rect, color) {
    let [x, y, w, h] = rect;
    const k = Math.min(16, w * 0.36, h * 0.36);
    g.save();
    g.beginPath();
    for (const a of [0, 1])
      for (const b of [0, 1]) {
        const l = x + w * a,
          t = y + h * b;
        g.moveTo(l + k * (a ? -1 : 1), t);
        g.lineTo(l, t);
        g.lineTo(l, t + k * (b ? -1 : 1));
      }
    g.lineJoin = "round";
    g.lineWidth = 5;
    g.strokeStyle = shadow + "be";
    g.stroke();
    g.lineWidth = 2.6;
    g.strokeStyle = color;
    g.stroke();
    g.restore();
  }
  function thumbnail(canvas, pic, box) {
    const [x, y, r, b] = box,
      w = (canvas.width = 144),
      h = (canvas.height = 144);
    const size = Math.min(
      pic.width,
      pic.height,
      Math.max(22, Math.max(r - x, b - y) * 1.29),
    );
    const clamp = (n, edge) => Math.min(edge - size, Math.max(0, n - size / 2));
    const g = canvas.getContext("2d");
    g.imageSmoothingQuality = "high";
    g.drawImage(
      pic,
      clamp((x + r) / 2, pic.width),
      clamp((y + b) / 2, pic.height),
      size,
      size,
      0,
      0,
      w,
      h,
    );
  }
  function overview(canvas, pic, targets, selected, crop, grid, show) {
    const { w, h, g } = setup(canvas),
      W = pic.width,
      H = pic.height;
    const a = frame(g, pic, [0, 0, W, H], [0, 0, w, h]);
    g.save();
    g.beginPath();
    g.rect(a.x, a.y, a.width, a.height);
    g.clip();
    if (grid) {
      const [, tl, , , br] = TileFusion.views(W, H);
      g.fillStyle = "#44eff12d";
      g.fillRect(...a.box([br[0], 0, tl[2], H]));
      g.fillRect(...a.box([0, br[1], W, tl[3]]));
      g.shadowColor = shadow;
      g.shadowBlur = 3;
      g.strokeStyle = "white";
      g.lineWidth = 1.4;
      g.setLineDash([5, 4]);
      g.beginPath();
      for (const x of [br[0], tl[2]]) {
        g.moveTo(...a.point(x, 0));
        g.lineTo(...a.point(x, H));
      }
      for (const y of [br[1], tl[3]]) {
        g.moveTo(...a.point(0, y));
        g.lineTo(...a.point(W, y));
      }
      g.stroke();
      g.shadowBlur = 0;
      g.setLineDash([]);
    }
    if (crop && show) {
      const [x, y, r, b] = crop;
      const region = a.box([x, y, x + r, y + b]);
      g.beginPath();
      g.rect(a.x, a.y, a.width, a.height);
      g.rect(...region);
      g.fillStyle = "rgba(1,10,23,.22)";
      g.fill("evenodd");
      for (let i = 0; i < targets.length; i++) {
        if (i === selected) continue;
        const area = a.box(targets[i]);
        if (area[2] < 3 || area[3] < 4) continue;
        g.globalAlpha = 0.66;
        line(g, area, "#fff", 1.1);
      }
      g.globalAlpha = 1;
      line(g, region, "#f7feff", 1.2);
      aim(g, region, "#49f5ca");
      const t = a.box(targets[selected]);
      line(g, t, "#fff", 1.35);
      const cx = t[0] + t[2] / 2,
        cy = t[1] + t[3] / 2;
      g.beginPath();
      g.arc(cx, cy, 3.1, 0, Math.PI * 2);
      g.fillStyle = "#49f5ca";
      g.fill();
      g.strokeStyle = "#102438";
      g.lineWidth = 1.25;
      g.stroke();
    }
    g.restore();
    return (x, y) => {
      const [u, v] = a.inverse(x, y);
      let closest = -1,
        distance = Infinity;
      targets.forEach(([l, t, r, b], i) => {
        const d = Math.hypot((l + r) / 2 - u, (t + b) / 2 - v);
        if (d < distance) {
          closest = i;
          distance = d;
        }
      });
      return closest;
    };
  }
  function detail(canvas, pic, focus, matched, annotation, show, side) {
    const { w, h, g } = setup(canvas);
    const a = frame(g, pic, focus, [0, 0, w, h]);
    if (!show) return;
    const color = palette[side];
    if (matched) {
      const rect = a.box(matched.slice(1));
      g.fillStyle = color + "16";
      g.fillRect(...rect);
      line(g, rect, color, w < 200 ? 2.3 : 2.9);
    }
    if (annotation)
      line(g, a.box(annotation), "#ffffff", w < 200 ? 1.5 : 1.85, true);
  }
  function callout(canvas, pic, row, index) {
    const { w, h, g } = setup(canvas),
      box = row.slice(1),
      tone = palette[index];
    const rect = H.focus(
      box,
      pic.width,
      pic.height,
      w / h,
      w > 340 ? 0.69 : 0.88,
    );
    const art = frame(g, pic, rect, [0, 0, w, h]);
    line(g, art.box(box), tone, 2.7);
    const mw = Math.min(w * 0.32, 146),
      mh = (mw * pic.height) / pic.width;
    g.fillStyle = shadow;
    g.fillRect(9, 9, mw + 3, mh + 3);
    const a = frame(
      g,
      pic,
      [0, 0, pic.width, pic.height],
      [10.5, 10.5, mw, mh],
    );
    const [x, y] = a.point((box[0] + box[2]) / 2, (box[1] + box[3]) / 2);
    g.fillStyle = tone;
    g.beginPath();
    g.arc(x, y, 2.75, 0, 2 * Math.PI);
    g.fill();
    g.strokeStyle = shadow;
    g.lineWidth = 1.2;
    g.stroke();
  }
  return Object.freeze({ overview, detail, thumbnail, callout });
})();
