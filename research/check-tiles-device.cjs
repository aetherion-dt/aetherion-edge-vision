// Optional full inference check. Requires the prepared offline offsets profile.
// Uses only three fixed, licensed PNGs. Does not open a camera or local file picker.
"use strict";
const assert = require("node:assert/strict");
const fs = require("node:fs"),
  path = require("node:path"),
  crypto = require("node:crypto");
const sha = (b) => crypto.createHash("sha256").update(b).digest("hex");
const root = path.resolve(__dirname, "..");
const frames = require("../outputs/tiles-frames.json").frames;
const F = require("../tiles-fusion.js"),
  D = require("../tiles-device.js"),
  P = require("../focus-pixels.js");
const methods = ["whole", "tiles", "nms", "F2", "F3"];
const pin = "079192db288e99be32a3cb15b050e62304ba16982c4d64a7ae611268c66c2997";
function verify() {
  assert.equal(
    sha(fs.readFileSync(path.join(root, "outputs/tiles-frames.json"))),
    pin,
  );
  for (const [name, d] of Object.entries(frames)) {
    assert.equal(sha(fs.readFileSync(path.join(root, d.file))), d.sha256);
    assert.equal(name.toLowerCase() + ".png", path.basename(d.file));
    const left = F.assign(d.boxes, d.rankings.scale.nms.slice(0, 12));
    const right = F.assign(d.boxes, d.rankings.scale.F2.slice(0, 12));
    assert.notEqual(left[d.selection] >= 0, right[d.selection] >= 0);
  }
  const layout = P.layout([0, 0, 320, 320]);
  const r = new Float32Array(84 * 8400),
    chosen = new Float32Array(300 * 6);
  const set = (i, values) =>
    values.forEach((v, k) => {
      r[i + 8400 * k] = v;
    });
  const expected = [0.5, 10, 30, 30, 60];
  set(7, [20, 60, 60, 120, 0.5, 0.2]);
  chosen.set([20, 60, 60, 120, 0.5, 0]);
  set(3, [20, 20, 60, 160, 0.4, 0.7]);
  set(8, [20, 20, 60, 160, 0.001, 0]);
  set(9, [20, 20, 60, 20, 0.9, 0]);
  assert.deepEqual(D.proposals("scale", r, layout, 320, 320), [expected]);
  assert.equal(D.audit(chosen, r), 1);
  chosen[1] = 50;
  assert.throws(() => D.audit(chosen, r));
  set(7, [40, 90, 40, 60, 0.5, 0.2]);
  set(9, [0, 0, 0, 0, 0, 0]);
  assert.deepEqual(D.proposals("vehicle", r, layout, 320, 320), [expected]);
  r[351] = NaN;
  assert.throws(() => D.proposals("scale", r, layout, 320, 320));
  assert.throws(() => D.exposeDense(new ArrayBuffer(400)));
  const q = F.rank(320, 320, [[expected], [], [], [], []]);
  assert.equal(q.whole.length, 1);
  assert.equal(q.tiles.length, 0);
  assert.equal(q.F2.length, 1);
  assert.ok(Math.abs(q.F2[0][0] - 0.5 / 2.000001) < 1e-14);
  const both = F.rank(320, 320, [[expected], [expected, expected], [], [], []]);
  assert.equal(both.nms.length, 1);
  assert.equal(both.F2.length, 1);
  assert.ok(Math.abs(both.F2[0][0] - 1 / 2.000001) < 1e-14);
  assert.deepEqual(
    F.assign([expected.slice(1), expected.slice(1)], [expected]),
    [0, -1],
  );
  assert.deepEqual(F.rank(320, 320, [[], [], [], [], []]), {
    whole: [],
    tiles: [],
    nms: [],
    F2: [],
    F3: [],
  });
  assert.throws(() => F.rank(10, 10, [[expected], [], [], [], []]));
  assert.throws(() => F.rank(320, 320, [[[0, 0, 1, 2, 3]], [], [], [], []]));
  assert.throws(() => F.views(2048, -1));
  assert.throws(() => F.views(8192, 2048));
  assert.equal(
    sha(fs.readFileSync(path.join(root, "browser-models.json"))),
    D.models,
  );
}
function compare(frame, key, js) {
  const labels = frame.boxes,
    cpu = frame.rankings[key];
  const result = {};
  for (const method of methods) {
    const a = cpu[method],
      b = js.rankings[method];
    assert(b.length <= 24);
    const all = [];
    for (const limit of [4, 12, 24])
      for (const cutoff of [0.3, 0.5, 0.7]) {
        const x = F.assign(labels, a.slice(0, limit), cutoff),
          y = F.assign(labels, b.slice(0, limit), cutoff);
        const hits = (row) => row.filter((j) => j >= 0).length;
        const found = (j) => j >= 0;
        const changed = x.filter((v, i) => found(v) !== found(y[i])).length;
        const reranked = x.filter(
          (v, i) => v >= 0 && y[i] >= 0 && v !== y[i],
        ).length;
        all.push([hits(x), hits(y), changed, reranked]);
      }
    const delta = (start, end) =>
      Math.max(
        0,
        ...a
          .slice(0, b.length)
          .flatMap((row, idx) =>
            row
              .slice(start, end)
              .map((n, j) => Math.abs(n - b[idx][start + j])),
          ),
      );
    result[method] = {
      outputs: [a.length, b.length],
      grid: all,
      maxPixel: delta(1, 5),
      maxScore: delta(0, 1),
    };
  }
  return result;
}
async function run(url) {
  const base = new URL(url);
  assert(
    base.protocol === "http:" &&
      base.hostname === "127.0.0.1" &&
      base.pathname === "/" &&
      !base.username &&
      !base.password &&
      !base.search &&
      !base.hash,
  );
  const { chromium, webkit } = require("playwright-core");
  const wk = process.env.ENGINE === "webkit",
    gpu = process.env.GPU === "1";
  const browser = await (wk
    ? webkit.launch()
    : chromium.launch({ channel: "chrome" }));
  const out = {
    engine: wk ? "webkit" : "chrome",
    version: browser.version(),
    gpu,
    source: pin,
    models: {},
    pixels: {},
  };
  const violations = [];
  try {
    const page = await browser.newPage({ serviceWorkers: "block" });
    page.on("pageerror", (e) => violations.push(e.message));
    page.on("request", (r) => {
      const u = new URL(r.url());
      if (
        r.method() !== "GET" ||
        (u.origin !== base.origin && u.protocol !== "blob:")
      )
        violations.push("unexpected request");
    });
    await page.goto(new URL("tiles-fusion.js", base).href);
    for (const f of [
      "plume-core.js",
      "focus-pixels.js",
      "tiles-fusion.js",
      "tiles-device.js",
    ])
      await page.addScriptTag({ url: new URL(f, base).href });
    for (const [cam, frame] of Object.entries(frames)) {
      const row = await page.evaluate(async (d) => {
        const raw = await PlumeCore.fetchBytes(d.file, d.sha256, d.bytes);
        const image = await createImageBitmap(
          new Blob([raw], { type: "image/png" }),
        );
        const canvas = document.createElement("canvas");
        const w = (canvas.width = image.width),
          h = (canvas.height = image.height),
          g = canvas.getContext("2d");
        g.drawImage(image, 0, 0);
        image.close();
        const pic = g.getImageData(0, 0, w, h);
        window.examples ??= {};
        window.examples[d.file] = pic;
        const tensors = [];
        for (const region of TileFusion.views(w, h)) {
          const tensor = TileDevice.prepare(
            pic,
            FocusPixels.layout(region),
            FocusPixels,
          );
          tensors.push(await PlumeCore.sha(tensor));
        }
        return { rgba: await PlumeCore.sha(pic.data), tensors };
      }, frame);
      assert.equal(row.rgba, frame.rgba);
      out.pixels[cam] = row;
    }
    for (const key of ["scale", "vehicle"]) {
      out.models[key] = {};
      const messages = await page.evaluate(
        async ({ key, gpu, frames }) => {
          const worker = new Worker("tiles-worker.js");
          const send = (req, type) =>
            new Promise((yes, no) => {
              const timer = setTimeout(
                () => no(Error("timeout " + type)),
                120000,
              );
              worker.onerror = (e) => no(Error("Worker: " + e.message));
              worker.onmessage = ({ data }) => {
                if (data.type !== type && data.type !== "error") return;
                clearTimeout(timer);
                if (data.type === "error") no(Error("Failed at " + data.stage));
                else yes(data);
              };
              worker.postMessage(req);
            });
          try {
            const init = await send(
              { type: "init", choice: key, gpu },
              "ready",
            );
            const rows = [];
            for (let pass = 0; pass < 2; pass++)
              for (const [cam, f] of Object.entries(frames)) {
                const { width, height, data } = window.examples[f.file];
                const r = await send(
                  {
                    type: "infer",
                    tick: rows.length,
                    image: { width, height, data },
                  },
                  "result",
                );
                if (r.tick !== rows.length || r.key !== key)
                  throw Error("Different run");
                rows.push([pass, cam, r]);
              }
            return rows;
          } finally {
            worker.terminate();
          }
        },
        { key, gpu, frames },
      );
      let first = {};
      for (const [pass, cam, r] of messages) {
        const ranks = sha(JSON.stringify(r.rankings));
        const item = {
          engine: r.engine,
          retried: r.retried,
          counts: r.counts,
          verified: r.verified,
          digest: ranks,
          calls: r.calls.length,
          comparison: compare(frames[cam], key, r),
        };
        assert.equal(r.calls.length, 5);
        assert.deepEqual(
          r.proof.slice(0, 24).map((v) => v.row),
          r.rankings.F3,
        );
        for (const u of r.proof) {
          assert.equal(u.row[0], u.numerator / (u.cover + 1e-6));
          assert(
            u.support > 0 &&
              u.cover >= 0 &&
              u.support * u.probability + 1e-12 >= u.numerator,
          );
        }
        if (!pass) {
          out.models[key][cam] = item;
          first[cam] = ranks;
        } else {
          out.models[key][cam].repeatIdentical = first[cam] === ranks;
          assert.deepEqual(out.models[key][cam].comparison, item.comparison);
          assert.equal(item.engine, out.models[key][cam].engine);
        }
      }
    }
    assert.deepEqual(violations, []);
    console.log(JSON.stringify(out));
  } finally {
    await browser.close();
  }
}
verify();
if (process.argv[2])
  run(process.argv[2]).catch((e) => {
    console.error(e);
    process.exitCode = 1;
  });
else
  console.log(
    "Frame digests, dense outputs, class and box filters, F2 merging and unique matches verified",
  );
