// Canvas layout is independent of the input grid. The anonymous skeleton
// display never draws a source pixel, including in the overview thumbnail.
((root) => {
  "use strict";
  const edges = [
    [5, 6],
    [5, 7],
    [7, 9],
    [6, 8],
    [8, 10],
    [5, 11],
    [6, 12],
    [11, 12],
    [11, 13],
    [13, 15],
    [12, 14],
    [14, 16],
  ];
  const G = root.CameraGeometry;
  const clamp = (x, l, h) => Math.max(l, Math.min(h, x));
  const ink = "#071321",
    mint = "#62ffd1",
    sky = "#7bcfff",
    amber = "#ffc074",
    muted = "#c5cfdf";
  function fit(w, h, width, height) {
    const scale = Math.min(width / w, height / h);
    return {
      x: (width - w * scale) / 2,
      y: (height - h * scale) / 2,
      w: w * scale,
      h: h * scale,
      scale,
    };
  }
  function plot(ctx, w, h) {
    ctx.fillStyle = ink;
    ctx.fillRect(0, 0, w, h);
    ctx.strokeStyle = "#153044";
    ctx.lineWidth = 1;
    const pitch = w / 20;
    ctx.beginPath();
    for (let y = (h / 2) % pitch; y < h; y += pitch) {
      ctx.moveTo(0, y);
      ctx.lineTo(w, y);
    }
    for (let x = 0; x < w; x += pitch) {
      ctx.moveTo(x, 0);
      ctx.lineTo(x, h);
    }
    ctx.stroke();
  }
  function outline(ctx, x, y, w, h, color, lw) {
    ctx.lineWidth = lw;
    ctx.strokeStyle = color;
    const n = Math.min(14, Math.min(w, h) * 0.28);
    ctx.beginPath();
    for (const [left, top] of [
      [0, 0],
      [1, 0],
      [1, 1],
      [0, 1],
    ]) {
      const i = x + w * left,
        j = y + h * top;
      ctx.moveTo(i + (left ? -n : n), j);
      ctx.lineTo(i, j);
      ctx.lineTo(i, j + (top ? -n : n));
    }
    ctx.stroke();
  }
  function shade(ctx, f, x, y, w, h) {
    ctx.fillStyle = "#06111e9c";
    ctx.beginPath();
    ctx.rect(f.x, f.y, f.w, f.h);
    ctx.rect(x, y, w, h);
    ctx.fill("evenodd");
  }
  function overview(canvas, shot, view, skeleton, grid) {
    const ctx = canvas.getContext("2d"),
      W = canvas.width,
      H = canvas.height;
    ctx.fillStyle = ink;
    ctx.fillRect(0, 0, W, H);
    if (!shot) return;
    const f = fit(shot.width, shot.height, W, H);
    if (!skeleton) ctx.drawImage(shot, f.x, f.y, f.w, f.h);
    else plot(ctx, W, H);
    const locate = ([x, y, w, h]) => [
      f.x + x * f.scale,
      f.y + y * f.scale,
      w * f.scale,
      h * f.scale,
    ];
    const areas =
      grid === "full" ? [view] : G.grid(shot.width, shot.height, grid).slice(1);
    if (grid === "full" && view[2] !== shot.width)
      shade(ctx, f, ...locate(view));
    for (const area of areas) {
      const [x, y, w, h] = locate(area);
      ctx.strokeStyle = mint;
      ctx.lineWidth = 3;
      ctx.strokeRect(x + 2, y + 2, w - 4, h - 4);
      outline(ctx, x + 3, y + 3, w - 6, h - 6, "white", 5);
      if (grid === "full") {
        const u = x + w / 2,
          v = y + h / 2;
        ctx.lineWidth = 3;
        ctx.strokeStyle = "#071521";
        ctx.beginPath();
        ctx.moveTo(u - 10, v);
        ctx.lineTo(u + 10, v);
        ctx.moveTo(u, v - 10);
        ctx.lineTo(u, v + 10);
        ctx.stroke();
        ctx.strokeStyle = mint;
        ctx.lineWidth = 1.5;
        ctx.stroke();
      }
    }
  }
  function coordinates(canvas, shot, e) {
    const r = canvas.getBoundingClientRect();
    const f = fit(shot.width, shot.height, r.width, r.height);
    return [
      clamp((e.clientX - r.left - f.x) / f.w, 0, 1),
      clamp((e.clientY - r.top - f.y) / f.h, 0, 1),
    ];
  }
  const number = (v) => (Number.isFinite(v) ? v.toFixed(2) : "—");
  function tag(b, word) {
    const id = b.id ? "#" + b.id : "";
    if (b.support !== undefined)
      return [id, b.support + "/4"].filter(Boolean).join(" ");
    const label =
      b.state === "hold"
        ? word("badgeHold")
        : b.state === "fall"
          ? word("badgeFall")
          : b.instant === "flat"
            ? word("badgeFlat")
            : id
              ? ""
              : word(b.label);
    return [id, label, number(b.p)].filter(Boolean).join(" ");
  }
  function overlay(ctx, rows, g, bounds, theme, word) {
    const { X, Y, scale, font, only } = g;
    const [l, t, r, d] = bounds;
    const line = Math.max(1.7, font * 0.12);
    const labels = [];
    const positions = [];
    ctx.lineJoin = "round";
    ctx.lineCap = "round";
    ctx.font = "650 " + font + "px system-ui,sans-serif";
    const valid = (p) => p && p[2] >= 0.3 && p.every(Number.isFinite);
    for (const a of rows) {
      const x = X(a.x),
        y = Y(a.y),
        x2 = X(a.r),
        y2 = Y(a.d),
        w = x2 - x,
        h = y2 - y;
      if (w <= 0 || h <= 0 || x >= r || x2 <= l || y2 <= t || y >= d) continue;
      const alert =
        a.state === "fall" || ["NO HELMET", "FLAME", "SMOKE"].includes(a.label);
      const color = a.extra
        ? sky
        : alert
          ? amber
          : a.state === "hold"
            ? muted
            : theme;
      if (!only) {
        ctx.strokeStyle = "#051426b0";
        ctx.lineWidth = line + 2;
        if (a.extra || a.state === "hold")
          ctx.setLineDash([2 * line, 2 * line]);
        ctx.strokeRect(x, y, w, h);
        ctx.strokeStyle = color;
        ctx.lineWidth = line;
        ctx.strokeRect(x, y, w, h);
        ctx.setLineDash([]);
        if (!a.extra && a.state !== "hold")
          outline(ctx, x, y, w, h, color, line * 1.45);
      }
      if (a.trail?.length > 1) {
        ctx.lineWidth = line;
        for (let k = 1; k < a.trail.length; k++) {
          const u = a.trail[k - 1],
            v = a.trail[k];
          if (Math.hypot(v[0] - u[0], v[1] - u[1]) * scale > Math.max(w, h))
            continue;
          ctx.strokeStyle = color;
          ctx.globalAlpha = (k / a.trail.length) * 0.75;
          ctx.beginPath();
          ctx.moveTo(X(u[0]), Y(u[1]));
          ctx.lineTo(X(v[0]), Y(v[1]));
          ctx.stroke();
        }
        ctx.globalAlpha = 1;
      }
      if (a.points) {
        const points = a.points;
        ctx.beginPath();
        for (const [i, j] of edges) {
          const u = points[i],
            v = points[j];
          if (valid(u) && valid(v)) {
            ctx.moveTo(X(u[0]), Y(u[1]));
            ctx.lineTo(X(v[0]), Y(v[1]));
          }
        }
        ctx.lineWidth = line + 2;
        ctx.strokeStyle = "#071321a8";
        ctx.stroke();
        ctx.lineWidth = line * (only ? 1.4 : 1);
        ctx.strokeStyle = color;
        ctx.stroke();
        for (const p of points.slice(5))
          if (valid(p)) {
            ctx.fillStyle = "#ffffff";
            ctx.strokeStyle = ink;
            ctx.lineWidth = 0.9;
            ctx.beginPath();
            ctx.arc(
              X(p[0]),
              Y(p[1]),
              clamp(w * 0.052, 1.5, line * 1.5),
              0,
              Math.PI * 2,
            );
            ctx.fill();
            ctx.stroke();
          }
      }
      if (labels.length < 22 && x + w / 2 >= l && x + w / 2 < r) {
        labels.push({ text: tag(a, word), x, y, w, h, color, id: a.id });
      }
    }
    for (const { text, x, y, w, h, color, id } of labels) {
      let caption = text;
      const total = font * 1.45;
      let len = ctx.measureText(caption).width + font * 0.75;
      if ((len > r - l - 6 || (w < font * 1.5 && rows.length > 5)) && id) {
        caption = "#" + id;
        len = ctx.measureText(caption).width + font * 0.65;
      }
      if (len > r - l - 6) continue;
      const left = clamp(x + w / 2 - len / 2, l + 2, r - len - 2);
      let top;
      for (const pos of [y - total - 3, y + h + 3, y + 2]) {
        if (pos < t + 2 || pos + total > d - 2) continue;
        if (
          !positions.some(
            (p) =>
              pos < p.b + 3 &&
              pos + total + 3 > p.y &&
              left < p.r + 3 &&
              left + len + 3 > p.x,
          )
        ) {
          top = pos;
          break;
        }
      }
      if (top === undefined) continue;
      positions.push({ x: left, y: top, r: left + len, b: top + total });
      ctx.fillStyle = color;
      ctx.beginPath();
      ctx.roundRect(left, top, len, total, font * 0.25);
      ctx.fill();
      ctx.fillStyle = ink;
      ctx.textBaseline = "middle";
      ctx.fillText(caption, left + font * 0.32, top + total * 0.51);
    }
  }
  // Use the same completed capture twice, never two fresh video reads.
  function render(
    canvas,
    shot,
    view,
    result,
    config,
    word,
    side,
    divider,
    layout,
  ) {
    const across = layout === "across",
      stack = layout === "stack";
    const width = across ? 1920 : 960,
      height = stack ? 1080 : 540;
    if (canvas.width !== width) canvas.width = width;
    if (canvas.height !== height) canvas.height = height;
    const ctx = canvas.getContext("2d");
    const cssWidth = canvas.clientWidth / (across ? 2 : 1);
    if (!across && !stack)
      return pane(
        ctx,
        shot,
        view,
        result,
        config,
        word,
        side,
        divider,
        cssWidth,
      );
    pane(ctx, shot, view, result, config, word, "a", divider, cssWidth);
    ctx.save();
    ctx.translate(across ? 960 : 0, stack ? 540 : 0);
    pane(ctx, shot, view, result, config, word, "b", divider, cssWidth);
    ctx.restore();
    ctx.fillStyle = "#071321";
    if (across) ctx.fillRect(957, 0, 6, 540);
    else ctx.fillRect(0, 537, 960, 6);
  }
  function pane(
    ctx,
    shot,
    view,
    result,
    config,
    word,
    side,
    divider,
    cssWidth,
  ) {
    const W = 960,
      H = 540;
    const only = config.paint === "skeleton";
    ctx.fillStyle = ink;
    ctx.fillRect(0, 0, W, H);
    if (!shot) return;
    const [x, y, w, h] = view;
    const f = fit(w, h, W, H),
      X = (a) => f.x + (a - x) * f.scale,
      Y = (b) => f.y + (b - y) * f.scale;
    if (only) plot(ctx, W, H);
    else ctx.drawImage(shot, x, y, w, h, f.x, f.y, f.w, f.h);
    if (!result || config.paint === "raw") return;
    const font = clamp((W / Math.max(310, cssWidth)) * 12.5, 18, 32);
    const n = result.rows.length;
    if (result.area) {
      const [l, t, r, d] = result.area;
      ctx.save();
      ctx.strokeStyle = "#ffffffb8";
      ctx.lineWidth = 1.5;
      ctx.setLineDash([6, 7]);
      ctx.strokeRect(X(l), Y(t), X(r) - X(l), Y(d) - Y(t));
      ctx.restore();
    }
    result.rows.forEach((row, i) => {
      if (n === 2 && ((side === "a" && i === 1) || (side === "b" && i === 0)))
        return;
      const split = n === 2 && side === "split";
      const l = Math.max(f.x, split && i === 1 ? (W * divider) / 100 : 0);
      const r = Math.min(f.x + f.w, split && i === 0 ? (W * divider) / 100 : W);
      if (r <= l) return;
      ctx.save();
      ctx.beginPath();
      ctx.rect(l, f.y, r - l, f.h);
      ctx.clip();
      overlay(
        ctx,
        row.boxes,
        { only, X, Y, font, scale: f.scale },
        [l, f.y, r, f.y + f.h],
        i === 0 ? mint : sky,
        word,
      );
      ctx.restore();
    });
  }
  root.CameraDraw = { render, overview, coordinates };
})(globalThis);
