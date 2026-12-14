// Compare two actual browser worker paths. No media is served over HTTP.
// node research/browser-inputs.cjs http://127.0.0.1:8787/ work/evidence/inputs.json
const { chromium } = require("playwright-core");
const { createHash } = require("node:crypto");
const assert = require("node:assert/strict");
const fs = require("node:fs");
const path = require("node:path");
const base = new URL(process.argv[2] || "http://127.0.0.1:8787/");
const out = path.resolve(process.argv[3] || "work/evidence/inputs.json");
assert.equal(base.hostname, "127.0.0.1");
assert.equal(base.protocol, "http:");
assert.equal(base.pathname, "/");
assert.ok(out.startsWith(path.resolve("work/evidence") + path.sep));
assert.ok(!fs.existsSync(out), "Use a new output file for each trial");
const plan = JSON.parse(fs.readFileSync("research/browser-input-plan.json"));
const sha = (bytes) => createHash("sha256").update(bytes).digest("hex");
const data = fs.readFileSync(plan.reference);
assert.equal(sha(data), plan.sha256);
const locked = JSON.parse(data);
assert.equal(locked.rows.length, plan.rows);
assert.deepEqual(locked.weights, plan.modelSHA256);
const manifest = JSON.parse(fs.readFileSync("browser-models.json"));
assert.equal(manifest.scale[1], plan.modelSHA256[0]);
assert.equal(
  JSON.parse(fs.readFileSync("outputs/detector-trial.json")).weights[1],
  plan.modelSHA256[1],
);
const allowed = new Set([
  "dispatch-worker.js",
  "onnx-common.js",
  "track.js",
  "scene-policy.js",
  "browser-models.json",
  "outputs/detector-trial.json",
  "weights/rtv4-s.onnx",
  "weights/" + manifest.scale[0],
  ...Object.keys(JSON.parse(fs.readFileSync("research/ort-web.json"))).map(
    (x) => "runtime/" + x,
  ),
]);
const details = JSON.parse(fs.readFileSync("work/ab/val.json")).images;
const images = new Map(details.map((im) => [im.id, im]));
const file = (id) =>
  path.join("work/ab", String(id).padStart(12, "0") + ".jpg");
for (const [id, , , , digest] of locked.rows)
  assert.equal(sha(fs.readFileSync(file(id))), digest);
(async () => {
  const browser = await chromium.launch({ channel: "chrome" });
  try {
    const page = await browser.newPage({ serviceWorkers: "block" });
    const errors = [],
      seen = new Set();
    page.on("pageerror", (e) => errors.push(e.name));
    await page.context().route("**/*", (route) => {
      const req = route.request(),
        url = new URL(req.url());
      const local =
        url.origin === base.origin && req.method() === "GET" && !url.search;
      if (local && url.pathname === "/check-inputs")
        return route.fulfill({
          contentType: "text/html",
          body: "<!doctype html><title>Worker test</title>",
        });
      if (!local || !allowed.has(url.pathname.slice(1))) {
        errors.push(
          "Unexpected request to " +
            url.origin +
            " (" +
            url.pathname.slice(0, 60) +
            ")",
        );
        return route.abort();
      }
      seen.add(url.pathname.slice(1));
      return route.continue();
    });
    await page.goto(new URL("check-inputs", base).href);
    await page.evaluate(async () => {
      const keys = ["scalePerson", "rtv4Person"];
      const workers = keys.map(() => new Worker("dispatch-worker.js"));
      const run = (i, frame, paired) =>
        new Promise((resolve, reject) => {
          const w = workers[i];
          const timer = setTimeout(
            () => reject(Error("Worker timeout")),
            45000,
          );
          function done(value) {
            clearTimeout(timer);
            resolve(value);
          }
          w.onmessage = ({ data }) => {
            if (data.error) {
              clearTimeout(timer);
              reject(Error(data.error));
            } else done(data);
          };
          w.onerror = () => {
            clearTimeout(timer);
            reject(Error("Worker failed"));
          };
          w.postMessage(
            { key: keys[i], frame, paired, gpu: false },
            frame ? [frame] : [],
          );
        });
      const ready = await Promise.all(keys.map((key, i) => run(i)));
      if (!ready.every((x) => x.ready)) throw Error("Model load failed");
      const canvas = document.createElement("canvas");
      canvas.width = 960;
      canvas.height = 540;
      const ctx = canvas.getContext("2d");
      window.measure = async ({ encoded, width, height, flip }) => {
        const file = Uint8Array.from(atob(encoded), (x) => x.charCodeAt(0));
        const source = await createImageBitmap(
          new Blob([file], { type: "image/jpeg" }),
        );
        try {
          if (source.width !== width || source.height !== height)
            throw Error("JPEG shape mismatch");
          const s = Math.min(960 / width, 540 / height);
          const w = width * s,
            h = height * s,
            x = (960 - w) / 2,
            y = (540 - h) / 2;
          const norm = (q) => Math.min(1, Math.max(0, q));
          ctx.fillStyle = "#111";
          ctx.fillRect(0, 0, 960, 540);
          ctx.drawImage(source, x, y, w, h);
          const predictions = [];
          for (const b of flip ? [1, 0] : [0, 1]) {
            const result = await Promise.all(
              keys.map(async (_, i) =>
                run(
                  i,
                  await createImageBitmap(b ? source : canvas),
                  b ? "source" : "transformer",
                ),
              ),
            );
            predictions[b] = result.map(({ provider, boxes }) => {
              if (provider !== "WASM") throw Error("Unexpected backend");
              return boxes.map(({ label, x: l, y: t, r, d, p }) => {
                if (
                  label !== "PERSON" ||
                  ![l, t, r, d, p].every(Number.isFinite) ||
                  p < 0.35 ||
                  p > 1 ||
                  r < l ||
                  d < t
                )
                  throw Error("Unexpected prediction");
                return [
                  norm((l - x) / w),
                  norm((t - y) / h),
                  norm((r - x) / w),
                  norm((d - y) / h),
                  p,
                ];
              });
            });
          }
          return predictions;
        } finally {
          source.close();
        }
      };
    });
    const rows = [];
    for (const [id, , , , digest] of locked.rows) {
      const { width, height } = images.get(id);
      const bytes = fs.readFileSync(file(id));
      assert.equal(sha(bytes), digest);
      const boxes = await page.evaluate((item) => window.measure(item), {
        encoded: bytes.toString("base64"),
        width,
        height,
        flip: rows.length % 2,
      });
      rows.push([id, digest, boxes]);
      assert.deepEqual(errors, []);
      if (rows.length === 1 || rows.length % 25 === 0)
        console.log(rows.length, "/", plan.rows);
    }
    assert.ok(
      seen.has("weights/rtv4-s.onnx") &&
        seen.has("weights/" + manifest.scale[0]),
    );
    const report = {
      chrome: browser.version(),
      playwright: require("playwright-core/package.json").version,
      worker: sha(fs.readFileSync("dispatch-worker.js")),
      weights: locked.weights,
      reference: plan.sha256,
      rows,
    };
    fs.writeFileSync(out, JSON.stringify(report) + "\n", { flag: "wx" });
    console.log("Verified paired inputs in Chrome", report.chrome);
  } finally {
    await browser.close();
  }
})().catch((e) => {
  console.error(e);
  process.exitCode = 1;
});
