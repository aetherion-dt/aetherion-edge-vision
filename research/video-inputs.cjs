// Run in the project root on the verified study profile. Original frames are
// decoded through a pipe and passed to an isolated local Chrome tab in memory.
const assert = require("node:assert/strict");
const { execFileSync } = require("node:child_process");
const { createHash } = require("node:crypto");
const fs = require("node:fs");
const path = require("node:path");
const { chromium } = require("playwright-core");
const [endpoint, folder, output] = process.argv.slice(2);
assert(
  endpoint && folder && output,
  "Provide the local study URL, original directory and a new output JSON under work/",
);
const base = new URL(endpoint);
assert.equal(base.origin, "http://127.0.0.1:" + base.port);
assert.equal(base.pathname, "/");
const dest = path.resolve(output);
assert(dest.startsWith(path.resolve("work") + path.sep));
assert(
  fs.realpathSync(path.dirname(dest)) === path.dirname(dest) &&
    !fs.existsSync(dest),
);
const sha = (bytes) => createHash("sha256").update(bytes).digest("hex");
const read = (file) => JSON.parse(fs.readFileSync(file));
const plan = read("research/video-input-plan.json");
const manifest = read("browser-models.json");
assert.equal(plan.detectors[0].sha256, manifest.scale[1]);
assert.equal(
  plan.detectors[1].sha256,
  read("outputs/detector-trial.json").weights[1],
);
const common = [
  "dispatch-worker.js",
  "onnx-common.js",
  "track.js",
  "scene-policy.js",
  "browser-models.json",
  "outputs/detector-trial.json",
];
const allowed = new Set([
  ...common,
  "weights/" + manifest.scale[0],
  "weights/rtv4-s.onnx",
  ...Object.keys(read("research/ort-web.json")).map(
    (file) => "runtime/" + file,
  ),
]);
const hashes = () =>
  Object.fromEntries(
    [
      ...common,
      "research/ort-web.json",
      "media/provenance.json",
      "research/video-input-plan.json",
      "research/video-inputs.cjs",
      "research/video_input_frames.py",
    ].map((f) => [f, sha(fs.readFileSync(f))]),
  );
const before = hashes();
// This is installed only in the local test worker. It copies the image returned
// by the actual read, leaving both the buffer and model code unchanged.
const instrument = `
importScripts("dispatch-worker.js");
const readPixels = ctx.getImageData.bind(ctx);
ctx.getImageData=(...args)=>{
  const image=readPixels(...args);
  const copy=image.data.slice();
  self.postMessage({plane:copy},[copy.buffer]);
  return image;
};
`;
async function initialize() {
  const plain = new Worker("dispatch-worker.js");
  const probe = new Worker("video-pixel-worker.js");
  const request = (worker, key, frame, paired) =>
    new Promise((resolve, reject) => {
      const timer = setTimeout(() => reject(Error("worker timeout")), 65000);
      let plane = null;
      worker.onmessage = ({ data }) => {
        if (data.plane) {
          if (plane) return reject(Error("multiple pixel reads"));
          plane = data.plane;
          return;
        }
        clearTimeout(timer);
        if (data.error) return reject(Error(data.error));
        if (frame && (data.provider !== "WASM" || !Array.isArray(data.boxes)))
          return reject(Error("Unexpected provider or result"));
        resolve({ ...data, plane });
      };
      worker.onerror = () => {
        clearTimeout(timer);
        reject(Error("worker launch failed"));
      };
      worker.postMessage(
        { key, frame, paired, gpu: false },
        frame ? [frame] : [],
      );
    });
  function rgb(bytes) {
    if (bytes?.length !== 640 * 640 * 4) throw Error("Missing pixel buffer");
    const a = new Uint8Array(640 * 640 * 3);
    for (let i = 0, j = 0; i < bytes.length; i += 4) {
      if (bytes[i + 3] !== 255) throw Error("Unexpected alpha channel");
      a[j++] = bytes[i];
      a[j++] = bytes[i + 1];
      a[j++] = bytes[i + 2];
    }
    return a;
  }
  function delta(a, b, rect) {
    const [x, y, w, h] = rect;
    let changed = 0,
      total = 0;
    for (let row = y; row < y + h; row++)
      for (let col = x; col < x + w; col++) {
        const i = 3 * (row * 640 + col);
        const diff =
          Math.abs(a[i] - b[i]) +
          Math.abs(a[i + 1] - b[i + 1]) +
          Math.abs(a[i + 2] - b[i + 2]);
        if (diff) changed++;
        total += diff;
      }
    return { pixels: w * h, changed, l1: total };
  }
  async function digest(plane) {
    const result = await crypto.subtle.digest("SHA-256", plane);
    return Array.from(new Uint8Array(result), (v) =>
      v.toString(16).padStart(2, "0"),
    ).join("");
  }
  function bounds(area, key) {
    const [x, y, w, h] = area,
      stretch = key.startsWith("rtv4");
    const H = stretch ? 640 : 360;
    const left = Math.round((x * 640) / 960),
      top = (640 - H) / 2 + Math.round((y * H) / 540);
    return [
      left,
      top,
      Math.round(((x + w) * 640) / 960) - left,
      (640 - H) / 2 + Math.round(((y + h) * H) / 540) - top,
    ];
  }
  function matchGeometry(area, boxes, crop) {
    const [x, y, w, h] = area;
    const span = crop ? 0.5 : 1;
    const clip = (v) => Math.max(0, Math.min(1, v));
    const X = (v) => clip((v - x) / w) * span + (1 - span) / 2;
    const Y = (v) => clip((v - y) / h) * span + (1 - span) / 2;
    return boxes.map((b) => {
      if (
        ![b.x, b.y, b.r, b.d, b.p].every(Number.isFinite) ||
        b.p < 0.35 ||
        b.p > 1 ||
        b.x > b.r ||
        b.y > b.d
      )
        throw Error("Invalid prediction");
      return [b.label, X(b.x), Y(b.y), X(b.r), Y(b.d), b.p];
    });
  }
  window.readSample = async ({ input, detectors, pairs, task, flip }) => {
    const bitmap = {};
    try {
      for (const [name, data] of Object.entries(input)) {
        const bytes = Uint8Array.from(atob(data), (c) => c.charCodeAt(0));
        bitmap[name] = await createImageBitmap(
          new Blob([bytes], { type: "image/png" }),
          { colorSpaceConversion: "none" },
        );
      }
      const orig = bitmap.direct;
      const { width: iw, height: ih } = orig;
      const fit = Math.min(960 / iw, 540 / ih);
      const w = iw * fit,
        h = ih * fit;
      const mapped = [(960 - w) / 2, (540 - h) / 2, w, h];
      const aligned = [
        Math.floor((960 - Math.round(w)) / 4) * 2,
        Math.floor((540 - Math.round(h)) / 4) * 2,
        Math.round(w),
        Math.round(h),
      ];
      const layer = document.createElement("canvas");
      layer.width = 960;
      layer.height = 540;
      const view = layer.getContext("2d", { willReadFrequently: true });
      view.fillStyle = "#111";
      view.fillRect(0, 0, 960, 540);
      view.drawImage(orig, ...mapped);
      bitmap.viewport = await createImageBitmap(layer);
      bitmap.crop = await createImageBitmap(
        orig,
        iw / 4,
        ih / 4,
        iw / 2,
        ih / 2,
      );
      const aperture = {
        direct: mapped,
        viewport: mapped,
        fit: aligned,
        replica: aligned,
        shipped: aligned,
        crop: mapped,
      };
      const result = {};
      for (const net of detectors) {
        const key = net.key + task;
        for (const worker of [plain, probe]) {
          if (!(await request(worker, key)).ready)
            throw Error("Model not ready");
        }
        const lanes = Object.keys(aperture);
        if (flip) lanes.reverse();
        const pixels = {},
          paths = {};
        for (const name of lanes) {
          const mode = ["direct", "crop"].includes(name)
            ? "source"
            : "transformer";
          const a = await request(
            probe,
            key,
            await createImageBitmap(bitmap[name]),
            mode,
          );
          const b = await request(
            plain,
            key,
            await createImageBitmap(bitmap[name]),
            mode,
          );
          if (JSON.stringify(a.boxes) !== JSON.stringify(b.boxes) || b.plane)
            throw Error("Instrumented and control results disagree");
          pixels[name] = rgb(a.plane);
          paths[name] = {
            sha256: await digest(pixels[name]),
            boxes: matchGeometry(aperture[name], a.boxes, name === "crop"),
          };
        }
        const diffs = pairs.map(([a, b]) => {
          if (b === "crop") return null;
          const rect = bounds(aligned, key);
          return {
            full: delta(pixels[a], pixels[b], [0, 0, 640, 640]),
            viewportContent: delta(pixels[a], pixels[b], rect),
            rect,
          };
        });
        result[net.key] = { paths, diffs };
      }
      return {
        models: result,
        sourceArea: mapped,
        encodedArea: aligned,
        smoothing: view.imageSmoothingQuality,
      };
    } finally {
      Object.values(bitmap).forEach((v) => v.close());
    }
  };
  window.stopInputStudy = () => {
    plain.terminate();
    probe.terminate();
  };
}
(async () => {
  const browser = await chromium.launch({ channel: "chrome" });
  try {
    const page = await browser.newPage({ serviceWorkers: "block" });
    const errors = [],
      seen = new Set();
    page.on("pageerror", (e) => errors.push(e.name));
    await page.route("**/*", (r) => {
      const q = r.request(),
        u = new URL(q.url());
      const safe =
        q.method() === "GET" && u.origin === base.origin && !u.search;
      if (safe && u.pathname === "/video-input-study")
        return r.fulfill({
          contentType: "text/html",
          body: "<!doctype html><title>Video input test</title>",
        });
      if (safe && u.pathname === "/video-pixel-worker.js")
        return r.fulfill({
          contentType: "application/javascript",
          body: instrument,
        });
      if (!safe || !allowed.has(u.pathname.slice(1))) {
        errors.push(q.method() + " " + u.pathname.slice(0, 65));
        return r.abort();
      }
      seen.add(u.pathname.slice(1));
      return r.continue();
    });
    await page.goto(new URL("video-input-study", base).href);
    await page.evaluate(initialize);
    const scenes = [];
    const python = process.env.PYTHON || "python3";
    for (const item of plan.inputs) {
      const bytes = execFileSync(
        python,
        [
          "-B",
          "research/video_input_frames.py",
          path.resolve(folder),
          item.clip,
          "--pipe",
        ],
        { maxBuffer: 192 * 1024 * 1024 },
      );
      const { audit, images } = JSON.parse(bytes);
      assert.equal(audit.clip, item.clip);
      const rows = [];
      for (const [j, tick] of plan.ticks.entries()) {
        const input = Object.fromEntries(
          Object.entries(images).map(([k, a]) => [k, a[j]]),
        );
        const payload = {
          input,
          detectors: plan.detectors,
          pairs: plan.pairs,
          task: item.task,
          flip: !!((scenes.length + j) % 2),
        };
        const row = await page.evaluate(
          (data) => window.readSample(data),
          payload,
        );
        assert.equal(row.smoothing, "low");
        assert.deepEqual(errors, []);
        rows.push({ tick, ...row });
      }
      scenes.push({ audit, rows });
      console.log(
        item.clip,
        audit.exactReplica ? "identical YUV" : "check residual",
        rows.length,
        "ticks",
      );
    }
    await page.evaluate(() => window.stopInputStudy());
    assert.deepEqual(hashes(), before);
    assert.deepEqual(errors, []);
    for (const file of ["weights/rtv4-s.onnx", "weights/" + manifest.scale[0]])
      assert(seen.has(file));
    const ffmpeg = execFileSync("ffmpeg", ["-version"], {
      encoding: "utf8",
    }).split(/\s+/)[2];
    const data = {
      schema: 1,
      ffmpeg,
      chrome: browser.version(),
      provider: "WASM",
      files: before,
      controlsMatched: true,
      unexpectedRequests: 0,
      scenes,
    };
    fs.writeFileSync(dest, JSON.stringify(data) + "\n", { flag: "wx" });
    console.log("All measurements and matched controls validated.");
  } finally {
    await browser.close();
  }
})().catch((e) => {
  console.error(e);
  process.exitCode = 1;
});
