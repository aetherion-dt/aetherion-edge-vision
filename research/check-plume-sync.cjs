// Confirm the pixels under the overlays, not just the time on the scrubber.
// Only the eight shipped, SHA-256-pinned examples. No camera, uploads or stored frames.
"use strict";
const assert = require("node:assert/strict"),
  fs = require("node:fs"),
  path = require("node:path");
const { createHash } = require("node:crypto");
const { spawn } = require("node:child_process");
const { chromium, webkit } = require("playwright-core");
const C = require("../plume-core.js");
const media = require("../outputs/plume-scenes.json"),
  assets = require("../outputs/plume-assets.json");
const root = path.resolve(__dirname, ".."),
  base = new URL(process.argv[2] || "http://127.0.0.1:8787/");
assert(
  base.protocol === "http:" &&
    base.hostname === "127.0.0.1" &&
    base.pathname === "/" &&
    !base.search &&
    !base.hash &&
    !base.username &&
    !base.password,
);
const sha = (f) =>
  createHash("sha256").update(fs.readFileSync(f)).digest("hex");
assert.equal(sha(path.join(root, "outputs/plume-scenes.json")), C.examples);
assert.equal(sha(path.join(root, "outputs/plume-assets.json")), C.manifest);
function shrink(raw, channels) {
  const scaled = new Uint8Array(96 * 54 * 3);
  for (let j = 0; j < 96 * 54; j++) {
    const x = (j % 96) * 10,
      y = Math.floor(j / 96) * 10;
    let red = 0,
      green = 0,
      blue = 0;
    for (let t = 0; t < 10; t++) {
      const offset = ((y + t) * 960 + x) * channels;
      for (let u = offset; u < offset + 10 * channels; u += channels) {
        red += raw[u];
        green += raw[u + 1];
        blue += raw[u + 2];
      }
    }
    scaled[3 * j] = Math.round(red / 100);
    scaled[3 * j + 1] = Math.round(green / 100);
    scaled[3 * j + 2] = Math.round(blue / 100);
  }
  return scaled;
}
// Edge direction is less sensitive than absolute RGB to decoder colour matrices.
function edges(block) {
  assert.equal(block.length, 96 * 54 * 3);
  const out = new Float32Array((95 * 54 + 96 * 53) * 3);
  let k = 0,
    norm = 0;
  for (let i = 0; i < block.length; i++)
    for (const delta of [3, 288]) {
      if (i + delta >= block.length || (delta === 3 && i % 288 >= 285))
        continue;
      const v = block[i + delta] - block[i];
      out[k++] = v;
      norm += v * v;
    }
  assert(k === out.length && norm > 0);
  norm = Math.sqrt(norm);
  for (let i = 0; i < k; i++) out[i] /= norm;
  return out;
}
async function reference(key, meta) {
  assert(/^[a-z]+$/.test(key));
  const file = path.join(root, "media", key + ".mp4");
  assert.equal(sha(file), meta.sha256);
  const p = spawn(
    "ffmpeg",
    [
      "-hide_banner",
      "-v",
      "error",
      "-nostdin",
      "-i",
      file,
      "-pix_fmt",
      "rgb24",
      "-fps_mode",
      "passthrough",
      "-f",
      "rawvideo",
      "-",
    ],
    { stdio: ["ignore", "pipe", "inherit"] },
  );
  const exit = new Promise((resolve) => {
    p.once("error", () => resolve(-1));
    p.once("close", resolve);
  });
  const raw = Buffer.alloc(960 * 540 * 3),
    frames = [];
  let used = 0;
  try {
    for await (const part of p.stdout) {
      for (let j = 0; j < part.length;) {
        const size = Math.min(raw.length - used, part.length - j);
        part.copy(raw, used, j, j + size);
        used += size;
        j += size;
        if (used === raw.length) {
          assert(frames.length < meta.frames);
          frames.push(edges(shrink(raw, 3)));
          used = 0;
        }
      }
    }
    assert.equal(await exit, 0);
    assert.equal(used, 0);
    assert.equal(frames.length, meta.frames);
    return frames;
  } finally {
    if (p.exitCode === null) p.kill();
  }
}
function instrument() {
  // Observe the actual source passed to drawImage, before boxes or resize.
  const seen = new WeakMap(),
    vproto = HTMLVideoElement.prototype,
    callback = vproto.requestVideoFrameCallback;
  const proto = CanvasRenderingContext2D.prototype,
    draw = proto.drawImage;
  window.tracePixels = { count: 0 };
  vproto.requestVideoFrameCallback = function (notify) {
    return callback.call(this, (now, m) => {
      seen.set(this, m.mediaTime);
      notify(now, m);
    });
  };
  proto.drawImage = function (image, ...args) {
    const result = draw.call(this, image, ...args);
    if (image instanceof HTMLVideoElement) {
      const t = window.tracePixels;
      t.count++;
      t.canvas = this.canvas;
      t.pts = seen.get(image);
    }
    return result;
  };
}
async function readClip({ key, meta, tasks }) {
  const get = (name) => document.getElementById("pl" + name);
  const read = [];
  const next = () => new Promise((resolve) => requestAnimationFrame(resolve));
  for (let tick = 0; tick < meta.frames / 4; tick++) {
    const before = tracePixels.count,
      start = performance.now();
    get("Seek").value = String(tick);
    get("Seek").dispatchEvent(new Event("input", { bubbles: true }));
    while (
      tracePixels.count === before ||
      !get("Frame").textContent.includes("frame " + 4 * tick + " ")
    ) {
      if (performance.now() - start > 6000)
        throw Error("No fresh frame for " + key + " at tick " + tick);
      await next();
    }
    if (
      !get("AShade").hidden ||
      !get("BShade").hidden ||
      get("Scene").value !== key
    )
      throw Error("Frame not visible");
    const current = tracePixels.canvas;
    const raw = current.getContext("2d").getImageData(0, 0, 960, 540);
    const rgb = window.shrink(raw.data, 4);
    const scores = [];
    for (const [task, spec] of Object.entries(tasks)) {
      document.querySelector("[data-task=" + task + "]").click();
      for (const [i, model] of spec.methods.entries()) {
        const side = i % 2 ? "B" : "A";
        const selector = get(side + "Select");
        selector.value = model;
        selector.dispatchEvent(new Event("change", { bubbles: true }));
        scores.push([
          model,
          task,
          get(side + "Result").querySelector("b").textContent,
        ]);
      }
    }
    read.push({
      time: tracePixels.pts,
      rgb: btoa(String.fromCharCode(...rgb)),
      scores,
    });
  }
  return read;
}
function distance(a, b) {
  let d = 0;
  for (let i = 0; i < a.length; i++) d += (a[i] - b[i]) ** 2;
  return Math.sqrt(d);
}
async function run(b) {
  const p = await b.newPage({
    viewport: { width: 1300, height: 1020 },
    locale: "en-US",
    reducedMotion: "reduce",
    serviceWorkers: "block",
  });
  const errors = [];
  p.on("pageerror", (e) => errors.push(e.message));
  await p.route("**/*", async (r) => {
    const req = r.request(),
      u = new URL(req.url());
    if (["blob:", "data:"].includes(u.protocol)) return r.continue();
    if (
      u.origin !== base.origin ||
      req.method() !== "GET" ||
      req.postData() !== null ||
      /\.(?:onnx|wasm|pt)$/.test(u.pathname)
    ) {
      errors.push("unexpected request");
      return r.abort();
    }
    return r.continue();
  });
  await p.addInitScript(instrument);
  await p.addInitScript({ content: "window.shrink=" + shrink.toString() });
  let scores = 0,
    checks = 0,
    closer = 0;
  const exceptions = [];
  for (const key of assets.scenes) {
    const meta = media.clips[key];
    // A cold load of frame zero must show the requested frame, even if the
    // decoder coalesces presentations within one frame.
    await p.goto(
      new URL("plume.html?lang=en&view=scene&clip=" + key + "&tick=0", base)
        .href,
    );
    await p.waitForFunction(
      () =>
        document.getElementById("plAShade")?.hidden &&
        window.tracePixels?.count > 0,
    );
    const initial = await p.evaluate(() => ({
      count: window.tracePixels.count,
      time: window.tracePixels.pts,
      frame: document.getElementById("plFrame").textContent,
    }));
    assert.equal(initial.count, 1, "An intermediate frame was drawn");
    assert(Number.isFinite(initial.time) && Math.abs(initial.time) <= 0.002);
    assert.match(initial.frame, /frame 0 /);
    // Force a genuine backwards seek before scanning all timestamps.
    await p.locator("#plSeek").fill("1");
    await p.waitForFunction(
      () =>
        window.tracePixels.count > 1 &&
        document.getElementById("plFrame").textContent.includes("frame 4 "),
    );
    const [images, rows] = await Promise.all([
      reference(key, meta),
      p.evaluate(readClip, { key, meta, tasks: assets.tasks }),
    ]);
    for (const [i, r] of rows.entries()) {
      assert(
        Number.isFinite(r.time) && Math.abs(r.time - i / 5) <= 0.002,
        key + " at " + i,
      );
      const expected = 4 * i,
        target = edges(Buffer.from(r.rgb, "base64"));
      const d = distance(images[expected], target);
      let best = Infinity;
      for (
        let j = Math.max(0, expected - 4);
        j <= Math.min(meta.frames - 1, expected + 4);
        j++
      ) {
        if (j !== expected) best = Math.min(best, distance(images[j], target));
      }
      if (d < best) closer++;
      else exceptions.push([key, expected, d, best]);
      checks++;
      for (const [model, task, value] of r.scores) {
        assert.equal(
          value,
          (meta.scores[model][task][i][0] / 10000).toFixed(4),
        );
        scores++;
      }
    }
  }
  assert.deepEqual(errors, []);
  assert.equal(checks, 330);
  assert.equal(scores, 3300);
  console.log(
    b.browserType().name(),
    scores,
    "scores,",
    closer,
    "of",
    checks,
    "snapshots nearest to expected source frame by RGB edges",
  );
  assert.deepEqual(
    exceptions,
    [],
    "Inspect decoder/seek differences before using the overlays",
  );
}
(async () => {
  const b = await (process.env.ENGINE === "webkit"
    ? webkit.launch({ headless: true })
    : chromium.launch({ channel: "chrome", headless: true }));
  try {
    await run(b);
  } finally {
    await b.close();
  }
})().catch((e) => {
  console.error(e);
  process.exitCode = 1;
});
