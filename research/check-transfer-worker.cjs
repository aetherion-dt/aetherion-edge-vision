// Exercise the production worker with every crop, then let the learned policy
// choose before seeing any crop. Emit only predictions for three public photos.
"use strict";
const assert = require("node:assert/strict");
const fs = require("node:fs"),
  path = require("node:path"),
  crypto = require("node:crypto");
const pw = require("playwright-core");
const root = new URL(process.argv[2] || "http://127.0.0.1:8787/");
const kit = process.env.ENGINE === "webkit",
  gpu = process.env.ZOOM_GPU === "1";
assert(/^http:\/\/127\.0\.0\.1:\d+\/$/.test(root.href));
const file = "outputs/zoom-transfer-examples.json";
const bytes = fs.readFileSync(path.resolve(__dirname, "..", file));
const gallery = crypto.createHash("sha256").update(bytes).digest("hex");
const decoded = JSON.parse(bytes);
assert(!("layoutTest" in decoded) && decoded.examples.length === 3);
async function check() {
  const browser = await (kit
    ? pw.webkit.launch()
    : pw.chromium.launch({ channel: "chrome" }));
  const errors = [],
    requests = [];
  try {
    const page = await browser.newPage();
    page.on("pageerror", (e) => errors.push(e.message));
    page.on("request", (r) => {
      const u = new URL(r.url());
      if (
        !["data:", "blob:"].includes(u.protocol) &&
        (r.method() !== "GET" || u.origin !== root.origin)
      )
        requests.push(u.pathname);
    });
    await page.goto(new URL("transfer.html?lang=en", root).href);
    await page.waitForSelector("#tfWorkspace[data-ready=yes]");
    const results = await page.evaluate(
      async ({ gpu, file, gallery }) => {
        const Z = ZoomCore,
          T = CameraTransfer,
          C = PlumeCore;
        const sample = await C.json(file, gallery);
        const weights = ZoomRoute.checkRefit(
          await C.json("outputs/zoom-weights.json", ZoomRoute.weightsHash),
        );
        const trials = [];
        for (let m = 0; m < 2; m++) {
          const worker = new Worker("zoom-worker.js");
          try {
            for (const e of sample.examples) {
              const im = await TransferExamples.read(
                e,
                new AbortController().signal,
              );
              async function infer(policy) {
                const rgb = im.rgb.slice(),
                  activityGrid = Z.decode64(e.activity);
                const out = await new Promise((resolve, reject) => {
                  const end = setTimeout(
                    () => reject(new Error("Worker timeout")),
                    210000,
                  );
                  worker.onerror = (ev) => {
                    clearTimeout(end);
                    reject(new Error(ev.message));
                  };
                  worker.onmessage = ({ data }) => {
                    if (data.failed) {
                      clearTimeout(end);
                      reject(new Error("Inference stopped at " + data.failed));
                    }
                    if (data.result) {
                      clearTimeout(end);
                      resolve(data.result);
                    }
                  };
                  worker.postMessage(
                    {
                      m,
                      rgb,
                      prior: null,
                      expected: e.methods[m].expected,
                      activityGrid,
                      policy,
                      preferGPU: gpu,
                    },
                    [rgb.buffer, activityGrid.buffer],
                  );
                });
                Z.check(T.same(e.motion, out.motion));
                Z.check(out.views.length === 16 && out.views[0]);
                const r = Z.totals(
                  Z.remaining(
                    Z.decode64(e.activity),
                    out.views[0].boxes,
                    Z.limits[m],
                  ),
                );
                Z.check(T.same(out.residual, r));
                return out;
              }
              const record = (out, j) => {
                const row = Z.run(e.references, out.views, j, m);
                return [
                  row.hits.flatMap((b, i) => (b >= 0 ? [i] : [])),
                  row.unmatched,
                ];
              };
              const sweep = await infer("all");
              Z.check(sweep.chosen === Z.ALL && sweep.views.every(Boolean));
              const all = {
                backend: sweep.engine,
                slots: sweep.views.map((v) => v.boxes),
                residual: sweep.residual,
                counts: [Z.FULL, ...Z.ids, Z.ALL].map((j) => record(sweep, j)),
              };
              const out = await infer("learned");
              const ranking = ZoomRoute.route(
                out.motion,
                out.residual,
                out.views[0].boxes,
                m,
                weights[m],
              );
              Z.check(
                out.views.filter(Boolean).length === 2 &&
                  out.views[out.chosen + 1],
              );
              Z.check(
                T.same(out.ranking, ranking) && ranking.choice === out.chosen,
              );
              const selected = {
                backend: out.engine,
                full: out.views[0].boxes,
                crop: out.views[out.chosen + 1].boxes,
                residual: out.residual,
                ranking,
                counts: record(out, out.chosen),
              };
              trials.push({ m, camera: e.camera, all, selected });
            }
          } finally {
            worker.terminate();
          }
        }
        return { gallery, weights: ZoomRoute.weightsHash, trials };
      },
      { gpu, file, gallery },
    );
    assert.deepEqual(errors, []);
    assert.deepEqual(requests, []);
    console.log(
      JSON.stringify({
        browser: kit ? "WebKit" : "Chrome",
        version: browser.version(),
        gpu,
        ...results,
      }),
    );
  } finally {
    await browser.close();
  }
}
check().catch((e) => {
  console.error(e);
  process.exitCode = 1;
});
