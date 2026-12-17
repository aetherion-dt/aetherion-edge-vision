// The same decoded snapshot always supplies both views. Zoom changes only the drawing.
window.PlumePaint = (() => {
  "use strict";
  const C = PlumeCore;
  const colours = ["#65f6cc", "#ffd275"];
  function frame(video) {
    const w = video.videoWidth,
      h = video.videoHeight;
    C.check(
      w > 0 &&
        h > 0 &&
        w * h <= 16777216 &&
        w <= 8192 &&
        h <= 8192 &&
        video.readyState >= 2,
    );
    const canvas = document.createElement("canvas");
    canvas.width = w;
    canvas.height = h;
    canvas
      .getContext("2d", { alpha: false, willReadFrequently: true })
      .drawImage(video, 0, 0);
    return canvas;
  }
  function video() {
    const v = document.createElement("video");
    v.muted = true;
    v.playsInline = true;
    v.preload = "auto";
    return v;
  }
  function event(v, name, signal, ms = 15000) {
    return new Promise((resolve, reject) => {
      const clear = () => {
        v.removeEventListener(name, ok);
        v.removeEventListener("error", bad);
        signal.removeEventListener("abort", bad);
        clearTimeout(timer);
      };
      const ok = () => {
        clear();
        resolve();
      };
      const bad = () => {
        clear();
        reject(Error("Unavailable media"));
      };
      const timer = setTimeout(bad, ms);
      signal.addEventListener("abort", bad, { once: true });
      v.addEventListener("error", bad, { once: true });
      v.addEventListener(name, ok, { once: true });
      if (signal.aborted || v.error) bad();
    });
  }
  // Drain the initial presentation before seeking. A browser can coalesce
  // the initial frame with a seek and only report a callback for time zero.
  function first(v, signal) {
    return new Promise((resolve, reject) => {
      let id = null;
      const timer = setTimeout(fail, 12000);
      function finish(ok) {
        clearTimeout(timer);
        if (id !== null) v.cancelVideoFrameCallback?.(id);
        signal.removeEventListener("abort", fail);
        v.removeEventListener("error", fail);
        if (ok) resolve();
        else reject(Error("No initial video frame"));
      }
      function fail() {
        finish(false);
      }
      if (signal.aborted || !v.requestVideoFrameCallback) return fail();
      signal.addEventListener("abort", fail, { once: true });
      v.addEventListener("error", fail, { once: true });
      id = v.requestVideoFrameCallback(() => finish(true));
    });
  }
  // seeked may precede the composited image on WebKit. A reference can
  // only be shown after the requested 20 fps source frame has arrived.
  function seek(v, t, signal, reference = null) {
    const exact = reference !== null;
    const matches = () =>
      !v.seeking && v.readyState >= 2 && Math.abs(v.currentTime - t) < 0.002;
    if (matches() && (!exact || agreed.get(v) === reference))
      return Promise.resolve();
    return new Promise((resolve, reject) => {
      let id = null,
        shown = false,
        sought = false;
      const finish = (ok) => {
        clearTimeout(timer);
        if (id !== null) v.cancelVideoFrameCallback?.(id);
        v.removeEventListener("seeked", arrived);
        v.removeEventListener("loadeddata", settle);
        v.removeEventListener("canplay", settle);
        v.removeEventListener("error", fail);
        signal.removeEventListener("abort", fail);
        if (ok) {
          if (exact) agreed.set(v, reference);
          resolve();
        } else reject(Error("No matching video frame"));
      };
      const timer = setTimeout(() => finish(false), 12000);
      const fail = () => finish(false);
      function settle() {
        if (shown && sought && !signal.aborted && !v.error && matches())
          finish(true);
      }
      function arrived() {
        sought = true;
        settle();
      }
      function onFrame(_, info) {
        id = null;
        if (signal.aborted || v.error) return fail();
        if (
          exact &&
          (!Number.isFinite(info.mediaTime) ||
            Math.abs(info.mediaTime - reference) > 0.002)
        ) {
          id = v.requestVideoFrameCallback(onFrame);
          return;
        }
        shown = true;
        settle();
      }
      if (signal.aborted || v.error || (exact && !v.requestVideoFrameCallback))
        return fail();
      agreed.delete(v);
      signal.addEventListener("abort", fail, { once: true });
      v.addEventListener("error", fail, { once: true });
      v.addEventListener("seeked", arrived);
      v.addEventListener("loadeddata", settle);
      v.addEventListener("canplay", settle);
      try {
        if (v.requestVideoFrameCallback)
          id = v.requestVideoFrameCallback(onFrame);
        else shown = true;
        v.currentTime = t;
      } catch {
        fail();
      }
    });
  }
  const agreed = new WeakMap();
  function layout(canvas, image, s) {
    const W = image.width,
      H = image.height;
    const sw = W / s.zoom,
      sh = H / s.zoom;
    const sx = C.clamp(s.x * W - sw / 2, 0, W - sw),
      sy = C.clamp(s.y * H - sh / 2, 0, H - sh);
    // Letterbox portrait media. Use one display transform for image and overlay.
    const scale = Math.min(canvas.width / sw, canvas.height / sh);
    const dx = (canvas.width - sw * scale) / 2,
      dy = (canvas.height - sh * scale) / 2;
    return { sx, sy, sw, sh, dx, dy, scale };
  }
  function point(canvas, image, s, ev) {
    const r = canvas.getBoundingClientRect();
    const u = ((ev.clientX - r.left) * canvas.width) / r.width;
    const v = ((ev.clientY - r.top) * canvas.height) / r.height;
    const { sx, sy, sw, sh, dx, dy, scale } = layout(canvas, image, s);
    if (u < dx || u > dx + sw * scale || v < dy || v > dy + sh * scale) return;
    s.x = (sx + (u - dx) / scale) / image.width;
    s.y = (sy + (v - dy) / scale) / image.height;
    if (s.zoom === 1) s.zoom = 2;
  }
  function draw(canvas, image, record, index, s) {
    const ctx = canvas.getContext("2d", { alpha: false });
    ctx.fillStyle = "#0a1424";
    ctx.fillRect(0, 0, canvas.width, canvas.height);
    if (!image) return;
    const { sx, sy, sw, sh, dx, dy, scale } = layout(canvas, image, s);
    ctx.drawImage(image, sx, sy, sw, sh, dx, dy, sw * scale, sh * scale);
    if (!record || record.length < 5 || record[0] < s.cut || !s.overlay) return;
    let [, l, t, r, b] = record;
    if (l >= sx + sw || r <= sx || t >= sy + sh || b <= sy) return;
    const x = dx + (l - sx) * scale,
      y = dy + (t - sy) * scale;
    const w = (r - l) * scale,
      h = (b - t) * scale;
    ctx.save();
    ctx.beginPath();
    ctx.rect(dx, dy, sw * scale, sh * scale);
    ctx.clip();
    const scaleUI = C.clamp(418 / Math.max(1, canvas.clientWidth), 1, 2.25);
    const border = Math.min(scaleUI, 1.8);
    ctx.strokeStyle = "#03151fd9";
    ctx.lineWidth = 9 * border;
    ctx.strokeRect(x, y, w, h);
    ctx.strokeStyle = colours[index];
    ctx.lineWidth = 4 * border;
    ctx.strokeRect(x, y, w, h);
    const corner = Math.min(26, w / 2, h / 2);
    ctx.lineWidth = 8 * border;
    for (const [xx, m] of [
      [x, 1],
      [x + w, -1],
    ])
      for (const [yy, n] of [
        [y, 1],
        [y + h, -1],
      ]) {
        ctx.beginPath();
        ctx.moveTo(xx + m * corner, yy);
        ctx.lineTo(xx, yy);
        ctx.lineTo(xx, yy + n * corner);
        ctx.stroke();
      }
    ctx.restore();
    // A high-contrast tag sits outside the box wherever there is room.
    const value = (record[0] / 10000).toFixed(4);
    ctx.save();
    ctx.scale(scaleUI, scaleUI);
    ctx.font = "bold 28px system-ui";
    const width = Math.ceil(ctx.measureText(value).width) + 26;
    const labelX = C.clamp(x / scaleUI, 6, canvas.width / scaleUI - width - 6);
    const labelY = C.clamp(
      y / scaleUI >= 51 ? y / scaleUI - 48 : (y + h) / scaleUI + 6,
      6,
      canvas.height / scaleUI - 47,
    );
    ctx.fillStyle = colours[index];
    ctx.beginPath();
    ctx.roundRect(labelX, labelY, width, 41, 6);
    ctx.fill();
    ctx.fillStyle = "#091b25";
    ctx.fillText(value, labelX + 13, labelY + 31);
    ctx.restore();
  }
  function wave(node, stats, cut, index, active = -1, compact = false) {
    const n = stats.row.length;
    const height = compact ? 20 : 44;
    const step = 1000 / Math.max(1, n);
    const y = (v) => Math.round(height - 5 - ((height - 9) * v) / 10000);
    const bars = stats.row
      .map((v, i) => {
        const x = (i + 0.5) * step;
        const top = y(v);
        if (v === -1)
          return `<path d="M${x - 1.8} 2l3.6 ${height - 4}" stroke="currentColor" stroke-width="2"/>`;
        return `<rect x="${i * step + 0.065 * step}" y="${top}" width="${step * 0.87}" height="${Math.max(1, height - top - 4)}" fill="var(--data)" opacity="${v >= cut ? 0.86 : 0.26}"/>`;
      })
      .join("");
    const marks = Array.from(stats.marks)
      .map((v, i) =>
        v === 2
          ? `<ellipse cx="${(i + 0.5) * step}" cy="2.5" rx="${Math.min(step * 0.32, 4)}" ry="2.3" fill="var(--data)"/>`
          : "",
      )
      .join("");
    node.dataset.side = index ? "B" : "A";
    node.innerHTML = `<svg aria-hidden="true" viewBox="0 0 1000 ${height}" preserveAspectRatio="none">${bars}<path d="M0 ${y(cut)}H1000" stroke="currentColor" stroke-width="1.3" stroke-dasharray="6 5" opacity=".7" vector-effect="non-scaling-stroke"/>${marks}</svg>`;
    if (active >= 0) {
      const marker = document.createElement("i");
      marker.style.left = ((active + 0.5) * 100) / n + "%";
      node.append(marker);
    }
  }
  return { first, frame, video, event, seek, layout, point, draw, wave };
})();
