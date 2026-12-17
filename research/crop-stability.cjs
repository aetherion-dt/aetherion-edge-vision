// One local CPU browser pass. Use a verified offline server with profile all.
// FFmpeg sends raw frames to memory. Only aggregate counts and hashes reach disk.
"use strict";
const { chromium } = require("playwright-core");
const fs = require("node:fs"),
  path = require("node:path"),
  crypto = require("node:crypto");
const { spawn, execFileSync } = require("node:child_process");
const { once } = require("node:events");
const assert = require("node:assert/strict");
const root = path.resolve(__dirname, "..");
const work = path.join(root, "work");
const pin = "c6d69baf1e0d902ba8e3f071e85d4b985c3eca325d4a9f0f34f3dc60113788e8";
const read = (name) => fs.readFileSync(path.join(root, name));
const digest = (v) => crypto.createHash("sha256").update(v).digest("hex");
const scriptNames = [
  "research/crop-stability.cjs",
  "camera-geometry.js",
  "camera-worker.js",
  "research/check-camera-geometry.cjs",
  "plume-core.js",
];
const hashes = () =>
  Object.fromEntries(scriptNames.map((name) => [name, digest(read(name))]));
const runtime = [
  "ort.min.js",
  "ort-wasm-simd-threaded.mjs",
  "ort-wasm-simd-threaded.wasm",
];
function frozen() {
  const raw = read("research/crop-stability-plan.json");
  assert.equal(digest(raw), pin);
  const rules = JSON.parse(raw);
  for (const [file, hash] of Object.entries(rules.pins))
    assert.equal(digest(read(file)), hash);
  return rules;
}
function launch(file) {
  const child = spawn(
    "ffmpeg",
    [
      "-v",
      "error",
      "-nostdin",
      "-protocol_whitelist",
      "file",
      "-format_whitelist",
      "mov",
      "-threads",
      "1",
      "-i",
      path.join(root, file),
      "-map",
      "0:v:0",
      "-an",
      "-sn",
      "-dn",
      "-filter_threads",
      "1",
      "-fps_mode",
      "passthrough",
      "-threads:v",
      "1",
      "-f",
      "rawvideo",
      "-pix_fmt",
      "rgba",
      "pipe:1",
    ],
    { stdio: ["ignore", "pipe", "inherit"] },
  );
  return { child, exit: once(child, "close") };
}
async function* frames(child, n) {
  const bytes = 960 * 540 * 4;
  let f = Buffer.alloc(bytes),
    offset = 0,
    index = 0;
  for await (const chunk of child.stdout) {
    let p = 0;
    while (p < chunk.length) {
      const k = Math.min(bytes - offset, chunk.length - p);
      chunk.copy(f, offset, p, p + k);
      offset += k;
      p += k;
      if (offset === bytes) {
        assert(index < n);
        index++;
        yield f;
        offset = 0;
        f = Buffer.alloc(bytes);
      }
    }
  }
  assert.equal(index, n);
  assert.equal(offset, 0);
}
function counts(v) {
  // Write numbers only. Discard individual prediction digests after aggregation.
  assert.deepEqual(Object.keys(v).sort(), [
    "bins",
    "boxes",
    "matched",
    "torsos",
  ]);
  return ["boxes", "torsos", "matched", "bins"].map((k, i) => {
    const list = v[k];
    assert(
      Array.isArray(list) &&
        list.length === [5, 5, 4, 5][i] &&
        list.every((a) => Number.isInteger(a) && a >= 0 && a <= 8400),
    );
    return list;
  });
}
async function run() {
  const base = new URL(process.argv[2]),
    tag = process.argv[3];
  assert(
    base.origin === "http://127.0.0.1:" + base.port &&
      base.port &&
      base.href === base.origin + "/",
  );
  assert(typeof tag === "string" && /^crop-[a-z0-9-]{1,32}$/.test(tag));
  assert.equal(fs.realpathSync(work), work);
  const dest = path.join(work, tag);
  assert(!fs.existsSync(dest));
  const plan = frozen(),
    code = hashes();
  execFileSync(process.execPath, [
    path.join(root, "research/check-camera-geometry.cjs"),
  ]);
  const ff = execFileSync("ffmpeg", ["-version"], { encoding: "utf8" }).split(
    /\s+/,
  )[2];
  assert.equal(ff, "8.1.1");
  const models = JSON.parse(read("browser-models.json"));
  const keys = Object.keys(plan.models);
  const allowed = new Set([
    "/camera-worker.js",
    "/camera-geometry.js",
    "/plume-core.js",
    "/onnx-common.js",
    "/browser-models.json",
    ...runtime.map((file) => "/runtime/" + file),
    ...keys.map((k) => "/weights/" + models[k][0]),
  ]);
  const browser = await chromium.launch({ channel: "chrome" });
  const failures = [];
  let decoder = null,
    slot = null;
  try {
    const context = await browser.newContext({
      serviceWorkers: "block",
      locale: "en-US",
    });
    const page = await context.newPage();
    page.on("pageerror", (e) => failures.push(e.name));
    const routeRoot = "/crop-reader";
    await context.route("**/*", async (route) => {
      const req = route.request(),
        u = new URL(req.url());
      if (u.protocol === "blob:") return route.continue();
      if (
        u.origin === base.origin &&
        u.href === base.origin + u.pathname &&
        req.method() === "GET" &&
        !req.postDataBuffer()
      ) {
        if (u.pathname === routeRoot)
          return route.fulfill({
            contentType: "text/html",
            body: "<!doctype html><html><body>Local pixel reader</body></html>",
          });
        if (slot && u.pathname === routeRoot + "/" + slot.index && !slot.sent) {
          slot.sent = true;
          return route.fulfill({
            contentType: "application/octet-stream",
            headers: { "cache-control": "no-store" },
            body: slot.bytes,
          });
        }
        if (allowed.has(u.pathname)) return route.continue();
      }
      failures.push("Unexpected request");
      return route.abort();
    });
    await page.goto(base.origin + routeRoot);
    await page.evaluate(async (keys) => {
      const worker = new Worker("./camera-worker.js");
      let serial = 0;
      const send = (command, transfer = []) =>
        new Promise((ok, fail) => {
          const current = ++serial;
          const timer = setTimeout(
            () => fail(Error("No local worker reply")),
            90000,
          );
          worker.onerror = () => {
            clearTimeout(timer);
            fail(Error("Worker unavailable"));
          };
          worker.onmessage = ({ data }) => {
            if (data.type === "progress") return;
            clearTimeout(timer);
            if (data.serial !== current || data.type === "error")
              fail(Error("Check " + data.stage));
            else ok(data);
          };
          worker.postMessage({ ...command, serial: current }, transfer);
        });
      const init = await send({ type: "init", keys, engine: "wasm" });
      if (init.type !== "ready" || init.engine !== "wasm")
        throw Error("Unexpected engine");
      window.step = async (i) => {
        const source = await fetch("/crop-reader/" + i, { cache: "no-store" });
        if (!source.ok) throw Error("Missing pixels");
        const pixels = new Uint8Array(await source.arrayBuffer());
        const data = await send(
          { type: "probe", image: { w: 960, h: 540, pixels } },
          [pixels.buffer],
        );
        if (data.type !== "counts") throw Error("Unexpected response");
        return [data.wide, data.crop];
      };
    }, keys);
    assert.deepEqual(failures, []);
    const pixels = crypto.createHash("sha256"),
      outputs = crypto.createHash("sha256");
    const rows = [];
    decoder = launch(plan.source.sample);
    for await (const data of frames(decoder.child, plan.source.frames)) {
      pixels.update(data);
      slot = { index: rows.length, sent: false, bytes: data };
      const answer = await page.evaluate((i) => window.step(i), slot.index);
      assert(slot.sent);
      slot = null;
      assert.deepEqual(failures, []);
      assert.equal(answer.length, 2);
      rows.push(
        answer.map((pair) => {
          assert.deepEqual(
            pair.map((obj) => obj.key),
            keys,
          );
          return pair.map((row) => {
            assert.match(row.checksum, /^[a-f0-9]{64}$/);
            outputs.update(Buffer.from(row.checksum, "hex"));
            return counts(row.summary);
          });
        }),
      );
      data.fill(0);
      if (rows.length % 25 === 0)
        console.log("Validated", rows.length, "of", plan.source.frames);
    }
    assert.deepEqual(await decoder.exit, [0, null]);
    await context.close();
    assert.deepEqual(failures, []);
    assert.deepEqual(code, hashes());
    frozen();
    const record = {
      schema: 1,
      plan: pin,
      code,
      chrome: browser.version(),
      node: process.versions.node,
      platform: process.platform,
      arch: process.arch,
      ffmpeg: ff,
      playwright: require("playwright-core/package.json").version,
      engine: "wasm",
      threads: 1,
      rgba: pixels.digest("hex"),
      outputs: outputs.digest("hex"),
      rows,
    };
    fs.mkdirSync(dest, { mode: 0o700 });
    const raw = JSON.stringify(record) + "\n";
    fs.writeFileSync(path.join(dest, "counts.json"), raw, {
      flag: "wx",
      mode: 0o600,
    });
    console.log("Counts SHA-256", digest(raw));
  } finally {
    if (decoder && decoder.child.exitCode === null) decoder.child.kill();
    await browser.close();
  }
}
run().catch((e) => {
  console.error(e);
  process.exitCode = 1;
});
