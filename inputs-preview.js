// A single seek serves both sides. Store just this public frame in memory.
// Model assets are requested only on an explicit user action.
window.inputPreview = (() => {
  const { clamp, normalize } = window.inputBoxes;
  let video,
    worker,
    timeout,
    expiry,
    frame,
    identity,
    request,
    serial = 0;
  function stop() {
    request = null;
    clearTimeout(timeout);
    worker?.terminate();
    worker = null;
  }
  function release() {
    stop();
    ++serial;
    identity = frame = null;
    clearTimeout(expiry);
    if (!video) return;
    video.onloadedmetadata = video.onseeked = video.onerror = null;
    video.removeAttribute("src");
    video.load();
    video = null;
  }
  window.addEventListener("pagehide", release);
  function seek(clip, tick, done) {
    const id = clip + "-" + tick;
    if (identity === id && frame) {
      done(frame);
      return;
    }
    release();
    const job = serial;
    const v = document.createElement("video");
    video = v;
    v.preload = "auto";
    v.muted = true;
    v.playsInline = true;
    function finish(still) {
      if (job !== serial) return;
      release();
      if (still) {
        identity = id;
        frame = still;
      }
      done(still);
    }
    expiry = setTimeout(() => finish(null), 18000);
    v.onerror = () => finish(null);
    v.onloadedmetadata = () => {
      if (
        v.duration <= (tick + 1) / 20 ||
        v.videoWidth !== 960 ||
        v.videoHeight !== 540
      )
        return finish(null);
      v.currentTime = (tick + 0.5) / 20;
    };
    v.onseeked = () => {
      if (v.seeking || job !== serial) return;
      if (Math.floor(v.currentTime * 20) !== tick || v.readyState < 2)
        return finish(null);
      let still;
      try {
        // The media time points inside a frame. Check the actual presentation
        // timestamp separately where WebCodecs exposes it.
        let timestamp = null;
        if (typeof VideoFrame === "function") {
          let decoded;
          try {
            decoded = new VideoFrame(v);
            timestamp = decoded.timestamp;
          } catch {
            /* The canvas path also works without WebCodecs. */
          } finally {
            decoded?.close();
          }
        }
        if (timestamp !== null && Math.abs(timestamp - tick * 50000) > 1)
          return finish(null);
        still = document.createElement("canvas");
        if (timestamp !== null) still.dataset.pts = String(timestamp);
        still.width = 960;
        still.height = 540;
        still.getContext("2d", { willReadFrequently: true }).drawImage(v, 0, 0);
      } catch {
        return finish(null);
      }
      finish(still);
    };
    v.src = "media/" + clip + ".mp4";
  }
  async function run(model, task, aperture, done) {
    stop();
    const token = {};
    let pixels;
    request = token;
    const finish = (result) => {
      if (request !== token) return;
      stop();
      done(result);
    };
    try {
      if (!frame) throw Error();
      timeout = setTimeout(() => finish(null), 90000);
      pixels = await createImageBitmap(frame);
      if (request !== token) {
        pixels.close();
        return;
      }
      worker = new Worker("dispatch-worker.js");
      worker.onerror = worker.onmessageerror = () => finish(null);
      worker.onmessage = ({ data }) => {
        if (
          data.error ||
          data.provider !== "WASM" ||
          !Array.isArray(data.boxes) ||
          !Number.isFinite(data.ms)
        )
          return finish(null);
        let boxes;
        try {
          boxes = normalize(data.boxes, aperture, task);
        } catch {
          return finish(null);
        }
        finish({ boxes, ms: data.ms });
      };
      worker.postMessage(
        { key: model + task, frame: pixels, paired: "transformer", gpu: false },
        [pixels],
      );
    } catch {
      pixels?.close();
      finish(null);
    }
  }
  function entries({ a, b, pairs, leftOnly, rightOnly }) {
    return [
      ...pairs.map(([i, j, iou], n) => ({
        id: "P" + (n + 1),
        a: a.get(i),
        b: b.get(j),
        iou,
      })),
      ...leftOnly.map((i, n) => ({ id: "A" + (n + 1), a: a.get(i) })),
      ...rightOnly.map((i, n) => ({ id: "B" + (n + 1), b: b.get(i) })),
    ];
  }
  // Always zoom around the union of corresponding boxes, including on
  // the side with no match. No coordinates are fed back to a detector.
  function view([x, y, w, h], focus, center) {
    let magnification = center ? 2 : 1,
      cx = x + w * 0.5,
      cy = y + h * 0.5;
    if (focus) {
      const boxes = [focus.a, focus.b].filter(Boolean);
      const l = x + w * Math.min(...boxes.map((v) => v[1])),
        r = x + w * Math.max(...boxes.map((v) => v[3]));
      const t = y + h * Math.min(...boxes.map((v) => v[2])),
        b = y + h * Math.max(...boxes.map((v) => v[4]));
      cx = (l + r) / 2;
      cy = (t + b) / 2;
      magnification = clamp(
        0.56 / Math.max((r - l) / 960, (b - t) / 540),
        magnification,
        6,
      );
    }
    const width = 960 / magnification,
      height = 540 / magnification;
    return [
      clamp(cx - width / 2, 0, 960 - width),
      clamp(cy - height / 2, 0, 540 - height),
      width,
      height,
    ];
  }
  function draw(canvas, side, area, rows, focus, center) {
    if (!frame || !canvas) return;
    const [x, y, w, h] = area;
    const [sx, sy, sw, sh] = view(area, focus, center);
    const multiplier = 960 / sw;
    const ctx = canvas.getContext("2d");
    ctx.drawImage(frame, sx, sy, sw, sh, 0, 0, 960, 540);
    const X = (v) => multiplier * (x + v * w - sx),
      Y = (v) => multiplier * (y + v * h - sy);
    if (center) {
      ctx.fillStyle = "rgba(5,12,23,.66)";
      ctx.beginPath();
      ctx.rect(0, 0, 960, 540);
      ctx.rect(X(0.25), Y(0.25), (w * multiplier) / 2, (h * multiplier) / 2);
      ctx.fill("evenodd");
    }
    const color = side === "a" ? "#65ffdd" : "#ffcc78";
    const order = focus ? [...rows.filter((v) => v !== focus), focus] : rows;
    ctx.lineJoin = "round";
    ctx.font = "bold 19px system-ui, sans-serif";
    for (const row of order) {
      const box = row[side];
      if (!box) continue;
      const [, l, t, r, b] = box;
      const rect = [X(l), Y(t), X(r) - X(l), Y(b) - Y(t)];
      const [left, top, width, height] = rect;
      if (left + width < 0 || top + height < 0 || left >= 960 || top >= 540)
        continue;
      ctx.save();
      const muted = focus && row !== focus;
      if (muted) ctx.globalAlpha = 0.33;
      const weight = focus === row ? 5 : 3;
      ctx.setLineDash(row.iou == null ? [10, 6] : []);
      ctx.lineWidth = weight + 2;
      ctx.strokeStyle = "rgba(0,11,22,.9)";
      ctx.strokeRect(...rect);
      ctx.lineWidth = weight;
      ctx.strokeStyle = color;
      ctx.strokeRect(...rect);
      if (!muted) {
        const text = focus
          ? row.id + "  " + Math.round(box[5] * 100) + "%"
          : row.id;
        const tw = Math.ceil(ctx.measureText(text).width) + 13;
        const tx = clamp(left - 1, 0, 960 - tw),
          ty = clamp(top < 28 ? Math.max(0, top) + 2 : top - 26, 0, 514);
        ctx.fillStyle = color;
        ctx.fillRect(tx, ty, tw, 26);
        ctx.fillStyle = "#04142a";
        ctx.fillText(text, tx + 6, ty + 20);
      }
      ctx.restore();
    }
  }
  return { stop, seek, release, run, entries, draw };
})();
