// The same source area is projected back from each detector's actual
// input grid. Evidence rectangles always come from a model output.
window.FocusDraw = (() => {
  "use strict";
  const C = FocusCore,
    P = FocusPixels;
  const ink = ["#54ffcd", "#ffb570"];
  const percent = (v, w) => (100 * v) / w + "%";
  function rectPath(context, [l, t, r, b]) {
    context.rect(l, t, r - l, b - t);
  }
  function box(context, region, color, line, corner = 0) {
    const [l, t, r, b] = region;
    context.save();
    context.strokeStyle = color;
    context.lineWidth = line;
    context.shadowColor = "rgba(0,9,19,.72)";
    context.shadowBlur = 2 * line;
    context.strokeRect(l, t, r - l, b - t);
    if (corner) {
      const reach = Math.min((r - l) / 3, (b - t) / 4, corner);
      context.lineWidth = line * 2;
      context.beginPath();
      for (const x of [l, r])
        for (const y of [t, b]) {
          context.moveTo(x + (x === l ? 1 : -1) * reach, y);
          context.lineTo(x, y);
          context.lineTo(x, y + (y === t ? 1 : -1) * reach);
        }
      context.stroke();
    }
    context.restore();
  }
  function stage(canvas, pins, image, row, selected, overlay, t) {
    const w = image.width,
      h = image.height;
    if (canvas.width !== w || canvas.height !== h) {
      canvas.width = w;
      canvas.height = h;
    }
    const ctx = canvas.getContext("2d", { alpha: false });
    ctx.drawImage(image, 0, 0);
    const slots = overlay && row ? row.slots : [];
    const info = slots[selected];
    const px = w / 790;
    if (info) {
      const focus = C.crop(info[1], w, h);
      ctx.save();
      ctx.beginPath();
      ctx.rect(0, 0, w, h);
      rectPath(ctx, focus);
      ctx.fillStyle = "rgba(2,14,27,.17)";
      ctx.fill("evenodd");
      ctx.setLineDash([5 * px, 4 * px]);
      box(ctx, focus, "#ffcf87", 1.45 * px);
      ctx.restore();
    }
    for (const [i, [, region]] of slots.entries()) {
      const [l, t, r, b] = region;
      if (i === selected) {
        ctx.fillStyle = "rgba(37,245,194,.13)";
        ctx.fillRect(l, t, r - l, 0.4 * (b - t));
        ctx.fillStyle = ink[0];
        ctx.fillRect(l, t + 0.4 * (b - t), r - l, 1.5 * px);
      }
      box(
        ctx,
        region,
        i === selected ? ink[0] : "#f4f9ff",
        px * (i === selected ? 2.4 : 1.35),
        px * 9,
      );
    }
    while (pins.childElementCount > slots.length)
      pins.lastElementChild.remove();
    slots.forEach(([, [l, t0, r, b]], i) => {
      let btn = pins.children[i];
      const num = String(i + 1).padStart(2, "0");
      if (!btn) {
        btn = document.createElement("button");
        btn.dataset.index = String(i);
        const tag = document.createElement("b");
        tag.textContent = num;
        btn.append(tag);
        pins.append(btn);
      }
      btn.setAttribute("aria-label", t("person", num));
      btn.setAttribute("aria-pressed", i === selected);
      btn.classList.toggle("fl-below", t0 / h < 0.095 && b / h < 0.9);
      btn.classList.toggle("fl-right", l / w > 0.9);
      Object.assign(btn.style, {
        left: percent(l, w),
        top: percent(t0, h),
        width: percent(r - l, w),
        height: percent(b - t0, h),
      });
    });
  }
  function inputView(image, region, rf) {
    const geom = P.layout(region, rf);
    const values = P.prepare(image, geom, rf);
    const side = geom.side;
    const canvas = document.createElement("canvas");
    canvas.width = canvas.height = side;
    const ctx = canvas.getContext("2d", { alpha: false });
    const buffer = ctx.createImageData(side, side),
      data = buffer.data,
      n = side * side;
    for (let i = 0; i < n; i++) {
      for (let k = 0; k < 3; k++)
        data[i * 4 + k] = values[i + k * n] * (rf ? 1 : 255);
      data[i * 4 + 3] = 255;
    }
    ctx.putImageData(buffer, 0, 0);
    return { canvas, geom };
  }
  function closeup(canvas, source, row, i, mode, rf, pair) {
    const [l, t, r, b] = row.slots[i][1];
    const area = C.pairedRegion(row, i, mode);
    const ref = inputView(source, area, rf),
      { geom } = ref;
    const width = canvas.width,
      height = canvas.height;
    const side = Math.max(24, Math.max(0.62 * (b - t), 1.14 * (r - l)));
    const dx = (r + l - side) / 2,
      dy = t + 0.17 * (b - t) - side / 2;
    const scale = width / side;
    const x = (v) => (v - dx) * scale,
      y = (v) => (v - dy) * scale;
    const ctx = canvas.getContext("2d", { alpha: false });
    ctx.fillStyle = "#070e17";
    ctx.fillRect(0, 0, width, height);
    ctx.imageSmoothingEnabled = false;
    ctx.drawImage(
      ref.canvas,
      geom.x,
      geom.y,
      geom.width,
      geom.height,
      x(area[0]),
      y(area[1]),
      (area[2] - area[0]) * scale,
      (area[3] - area[1]) * scale,
    );
    pair.forEach((hit, cls) => {
      if (!hit) return;
      const [a, h, c, d] = hit[1];
      box(ctx, [x(a), y(h), x(c), y(d)], ink[cls], 4, 22);
    });
    const visible = Math.max(0, Math.min(area[3], b) - Math.max(area[1], t));
    return {
      height: Math.round((visible * geom.height) / (area[3] - area[1])),
      clipped: visible < b - t,
      side: geom.side,
    };
  }
  return { stage, closeup };
})();
