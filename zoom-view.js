(() => {
  "use strict";
  const Z = ZoomCore,
    $ = (id) => document.getElementById("z" + id),
    t = ZoomText;
  const aqua = "#54ffd2",
    blue = "#7ccfff",
    orange = "#ffc370",
    ink = "#05142a";
  const colors = (row, unmatched) =>
    unmatched ? orange : row.t === Z.FULL ? blue : aqua;
  function intersects(a, b) {
    return a[0] < b[2] && b[0] < a[2] && a[1] < b[3] && b[1] < a[3];
  }
  function rect(b) {
    return b.slice(0, 4).map((x) => x / 1000);
  }
  function crop(t) {
    const [x, y] = Z.tiles[t];
    return [x, y, x + 480, y + 480];
  }
  function context(area, rows, wide, aspect) {
    if (wide) return area;
    const inside = rows.filter(
      (r) => r.t !== -1 && intersects(rect(r.b), area),
    );
    const boxes = (
      inside.length ? inside : rows.filter((r) => intersects(rect(r.b), area))
    ).map((r) => rect(r.b));
    if (!boxes.length) return area;
    const [x, y, r, b] = area;
    const p = Math.max(x, Math.min(...boxes.map((s) => s[0]))),
      q = Math.max(y, Math.min(...boxes.map((s) => s[1]))),
      d = Math.min(r, Math.max(...boxes.map((s) => s[2]))),
      e = Math.min(b, Math.max(...boxes.map((s) => s[3])));
    const w = Math.min(480, Math.max(148, d - p + 64, (e - q + 64) * aspect)),
      h = Math.min(480, Math.max(w / aspect, e - q + 48));
    const left = Math.min(r - w, Math.max(x, (p + d - w) / 2)),
      top = Math.min(b - h, Math.max(y, (q + e - h) / 2));
    return [left, top, left + w, top + h];
  }
  const masks = new WeakMap();
  function readMask(row, views, color) {
    const v = views[row.t + 1],
      raw = v?.masks[row.j];
    if (!raw) return null;
    if (!masks.has(v)) masks.set(v, new Map());
    const cache = masks.get(v),
      id = row.j + color;
    if (cache.has(id)) return cache.get(id);
    const bits = Z.decode64(raw);
    Z.check(bits.length === 761);
    const c = document.createElement("canvas");
    c.width = c.height = 78;
    const g = c.getContext("2d");
    g.fillStyle = color;
    for (let p = 0; p < 78 * 78; p++)
      if (bits[p >> 3] & (128 >> (p & 7)))
        g.fillRect(p % 78, Math.floor(p / 78), 1, 1);
    cache.set(id, c);
    return c;
  }
  function mask(g, row, views, color) {
    const field = readMask(row, views, color);
    if (!field) return;
    const [x, y, r, b] = row.t < 0 ? [0, 0, 1920, 1080] : crop(row.t);
    g.save();
    g.imageSmoothingEnabled = false;
    g.globalAlpha = 0.49;
    g.drawImage(field, x, y, r - x, b - y);
    g.restore();
  }
  function border(g, box, color, unit, dash = false, strong = false) {
    const [x, y, r, b] = box;
    g.save();
    const sw = (strong ? 2.4 : 1.6) * unit;
    if (dash) g.setLineDash([4 * unit, 3 * unit]);
    g.lineWidth = sw + unit * 1.6;
    g.strokeStyle = "rgba(3,11,25,.8)";
    g.strokeRect(x, y, r - x, b - y);
    g.lineWidth = sw;
    g.strokeStyle = color;
    g.strokeRect(x, y, r - x, b - y);
    g.restore();
  }
  function badge(g, label, x, y, unit, fg, bounds) {
    g.save();
    g.font = "750 " + 11 * unit + "px system-ui, sans-serif";
    const padding = 4.7 * unit,
      w = g.measureText(label).width + 2 * padding,
      h = 17 * unit;
    x = Math.max(bounds[0] + unit, Math.min(x, bounds[2] - w - unit));
    y = Math.max(bounds[1] + unit, Math.min(y - h, bounds[3] - h - unit));
    g.fillStyle = fg;
    g.beginPath();
    g.roundRect(x, y, w, h, 3 * unit);
    g.fill();
    g.fillStyle = ink;
    g.textBaseline = "middle";
    g.fillText(label, x + padding, y + 0.51 * h);
    g.restore();
  }
  function lens(g, tile, unit) {
    const [x, y, r, b] = crop(tile),
      w = 17 * unit;
    g.save();
    g.beginPath();
    g.rect(0, 0, 1920, 1080);
    g.rect(x, y, 480, 480);
    g.fillStyle = "rgba(5,13,25,.32)";
    g.fill("evenodd");
    g.strokeStyle = ink;
    g.lineWidth = unit * 3.3;
    g.strokeRect(x, y, 480, 480);
    g.strokeStyle = aqua;
    g.lineWidth = unit * 1.8;
    g.strokeRect(x, y, 480, 480);
    for (const [x0, y0, dx, dy] of [
      [x, y, 1, 1],
      [r, y, -1, 1],
      [x, b, 1, -1],
      [r, b, -1, -1],
    ]) {
      g.beginPath();
      g.moveTo(x0 + dx * w, y0);
      g.lineTo(x0, y0);
      g.lineTo(x0, y0 + dy * w);
      g.lineWidth = unit * 4.3;
      g.stroke();
    }
    g.restore();
  }
  function activity(g, values) {
    const c = document.createElement("canvas");
    c.width = 320;
    c.height = 180;
    const paint = c.getContext("2d"),
      pixels = paint.createImageData(320, 180);
    for (let i = 0; i < values.length; i++) {
      const v = values[i] / 63,
        k = i * 4;
      if (v > 0) {
        pixels.data[k] = 255;
        pixels.data[k + 1] = Math.round(205 - 135 * v);
        pixels.data[k + 2] = 32;
        pixels.data[k + 3] = 80 + 150 * v;
      }
    }
    paint.putImageData(pixels, 0, 0);
    g.save();
    g.imageSmoothingEnabled = false;
    g.drawImage(c, 0, 0, 1920, 1080);
    g.restore();
    c.width = 1;
    c.height = 1;
  }
  function draw(canvas, source, area, state, detail) {
    const {
      ref,
      result,
      views,
      m,
      tile,
      after,
      showMasks,
      showRefs,
      heat,
      chosen,
      highlight,
    } = state;
    const [x, y, r, b] = area,
      w = r - x,
      h = b - y;
    const g = canvas.getContext("2d"),
      scale = Math.min(canvas.width / w, canvas.height / h);
    const unit = canvas.width / Math.max(265, canvas.clientWidth) / scale;
    g.fillStyle = "#071526";
    g.fillRect(0, 0, canvas.width, canvas.height);
    if (!source) return;
    g.save();
    g.translate(
      (canvas.width - w * scale) / 2,
      (canvas.height - h * scale) / 2,
    );
    g.scale(scale, scale);
    g.translate(-x, -y);
    g.beginPath();
    g.rect(x, y, w, h);
    g.clip();
    g.drawImage(source, 0, 0, 1920, 1080);
    if (heat && !detail) activity(g, heat);
    if (!detail) lens(g, tile, unit);
    const shown = (after ? result.kept : result.full)
      .map((row, index) => {
        const bad = !!ref && result.byBox[index] === -1;
        return { row, index, color: colors(row, bad), bad };
      })
      .filter(({ row }) => intersects(rect(row.b), area));
    if (m === 1 && showMasks)
      for (const { row, color } of shown) mask(g, row, views, color);
    if (showRefs && ref)
      for (const box of ref)
        if (intersects(box, area)) border(g, box, "#ffffff", unit, true);
    const occupied = shown.map(({ row }) => rect(row.b));
    // Keep controls and other people's boxes clear, even in dense groups.
    occupied.push([r - 98 * unit, b - 47 * unit, r, b]);
    for (const { row, index, color, bad } of shown) {
      const box = rect(row.b),
        extra = row.t >= 0;
      const [a, top, c, d] = box;
      const active = index === highlight;
      border(g, box, color, unit, false, active);
      if (detail && (c - a) / unit > 12 && (d - top) / unit > 16) {
        const text =
          (bad ? "? " : extra ? "+ " : "") + (row.b[4] / 1e6).toFixed(2);
        g.save();
        g.font = "750 " + 11 * unit + "px system-ui, sans-serif";
        const bw = g.measureText(text).width + 9.4 * unit,
          bh = 17 * unit,
          pad = 4 * unit;
        g.restore();
        const middle = (a + c - bw) / 2;
        const options = [
          [middle, top - pad - bh],
          [a, top - pad - bh],
          [c - bw, top - pad - bh],
          [middle, d + pad],
          [a, d + pad],
          [c - bw, d + pad],
          [c + pad, top],
          [a - pad - bw, top],
        ];
        for (const [left, high] of options) {
          const px = Math.max(x + unit * 2, Math.min(left, r - unit * 2 - bw)),
            py = high;
          if (py < y + unit || py + bh > b - unit) continue;
          const areaLabel = [
            px - unit * 2,
            py - unit * 2,
            px + bw + unit * 2,
            py + bh + unit * 2,
          ];
          if (occupied.some((q) => intersects(q, areaLabel))) continue;
          badge(g, text, px, py + bh, unit, color, area);
          occupied.push(areaLabel);
          break;
        }
      } else if (!detail && extra && chosen !== Z.ALL) {
        g.save();
        g.beginPath();
        g.arc((a + c) / 2, top - 5 * unit, 4 * unit, 0, 2 * Math.PI);
        g.fillStyle = color;
        g.fill();
        g.strokeStyle = ink;
        g.lineWidth = unit;
        g.stroke();
        g.fillStyle = ink;
        g.fillRect(
          (a + c) / 2 - 2.2 * unit,
          top - 5.5 * unit,
          4.4 * unit,
          unit,
        );
        g.fillRect(
          (a + c) / 2 - 0.5 * unit,
          top - 7.2 * unit,
          unit,
          4.4 * unit,
        );
        g.restore();
      }
    }
    if (!detail) {
      const [x0, y0, x1, y1] = crop(tile);
      badge(
        g,
        " " + String(tile + 1).padStart(2, "0") + " ",
        x0 + 5 * unit,
        y1 - 5 * unit,
        unit,
        aqua,
        area,
      );
    }
    g.restore();
  }

  let last = null;
  function paint(source, state) {
    const wide = $("Wide"),
      detail = $("DetailView"),
      wrap = $("FocusWrap");
    const ratio = wrap.clientHeight
      ? Math.max(0.8, Math.min(2.6, wrap.clientWidth / wrap.clientHeight))
      : 1.25;
    const h = Math.round(1000 / ratio);
    if (h !== detail.height) detail.height = h;
    const bounds = crop(state.tile);
    // Use the post-crop framing for both views. Switching Before/After never pans the camera.
    const area = context(bounds, state.result.kept, state.fit, ratio);
    draw(wide, source, [0, 0, 1920, 1080], state, false);
    draw(detail, source, area, state, true);
    const zoom =
      ((1920 / (area[2] - area[0])) * detail.clientWidth) /
      Math.max(wide.clientWidth, 1);
    $("Extent").hidden =
      !source || (!state.fit && area.join() === bounds.join());
    $("Extent").textContent = t(state.fit ? "fit" : "extent");
    $("Extent").setAttribute("aria-label", $("Extent").textContent);
    $("Size").textContent = source
      ? "480 × 480 px" + (zoom > 1 ? " · " + zoom.toFixed(1) + "×" : "")
      : "";
    last = { source, state };
  }
  let timer = 0;
  if ("ResizeObserver" in window) {
    const watch = new ResizeObserver(() => {
      if (!last) return;
      cancelAnimationFrame(timer);
      timer = requestAnimationFrame(() => {
        if (last) paint(last.source, last.state);
      });
    });
    watch.observe($("WideWrap"));
    watch.observe($("FocusWrap"));
  }
  window.ZoomView = { paint };
})();
