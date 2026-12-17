// Render transparent marks and aggregate counts on four existing public stills.
// No private media, remote requests, person identifiers or joint tables.
"use strict";
const fs = require("node:fs"),
  crypto = require("node:crypto"),
  path = require("node:path");
const assert = require("node:assert/strict");
const pw = require("playwright-core");
const base = new URL(process.argv[2] || "http://127.0.0.1:8787/");
assert(
  base.hostname === "127.0.0.1" &&
    base.protocol === "http:" &&
    base.href === base.origin + "/",
);
const root = path.resolve(__dirname, ".."),
  folder = path.join(root, "work", "torso");
fs.mkdirSync(folder, { mode: 0o700, recursive: true });
assert.equal(fs.realpathSync(folder), folder);
const keys = ["fall", "multi", "rf"];
const photos = [
  ["hall", "media/hall.jpg", 1],
  ["slab", "media/field/slab.jpg", 3],
  ["site", "media/site.jpg", 1],
  ["forward", "media/forward.jpg", 1],
];
const dig = (file) =>
  crypto
    .createHash("sha256")
    .update(fs.readFileSync(path.join(root, file)))
    .digest("hex");
// Keep the RGBA scanlines unchanged. A single strong DEFLATE pass avoids
// paying for uncompressed transparent regions and drops canvas metadata.
function compact(layer) {
  const z = require("node:zlib");
  const png = Buffer.from(layer, "base64"),
    data = [],
    prefix = [png.subarray(0, 8)];
  let end;
  for (let p = 8; p < png.length;) {
    const n = png.readUInt32BE(p),
      tag = png.toString("ascii", p + 4, p + 8);
    const block = png.subarray(p, p + 12 + n);
    assert.equal(block.length, 12 + n);
    assert.equal(z.crc32(block.subarray(4, -4)), block.readUInt32BE(n + 8));
    if (tag === "IDAT") data.push(block.subarray(8, -4));
    else if (tag === "IHDR" || tag === "sRGB") prefix.push(block);
    else if (tag === "IEND") end = block;
    else assert.equal(tag, "eXIf");
    p += 12 + n;
  }
  const raw = z.inflateSync(Buffer.concat(data), {
    maxOutputLength: 6 * 1024 * 1024,
  });
  assert.equal(raw.length, 864 * (1536 * 4 + 1));
  const compressed = z.deflateSync(raw, { level: 9 });
  assert.deepEqual(z.inflateSync(compressed), raw);
  const block = Buffer.alloc(compressed.length + 12);
  block.writeUInt32BE(compressed.length);
  block.write("IDAT", 4);
  compressed.copy(block, 8);
  block.writeUInt32BE(z.crc32(block.subarray(4, -4)), block.length - 4);
  return Buffer.concat([...prefix, block, end]).toString("base64");
}

async function main() {
  const webkit = process.env.ENGINE === "webkit";
  const engine = process.env.GPU === "1" ? "webgpu" : "wasm";
  const b = await (webkit
    ? pw.webkit.launch()
    : pw.chromium.launch({ channel: "chrome" }));
  const errors = [];
  try {
    const p = await b.newPage();
    p.on("pageerror", (e) => errors.push(e.name));
    p.on("request", (r) => {
      const u = new URL(r.url());
      if (u.origin !== base.origin && !["blob:", "data:"].includes(u.protocol))
        errors.push(u.protocol);
    });
    await p.goto(new URL("browser.html?lang=en", base).href);
    await p.addScriptTag({ url: new URL("torso-draw.js", base).href });
    const record = await p.evaluate(
      async ({ photos, engine, keys }) => {
        const worker = new Worker("torso-worker.js");
        let serial = 0,
          pending;
        worker.onmessage = ({ data: m }) => {
          if (m.type !== "progress") pending(m);
        };
        worker.onerror = () => pending({ type: "error", stage: "worker" });
        const call = (obj, transfers = []) =>
          new Promise((resolve, reject) => {
            const alarm = setTimeout(
              () => reject(Error("Worker timeout")),
              160000,
            );
            pending = (m) => {
              clearTimeout(alarm);
              if (m.type === "error" || m.serial !== serial)
                reject(Error(m.stage));
              else resolve(m);
            };
            worker.postMessage({ ...obj, serial: ++serial }, transfers);
          });
        try {
          const { backend } = await call({ type: "init", keys, engine });
          const scenes = {};
          for (const [key, url, zoom] of photos) {
            const img = new Image();
            img.src = url;
            await img.decode();
            const w = img.naturalWidth,
              h = img.naturalHeight;
            const c = document.createElement("canvas");
            c.width = w;
            c.height = h;
            const ctx = c.getContext("2d");
            ctx.drawImage(img, 0, 0);
            const pixels = ctx.getImageData(0, 0, w, h).data;
            const input = await PlumeCore.sha(pixels);
            const frame = await call(
              {
                type: "frame",
                image: { w, h, pixels },
                inspect: true,
                zoom,
                cx: 0.5,
                cy: 0.5,
              },
              [pixels.buffer],
            );
            c.width = 1536;
            c.height = 864;
            const models = {};
            for (const result of frame.results) {
              const totals = TorsoDraw.marks(c, result, frame.view);
              models[result.key] = {
                ...totals,
                layer: totals.boxes
                  ? c.toDataURL("image/png").split(",")[1]
                  : "",
              };
            }
            scenes[key] = { url, input, w, h, zoom, view: frame.view, models };
            c.width = c.height = 1;
          }
          return { backend, scenes };
        } finally {
          worker.terminate();
        }
      },
      { photos, engine, keys },
    );
    assert.deepEqual(errors, []);
    const files = [
      "torso-core.js",
      "torso-worker.js",
      "torso-draw.js",
      "camera-geometry.js",
      "plume-core.js",
      "onnx-common.js",
      "outputs/torso-layout.json",
      "outputs/plume-assets.json",
      "browser-models.json",
      "research/torso-preview.cjs",
      ...photos.map((p) => p[1]),
    ];
    const pins = Object.fromEntries(files.map((f) => [f, dig(f)]));
    const name = webkit ? "webkit" : "chrome";
    const layers = path.join(folder, "preview-" + name + "-" + engine);
    fs.mkdirSync(layers, { mode: 0o700, recursive: true });
    assert.equal(fs.realpathSync(layers), layers);
    for (const [photo, s] of Object.entries(record.scenes)) {
      for (const [key, m] of Object.entries(s.models)) {
        if (!m.layer) continue;
        assert(photos.some((p) => p[0] === photo) && keys.includes(key));
        const file = photo + "-" + key + ".png";
        const bytes = Buffer.from(compact(m.layer), "base64");
        const location = path.join(layers, file);
        if (fs.existsSync(location)) {
          assert.equal(fs.realpathSync(location), location);
          fs.unlinkSync(location);
        }
        fs.writeFileSync(location, bytes, { mode: 0o600, flag: "wx" });
        m.layer = "outputs/pose-layers/" + file;
        pins[m.layer] = crypto.createHash("sha256").update(bytes).digest("hex");
      }
    }
    const receipt = {
      schema: 2,
      engine: name,
      version: b.version(),
      pins,
      ...record,
    };
    const out = path.join(folder, "preview-" + name + "-" + engine + ".json");
    fs.writeFileSync(out, JSON.stringify(receipt) + "\n", { mode: 0o600 });
    const counts = {};
    for (const [k, v] of Object.entries(record.scenes)) {
      counts[k] = Object.values(v.models).map((m) => [
        m.boxes,
        m.strong,
        m.bins[3] + m.bins[4],
      ]);
    }
    console.log(
      name,
      b.version(),
      record.backend,
      fs.statSync(out).size,
      JSON.stringify(counts),
    );
  } finally {
    await b.close();
  }
}
main().catch((e) => {
  console.error(e);
  process.exitCode = 1;
});
