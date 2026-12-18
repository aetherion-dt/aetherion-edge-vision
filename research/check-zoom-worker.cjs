// Full example sweep in a real browser. Each worker verifies the model bytes,
// the pixels and float inputs. Predictions on a different backend can vary.
"use strict";
const assert = require("node:assert/strict");
const pw = require("playwright-core");
const root = new URL(process.argv[2] || "http://127.0.0.1:8787/");
const kit = process.env.ENGINE === "webkit",
  gpu = process.env.ZOOM_GPU === "1",
  route = process.env.ZOOM_ROUTE === "1";
assert(/^http:\/\/127\.0\.0\.1:\d+\/$/.test(root.href));
async function check() {
  const browser = await (kit
    ? pw.webkit.launch()
    : pw.chromium.launch({ channel: "chrome" }));
  const errors = [],
    external = [];
  try {
    const page = await browser.newPage();
    page.on("pageerror", (e) => errors.push(e.message));
    page.on("request", (r) => {
      const u = new URL(r.url());
      if (
        r.method() !== "GET" ||
        (!["blob:", "data:"].includes(u.protocol) && u.origin !== root.origin)
      )
        external.push(u.origin);
    });
    await page.goto(new URL("warehouse.html?lang=en", root).href);
    await page.addScriptTag({ url: new URL("zoom-core.js", root).href });
    if (route)
      await page.addScriptTag({ url: new URL("zoom-route.js", root).href });
    const results = await page.evaluate(
      async ({ gpu, route }) => {
        const Z = ZoomCore,
          C = PlumeCore,
          H = WarehouseCore,
          d = await C.json("outputs/zoom-examples.json", Z.gallery);
        Z.check(d.plan === Z.plan);
        const result = [];
        const weights = route
          ? ZoomRoute.checkRefit(
              await C.json("outputs/zoom-weights.json", ZoomRoute.weightsHash),
            )
          : null;
        for (const m of [0, 1]) {
          const worker = new Worker("zoom-worker.js");
          const selected = { m, runs: [] };
          const stats = {
            m,
            backend: [],
            frames: 0,
            calls: 0,
            boxCount: 0,
            matchCount: 0,
            position: 0,
            maskPairs: 0,
            maskBits: 0,
            minIoU: 1,
          };
          try {
            for (const e of d.examples) {
              const blob = new Blob(
                [await C.fetchBytes("media/warehouse/" + e.still, e.sha256)],
                { type: "image/webp" },
              );
              const img = new Image(),
                link = URL.createObjectURL(blob);
              try {
                img.src = link;
                await img.decode();
              } finally {
                URL.revokeObjectURL(link);
              }
              const canvas = document.createElement("canvas");
              canvas.width = 1920;
              canvas.height = 1080;
              const g = canvas.getContext("2d", { willReadFrequently: true });
              g.drawImage(img, 0, 0);
              const rgb = H.rgb(g.getImageData(0, 0, 1920, 1080));
              canvas.width = 1;
              canvas.height = 1;
              Z.check((await C.sha(rgb)) === e.rgb);
              const method = e.methods[m],
                expected = method.views.map((v) => [v.pixels, v.tensor]);
              const run = await new Promise((resolve, reject) => {
                const timeout = setTimeout(
                  () => reject(new Error("Worker timeout")),
                  160000,
                );
                worker.onerror = (e) => {
                  clearTimeout(timeout);
                  reject(new Error(e.message));
                };
                worker.onmessage = ({ data }) => {
                  if (data.failed) {
                    clearTimeout(timeout);
                    reject(
                      new Error(
                        "Failed: " + data.failed + " " + e.still + " " + m,
                      ),
                    );
                  }
                  if (data.result) {
                    clearTimeout(timeout);
                    resolve(data.result);
                  }
                };
                worker.postMessage(
                  {
                    m,
                    rgb,
                    expected,
                    prior: Z.decode64(e.luma),
                    policy: route ? "learned" : "all",
                    preferGPU: gpu,
                  },
                  [rgb.buffer],
                );
              });
              if (route) {
                const i = run.chosen;
                Z.check(
                  Z.ids.includes(i) &&
                    run.views.length === 16 &&
                    run.views.filter(Boolean).length === 2,
                );
                Z.check(run.motion.join() === e.motion.join());
                const full = run.views[0].boxes,
                  crop = run.views[i + 1].boxes;
                const ranked = ZoomRoute.route(
                  run.motion,
                  run.residual,
                  full,
                  m,
                  weights[m],
                );
                Z.check(
                  ranked.choice === i &&
                    run.ranking.choice === i &&
                    run.ranking.scores.join() === ranked.scores.join(),
                );
                const merged = Z.run(e.references, run.views, i, m);
                const hits = merged.hits.flatMap((v, j) => (v < 0 ? [] : [j]));
                selected.runs.push({
                  image: e.still,
                  backend: run.engine,
                  full,
                  residual: run.residual,
                  crop,
                  choice: i,
                  scores: ranked.scores,
                  hits,
                  unmatched: merged.unmatched,
                });
                continue;
              }
              Z.check(
                run.motion.join() === e.motion.join() &&
                  run.views.length === 16 &&
                  run.chosen === 15,
              );
              stats.frames++;
              if (!stats.backend.includes(run.engine))
                stats.backend.push(run.engine);
              stats.position += Number(
                Z.choose(run.residual) !== method.choice,
              );
              for (let i = 0; i <= 15; i++) {
                const v = run.views[i],
                  ref = method.views[i];
                const a = Z.run(e.references, run.views, i - 1, m),
                  b = Z.run(e.references, method.views, i - 1, m);
                stats.calls++;
                stats.boxCount += Number(a.kept.length !== b.kept.length);
                stats.matchCount += Number(
                  a.hits.map((x) => x >= 0).join() !==
                    b.hits.map((x) => x >= 0).join(),
                );
                if (!m) continue;
                const match = H.match(ref.boxes, v.boxes, 75);
                match.forEach((j, k) => {
                  if (j < 0 || ref.boxes[k][4] < Z.limits[m]) return;
                  stats.maskPairs++;
                  const u = Z.decode64(ref.masks[k]),
                    w = Z.decode64(v.masks[j]);
                  Z.check(u.length === 761 && w.length === 761);
                  let same = 0,
                    total = 0;
                  for (let q = 0; q < 78 * 78; q++) {
                    const a = u[q >> 3] & (128 >> (q & 7)),
                      b = w[q >> 3] & (128 >> (q & 7));
                    same += Number(!!(a & b));
                    total += Number(!!(a | b));
                  }
                  stats.maskBits += total - same;
                  if (total)
                    stats.minIoU = Math.min(stats.minIoU, same / total);
                });
              }
            }
          } finally {
            worker.terminate();
          }
          result.push(route ? selected : stats);
        }
        return route
          ? {
              gallery: Z.gallery,
              weights: ZoomRoute.weightsHash,
              models: result,
            }
          : result;
      },
      { gpu, route },
    );
    assert.deepEqual(external, []);
    assert.deepEqual(errors, []);
    if (route) assert(results.models.every((d) => d.runs.length === 12));
    else assert(results.every((d) => d.frames === 12 && d.calls === 192));
    console.log(JSON.stringify({ engine: browser.version(), gpu, results }));
  } finally {
    await browser.close();
  }
}
check().catch((e) => {
  console.error(e.message.slice(0, 610));
  process.exitCode = 1;
});
