// Check both native presentation timestamps and downsampled RGB edges against
// FFmpeg. Use only the public teaching excerpts. No track or photo is saved.
"use strict";
const assert = require("node:assert/strict"),
  fs = require("node:fs"),
  path = require("node:path");
const { createHash } = require("node:crypto");
const { spawn } = require("node:child_process");
const { chromium, webkit } = require("playwright-core");

const H = require("../offsets-core.js"),
  root = path.resolve(__dirname, "..");
const base = new URL(process.argv[2] || "http://127.0.0.1:8787/");
assert(
  !base.search &&
    !base.hash &&
    !base.username &&
    !base.password &&
    ((base.protocol === "http:" &&
      base.hostname === "127.0.0.1" &&
      base.pathname === "/") ||
      base.href === "https://aetherion-dt.github.io/aetherion-edge-vision/"),
);
const sha = (f) =>
  createHash("sha256").update(fs.readFileSync(f)).digest("hex");
const manifest = path.join(root, "outputs/offsets-media.json");
assert.equal(sha(manifest), H.media);
const assets = H.validateMedia(JSON.parse(fs.readFileSync(manifest)));
function shrink(raw, channels, w) {
  const step = w / 112;
  const scaled = new Uint8Array(112 * 48 * 3);
  for (let j = 0; j < 112 * 48; j++) {
    const x = (j % 112) * step,
      y = Math.floor(j / 112) * step;
    let red = 0,
      green = 0,
      blue = 0;
    for (let t = 0; t < step; t++) {
      const offset = ((y + t) * w + x) * channels;
      for (let u = offset; u < offset + step * channels; u += channels) {
        red += raw[u];
        green += raw[u + 1];
        blue += raw[u + 2];
      }
    }
    scaled[3 * j] = Math.round(red / (step * step));
    scaled[3 * j + 1] = Math.round(green / (step * step));
    scaled[3 * j + 2] = Math.round(blue / (step * step));
  }
  return scaled;
}
// Edge direction is less sensitive than absolute RGB to decoder colour matrices.
function edges(block) {
  assert.equal(block.length, 112 * 48 * 3);
  const out = new Float32Array((111 * 48 + 112 * 47) * 3);
  let k = 0,
    norm = 0;
  for (let i = 0; i < block.length; i++)
    for (const delta of [3, 336]) {
      if (i + delta >= block.length || (delta === 3 && i % 336 >= 333))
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
  const file = path.join(root, "media", "offsets", key + ".mp4");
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
  const raw = Buffer.alloc(meta.crop[2] * meta.crop[3] * 3),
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
          frames.push(edges(shrink(raw, 3, meta.crop[2])));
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
  const media = new WeakMap(),
    frames = new WeakMap();
  const vproto = HTMLVideoElement.prototype,
    request = vproto.requestVideoFrameCallback;
  const cproto = CanvasRenderingContext2D.prototype,
    paint = cproto.drawImage;
  vproto.requestVideoFrameCallback = function (notify) {
    return request.call(this, (now, m) => {
      media.set(this, m.mediaTime);
      notify(now, m);
    });
  };
  const current = {};
  window.traces = current;
  cproto.drawImage = function (src, ...opts) {
    const out = paint.call(this, src, ...opts);
    if (src instanceof HTMLVideoElement)
      frames.set(this.canvas, media.get(src));
    if (frames.has(src) && /^oCanvas[AB]$/.test(this.canvas.id)) {
      current[this.canvas.id.slice(-1).toLowerCase()] = {
        canvas: src,
        t: frames.get(src),
      };
    }
    return out;
  };
}
async function sweep({ shift, start, end }) {
  const wait = () => new Promise((resolve) => requestAnimationFrame(resolve));
  const field = document.getElementById("oTime"),
    pair = document.getElementById("oScreens");
  const bar = document.getElementById("oShift");
  bar.value = String(shift);
  bar.dispatchEvent(new Event("input"));
  const result = [];
  for (let tick = start; tick <= end; tick++) {
    field.value = String(310 + tick);
    field.dispatchEvent(new Event("input"));
    const began = performance.now();
    while (
      pair.getAttribute("aria-busy") !== "false" ||
      Number(pair.dataset.at) !== 310 + tick ||
      Number(pair.dataset.shift) !== shift
    ) {
      if (performance.now() - began > 14000)
        throw Error("Missing pair " + shift + " at " + tick);
      await wait();
    }
    const row = [];
    for (const k of ["a", "b"]) {
      const { canvas, t } = window.traces[k];
      const raw = canvas
        .getContext("2d")
        .getImageData(0, 0, canvas.width, canvas.height);
      const rgb = window.reduceRGB(raw.data, 4, canvas.width);
      const frame = Number(
        document.getElementById("oCanvas" + k.toUpperCase()).dataset.frame,
      );
      row.push({ t, frame, rgb: btoa(String.fromCharCode(...rgb)) });
    }
    result.push(row);
  }
  return result;
}
function distance(a, b) {
  let sum = 0;
  for (let i = 0; i < a.length; i++) sum += (a[i] - b[i]) ** 2;
  return Math.sqrt(sum);
}
async function run(browser) {
  const ref = {};
  for (const k of H.cameras) ref[k] = await reference(k, assets.views[k]);
  const page = await browser.newPage({
    viewport: { width: 1380, height: 1000 },
    serviceWorkers: "block",
    reducedMotion: "reduce",
  });
  const errors = [];
  page.on("pageerror", (e) => errors.push(e.message));
  page.on("request", (req) => {
    if (req.url().startsWith("blob:")) return;
    if (
      req.method() !== "GET" ||
      !req.url().startsWith(base.href) ||
      /onnx|wasm|worker|offsets\.json/.test(new URL(req.url()).pathname)
    )
      errors.push("Unexpected request");
  });
  await page.addInitScript(instrument);
  await page.addInitScript({
    content: "window.reduceRGB=" + shrink.toString(),
  });
  await page.goto(
    new URL("offsets.html?lang=en&at=31&clock=custom&shift=-8", base).href,
  );
  await page.waitForFunction(
    () => document.getElementById("oScreens").dataset.at === "310",
  );
  const unique = { a: new Set(), b: new Set() },
    stats = { ticks: 0, presented: 0, closest: 0, tied: 0 },
    mismatch = [];
  const schedule = [
    [60, 0, 159],
    [0, 0, 159],
    [-60, 0, 159],
    [-80, 0, 19],
    [80, 140, 159],
  ];
  for (const [shift, start, last] of schedule) {
    for (let first = start; first <= last; first += 20) {
      const end = Math.min(first + 19, last);
      const pairs = await page.evaluate(sweep, { shift, start: first, end });
      assert.equal(pairs.length, end - first + 1);
      stats.ticks += pairs.length;
      for (let j = 0; j < pairs.length; j++) {
        const tick = first + j,
          map = H.pair(310 + tick, shift);
        for (const [i, k] of H.cameras.entries()) {
          const row = pairs[j][i],
            expected = map[k] * 3;
          assert.equal(row.frame, assets.views[k].start + expected);
          assert(Math.abs(row.t - expected / 30) <= 0.002);
          stats.presented++;
          unique[k].add(expected);
          const actual = edges(Buffer.from(row.rgb, "base64"));
          const d = distance(actual, ref[k][expected]);
          const next = Math.min(
            ...[expected - 1, expected + 1]
              .filter((t) => ref[k][t])
              .map((t) => distance(actual, ref[k][t])),
          );
          if (d < next) stats.closest++;
          else if (d === next) stats.tied++;
          else mismatch.push([k, tick, shift, d, next]);
        }
      }
    }
    console.log("shift", shift, "checked", stats.ticks, "pairs");
  }
  assert.equal(unique.a.size, 160);
  assert.equal(unique.b.size, 320);
  assert.deepEqual(errors, []);
  console.log(
    browser.browserType().name(),
    browser.version(),
    stats,
    "closer to adjacent frame",
    mismatch.length,
  );
  assert.deepEqual(mismatch.slice(0, 5), []);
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
