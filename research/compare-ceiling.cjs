// Compare decoded public examples and fixed RGBA through the production
// worker. All requests are GET on loopback. A route fulfills test pixels in
// memory. Only numeric outcomes from the three permitted examples are saved.
"use strict";
const fs = require("node:fs"),
  path = require("node:path"),
  crypto = require("node:crypto"),
  assert = require("node:assert/strict");
const { execFileSync } = require("node:child_process");
const F = require("../focus-core.js"),
  C = require("../ceiling-core.js"),
  Pixels = require("../focus-pixels.js");
const root = path.resolve(__dirname, ".."),
  data = path.join(root, "work", "ceiling", "decode");
const source = require("../outputs/ceiling-scenes.json"),
  sources = require("../media/focus-sources.json");
const study = require("./ceiling-decode-plan.json"),
  pin = "bfe23d6333e64f2402b6a628440f5b8293c5f42243850e102113c23f403be481";
const digest = (buf) => crypto.createHash("sha256").update(buf).digest("hex");
const sha = (p) => digest(fs.readFileSync(path.join(root, p)));
const engines = ["chrome", "gpu", "webkit"],
  tags = ["first", "second"];
const frozen = [
  "research/ceiling_pixels.py",
  "research/compare-ceiling.cjs",
  "focus-core.js",
  "focus-pixels.js",
  "plume-core.js",
  "plume-paint.js",
  "ceiling-core.js",
  "ceiling-worker.js",
];
const signatures = () => Object.fromEntries(frozen.map((p) => [p, sha(p)]));
const rules = study.rules;
function check() {
  assert.equal(sha("research/ceiling-decode-plan.json"), pin);
  assert.equal(sha("outputs/ceiling-scenes.json"), study.sceneSHA256);
  assert.equal(sha("outputs/ceiling-assets.json"), study.graphSHA256);
  assert.equal(sha("media/focus-sources.json"), study.sourceSHA256);
  assert.equal(source.plan, C.plan);
  for (const item of sources.sources) assert.equal(sha(item.path), item.sha256);
  assert.equal(
    fs.realpathSync(path.join(root, "work", "ceiling")),
    path.join(root, "work", "ceiling"),
  );
}
function samples() {
  const stream = execFileSync(
    process.env.PYTHON || "python3",
    [path.join(__dirname, "ceiling_pixels.py"), "--pipe"],
    { maxBuffer: 165 * 1024 * 1024 },
  );
  const frames = new Map();
  let offset = 0;
  while (offset < stream.length) {
    const m = stream.readUInt32LE(offset),
      b = stream.readUInt32LE(offset + 4);
    offset += 8;
    assert(m <= 2048 && b <= 4 * 1920 * 1080);
    const info = JSON.parse(
      stream.subarray(offset, offset + m).toString("utf8"),
    );
    offset += m;
    const bytes = stream.subarray(offset, offset + b);
    offset += b;
    const { name, tick, width, height, hashes } = info;
    const id = name + "/" + tick;
    assert(!frames.has(id));
    assert.equal(bytes.length, width * height * 4);
    assert.equal(digest(bytes), info.sha256);
    const ref = source.examples[name][tick];
    assert.equal(ref.width, width);
    assert.equal(ref.height, height);
    const boxes = ["squares", "full", "focus"].flatMap((v) =>
      F.tiles(ref.slots, width, height, v).map((x) => x[1]),
    );
    assert.equal(boxes.length, hashes.length);
    const fixed = boxes.map((region, i) => {
      const values = Pixels.prepare(
        { width, data: bytes },
        Pixels.layout(region),
      );
      return digest(Buffer.from(values.buffer)) === hashes[i];
    });
    frames.set(id, {
      bytes,
      info: { id, name, tick, width, height, sha256: info.sha256, fixed },
    });
  }
  assert.equal(offset, stream.length);
  assert.equal(frames.size, 14);
  return frames;
}
const localFile = (engine, tag) =>
  path.join(data, engine + "-" + tag + ".json");
async function browserRun(engine, tag, port) {
  assert(
    engines.includes(engine) &&
      tags.includes(tag) &&
      Number.isInteger(port) &&
      port > 0 &&
      port < 65536,
  );
  const { chromium, webkit } = require("playwright-core");
  const base = "http://127.0.0.1:" + port + "/";
  const filename = localFile(engine, tag);
  if (!fs.existsSync(data)) fs.mkdirSync(data, { mode: 0o700 });
  assert.equal(fs.realpathSync(data), data);
  assert(!fs.existsSync(filename), "Use a fresh ignored study folder");
  const hashes = signatures(),
    items = samples(),
    errors = [];
  const b = await (engine === "webkit"
    ? webkit.launch({ headless: true })
    : chromium.launch({ channel: "chrome", headless: true }));
  try {
    const p = await b.newPage({
      serviceWorkers: "block",
      acceptDownloads: false,
      viewport: { width: 1360, height: 920 },
    });
    p.setDefaultTimeout(30000);
    p.on("pageerror", (e) => errors.push(e.message));
    await p.route("**/*", (route) => {
      const req = route.request(),
        url = new URL(req.url());
      if (["blob:", "data:"].includes(url.protocol)) return route.continue();
      if (
        url.origin !== new URL(base).origin ||
        req.method() !== "GET" ||
        req.postData()
      ) {
        errors.push("Non-loopback request");
        return route.abort();
      }
      if (url.pathname.startsWith("/__pixels/")) {
        const frame = items.get(url.pathname.slice(10));
        assert(frame);
        return route.fulfill({
          status: 200,
          contentType: "application/octet-stream",
          body: frame.bytes,
        });
      }
      return route.continue();
    });
    await p.goto(base + "ceiling.html?lang=en&view=local&engine=cpu");
    await p.waitForFunction(
      () =>
        document.querySelector('meta[name="edge-local"]') &&
        !document.getElementById("cWorkspace").hidden,
    );
    const results = [];
    for (const model of study.models) {
      const records = await p.evaluate(
        async ({ model, frames, gpu }) => {
          const C = PlumeCore,
            P = PlumePaint,
            H = CeilingCore;
          const worker = new Worker("ceiling-worker.js"),
            controller = new AbortController(),
            signal = controller.signal;
          let seq = 0;
          function call(req, transfer = []) {
            return new Promise((resolve, reject) => {
              const timer = setTimeout(
                () => reject(Error("Worker timeout")),
                100000,
              );
              worker.onerror = () => {
                clearTimeout(timer);
                reject(Error("Worker failed"));
              };
              worker.onmessage = ({ data }) => {
                if (data.type === "stage") return;
                clearTimeout(timer);
                if (data.type === "error")
                  reject(Error("Worker failed at " + data.stage));
                else resolve(data);
              };
              worker.postMessage(req, transfer);
            });
          }
          const sources = await C.json("media/focus-sources.json", H.media);
          const fields = [];
          try {
            const start = await call({ type: "init", model, gpu });
            C.check(start.type === "ready");
            for (const item of sources.sources) {
              const imageURL = URL.createObjectURL(
                new Blob([await C.fetchBytes(item.path, item.sha256)], {
                  type: item.seconds ? "video/mp4" : "image/jpeg",
                }),
              );
              const media = item.seconds ? P.video() : new Image();
              try {
                if (item.seconds) {
                  const waiter = Promise.all([
                    P.first(media, signal),
                    P.event(media, "loadeddata", signal),
                  ]);
                  media.src = imageURL;
                  await waiter;
                } else {
                  media.src = imageURL;
                  await media.decode();
                }
                for (const info of frames.filter((r) => r.name === item.key)) {
                  const { tick, width, height, id } = info;
                  const rgba = new Uint8ClampedArray(
                    await C.fetchBytes(
                      "__pixels/" + id,
                      info.sha256,
                      width * height * 4,
                    ),
                  );
                  if (item.seconds) {
                    // As in the UI, force an actual frame change before the first seek to zero.
                    if (tick === 0 && media.currentTime < 0.001)
                      await P.seek(media, 0.112, signal, 0.1);
                    await P.seek(media, tick + 0.012, signal, tick);
                  }
                  const snap = document.createElement("canvas");
                  snap.width = width;
                  snap.height = height;
                  const g = snap.getContext("2d", {
                    alpha: false,
                    willReadFrequently: true,
                  });
                  g.drawImage(
                    item.seconds ? P.frame(media) : media,
                    0,
                    0,
                    width,
                    height,
                  );
                  const own = g.getImageData(0, 0, width, height).data;
                  let sum = 0,
                    max = 0,
                    changed = 0;
                  for (let i = 0; i < rgba.length; i += 4) {
                    C.check(rgba[i + 3] === 255 && own[i + 3] === 255);
                    let diff = 0;
                    for (let k = 0; k < 3; k++) {
                      const v = Math.abs(rgba[i + k] - own[i + k]);
                      sum += v;
                      max = Math.max(max, v);
                      diff += v;
                    }
                    if (diff) changed++;
                  }
                  const hash = await C.sha(own);
                  const row = {
                    id,
                    model,
                    stat: { sum, max, changed, pixels: width * height, hash },
                    fixedTensors: info.fixed,
                  };
                  for (const [key, data] of [
                    ["fixed", rgba],
                    ["native", own],
                  ]) {
                    const result = await call(
                      {
                        type: "infer",
                        tick: ++seq,
                        view: "focus",
                        image: { width, height, data },
                      },
                      [data.buffer],
                    );
                    C.check(result.type === "result" && result.tick === seq);
                    const f = result.frame;
                    C.check(
                      f.view === "focus" &&
                        f.model === model &&
                        f.counts.person === 2 &&
                        f.counts.pose === 1 &&
                        f.counts.gear === f.slots.length,
                    );
                    row[key] = {
                      slots: f.slots,
                      areas: f.areas,
                      obs: f.obs,
                      overflow: f.overflow,
                      engines: result.engines,
                      restarts: result.restarts,
                    };
                  }
                  fields.push(row);
                }
              } finally {
                URL.revokeObjectURL(imageURL);
              }
            }
          } finally {
            controller.abort();
            worker.terminate();
          }
          return fields;
        },
        {
          model,
          frames: [...items.values()].map((v) => v.info),
          gpu: engine === "gpu",
        },
      );
      assert.equal(records.length, 14);
      results.push(...records);
      console.log(engine, tag, model, "checked 14 fixed and 14 decoded inputs");
    }
    assert.deepEqual(errors, []);
    assert.deepEqual(hashes, signatures());
    const info = {
      schema: 1,
      plan: pin,
      engine,
      tag,
      version: b.version(),
      source: hashes,
      rows: results,
    };
    fs.writeFileSync(filename, JSON.stringify(info) + "\n", {
      mode: 0o600,
      flag: "wx",
    });
  } finally {
    await b.close();
  }
}
check();
browserRun(
  process.argv[2],
  process.argv[3],
  Number(process.argv[4] || 8787),
).catch((e) => {
  console.error(e.message);
  process.exitCode = 1;
});
