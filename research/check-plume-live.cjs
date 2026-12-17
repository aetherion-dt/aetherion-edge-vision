// End-to-end ONNX checks against offline.py --profile plume.
// Camera input is a generated test pattern only. No device permission is requested.
"use strict";
const assert = require("node:assert/strict"),
  path = require("node:path"),
  fs = require("node:fs");
const { chromium, webkit } = require("playwright-core");
const root = path.resolve(__dirname, "..");
const assets = require("../outputs/plume-assets.json"),
  scenes = require("../outputs/plume-scenes.json");
const base = new URL(process.argv[2] || "http://127.0.0.1:8846/");
assert(
  base.protocol === "http:" &&
    base.hostname === "127.0.0.1" &&
    base.pathname === "/" &&
    !base.search &&
    !base.hash &&
    !base.username &&
    !base.password,
);
function synthetic() {
  const lab = (window.laboratory = {
    sessions: [],
    pending: 0,
    ok: false,
    scenario: "live",
    audio: [],
  });
  const devices = Object.create(null);
  const fake = async function (constraints) {
    lab.pending++;
    lab.audio.push(constraints.audio);
    const kind = lab.scenario;
    if (kind === "denied") throw new DOMException("Test", "NotAllowedError");
    const c = document.createElement("canvas");
    c.width = 320;
    c.height = 180;
    const g = c.getContext("2d");
    let i = 0;
    const paint = () => {
      g.fillStyle = "#162934";
      g.fillRect(0, 0, 320, 180);
      g.fillStyle = "#fce428";
      g.fillRect(10 + 8 * (i++ % 35), 48, 20, 64);
      g.fillStyle = "#fff";
      g.fillText("SYNTHETIC", 20, 135);
    };
    paint();
    const stream = c.captureStream(12);
    const r = { stream, track: stream.getVideoTracks()[0], c };
    lab.sessions.push(r);
    const id = setInterval(() => {
      if (r.track.readyState === "ended") clearInterval(id);
      else paint();
    }, 65);
    if (kind === "late")
      await new Promise((resolve) => (lab.resolve = resolve));
    return stream;
  };
  Object.defineProperty(devices, "getUserMedia", {
    value: fake,
    configurable: false,
    writable: false,
  });
  Object.defineProperty(navigator, "mediaDevices", {
    value: Object.freeze(devices),
    writable: false,
    configurable: false,
  });
  lab.stubbed = () => navigator.mediaDevices.getUserMedia === fake;
  lab.ok =
    devices.getUserMedia === fake &&
    !!HTMLCanvasElement.prototype.captureStream;
  const proto = HTMLVideoElement.prototype,
    original = proto.requestVideoFrameCallback,
    play = proto.play;
  proto.play = function (...args) {
    if (this.srcObject && lab.scenario === "no-start")
      return new Promise(() => {});
    return play.apply(this, args);
  };
  if (original)
    proto.requestVideoFrameCallback = function (cb) {
      return original.call(this, (time, meta) => {
        if (this.srcObject && lab.scenario === "stall") return;
        if (this.srcObject && lab.scenario === "repeated")
          return cb(time, { mediaTime: 0, presentedFrames: 1 });
        if (this.srcObject && lab.scenario === "no-time")
          return cb(time, {
            mediaTime: 0,
            presentedFrames: meta.presentedFrames,
          });
        cb(time, meta);
      });
    };
}
async function run(browser) {
  const ctx = await browser.newContext({
    viewport: { width: 1490, height: 1100 },
    locale: "en-US",
    reducedMotion: "reduce",
    serviceWorkers: "block",
    permissions: [],
  });
  const p = await ctx.newPage(),
    issues = [],
    workers = [],
    get = (id) => p.locator("#pl" + id);
  p.setDefaultTimeout(33000);
  await ctx.route("**/*", async (r) => {
    const req = r.request(),
      u = new URL(req.url());
    if (["blob:", "data:"].includes(u.protocol)) return r.continue();
    if (
      req.method() !== "GET" ||
      u.origin !== base.origin ||
      req.postData() !== null ||
      u.href.includes("local-test-video")
    ) {
      issues.push("unexpected request");
      return r.abort();
    }
    return r.continue();
  });
  p.on("pageerror", (e) => issues.push(e.message.slice(0, 150)));
  p.on("worker", (w) => workers.push(new URL(w.url()).pathname));
  await p.addInitScript(synthetic);
  let checkpoint = "boot";
  try {
    await p.goto(
      new URL("plume.html?lang=en&view=local&clip=windsor&tick=0", base).href,
    );
    assert(await p.locator('meta[name="edge-local"]').count());
    await get("Start").waitFor();
    assert(
      await p.evaluate(() => window.laboratory?.ok === true),
      "Synthetic stream unavailable. Test cannot access any device.",
    );
    const provider = process.env.TEST_PROVIDER === "auto" ? "auto" : "WASM";
    await get("Engine").selectOption(provider);
    const status = async () => await get("Status").innerText();
    const checkBlank = async () => {
      assert(await get("AShade").isVisible());
      assert(await get("BShade").isVisible());
      for (const side of ["A", "B"])
        assert.equal(
          await get(side + "Result")
            .locator("b")
            .textContent(),
          "—",
        );
      for (const id of ["Current", "LiveMeter", "Reference"])
        assert.equal(await get(id).textContent(), "");
    };
    const ready = async () => {
      await p.waitForFunction(
        () =>
          plStatus.dataset.error === "true" ||
          plStatus.textContent.includes("paused"),
      );
      assert.equal(await status(), "Browser result · paused");
    };
    const clear = async () => {
      await get("Clear").click();
      await checkBlank();
    };
    const readPair = async (names, key, n) => {
      await ready();
      const indices = await get("Reference").locator("b").allTextContents();
      assert.equal(indices.length, 4);
      for (const [i, k] of names.entries()) {
        const source =
          scenes.clips[key].scores[k][
            assets.models[k].outputs.includes("smoke") ? "smoke" : "flame"
          ][n][0];
        const side = i ? "B" : "A";
        assert.equal(indices[i * 2], (source / 10000).toFixed(4));
        assert.equal(
          indices[1 + i * 2],
          await get(side + "Result")
            .locator("b")
            .innerText(),
        );
        assert.match(indices[i * 2 + 1], /^(0|1)\.\d{4}$/);
        assert.match(
          await get(side + "Sub").innerText(),
          provider === "WASM" ? /^WASM$/ : /^(?:WEBGPU\+)?WASM$/,
        );
      }
      assert.equal(await get("Current").innerText(), (n / 5).toFixed(2) + " s");
    };
    checkpoint = "public scene";
    assert.equal(workers.length, 0);
    await get("Start").click();
    await readPair(["smoke", "dual"], "windsor", 0);
    await get("Scrub").fill("3");
    await p.waitForFunction(
      () => plCurrent.textContent === "3.00 s" && plReference.textContent,
    );
    await readPair(["smoke", "dual"], "windsor", 15);
    await get("Overlay").click();
    assert(
      await p.evaluate(() => plACanvas.toDataURL() === plBCanvas.toDataURL()),
    );
    await get("Overlay").click();
    await get("Scrub").fill("3.6");
    await p.waitForFunction(
      () => plCurrent.textContent === "3.60 s" && plReference.textContent,
    );
    await readPair(["smoke", "dual"], "windsor", 18);
    await get("Stream").click();
    await p.waitForFunction(() => parseFloat(plCurrent.textContent) > 3.7);
    assert.equal(await get("Reference").textContent(), "");
    await get("Stream").click();
    await ready();
    assert(await get("Reference").textContent());
    await clear();
    checkpoint = "graph verification";
    await get("BSelect").selectOption("viewer");
    const choose = async (k, f) =>
      p.locator("[data-graph=" + k + "]").setInputFiles(f);
    await choose("viewer", {
      name: "invalid.onnx",
      mimeType: "application/octet-stream",
      buffer: Buffer.alloc(assets.models.viewer.bytes),
    });
    await get("Start").click();
    await p.waitForFunction(() => plStatus.dataset.error === "true");
    assert.match(await status(), /verification failed/);
    await checkBlank();
    await clear();
    if (process.env.TEST_CONVERTED === "yes") {
      checkpoint = "local conversion";
      await get("ASelect").selectOption("viewer640");
      for (const k of ["viewer640", "viewer"])
        await choose(k, path.join(root, "work", "plume", k + ".onnx"));
      await get("LocalClip").selectOption("warehouse");
      await get("Start").click();
      await readPair(["viewer640", "viewer"], "warehouse", 15);
      await clear();
    }
    checkpoint = "file";
    await get("ASelect").selectOption("smoke");
    await get("BSelect").selectOption("dual");
    await p.locator("[data-kind=movie]").click();
    const file = (buf) =>
      get("Movie").setInputFiles({
        name: "local-test-video.mp4",
        mimeType: "video/mp4",
        buffer: buf,
      });
    assert(await get("Start").isDisabled());
    await file(fs.readFileSync(path.join(root, "media", "warehouse.mp4")));
    await get("Start").click();
    await ready();
    assert.equal(await get("Reference").innerText(), "");
    assert(!p.url().includes("local-test-video"));
    assert(!(await p.locator("main").innerText()).includes("local-test-video"));
    await get("Stream").click();
    await p.waitForFunction(() => parseFloat(plCurrent.textContent) > 0.1);
    await get("Stream").click();
    await ready();
    await file(Buffer.from("unusable"));
    await checkBlank();
    await get("Start").click();
    await p.waitForFunction(() => plStatus.dataset.error === "true");
    assert.match(await status(), /decode/);
    await checkBlank();
    await clear();
    const patterns = [
      "denied",
      "late",
      "mute",
      "ended",
      "inactive",
      "hidden",
      "stop",
      "switch",
      "tab",
      "no-time",
      "repeated",
      "no-start",
      "stall",
    ];
    for (const mode of patterns) {
      checkpoint = "synthetic stream " + mode;
      await p.locator("[data-kind=webcam]").click();
      assert(
        await p.evaluate((m) => {
          laboratory.resolve = null;
          laboratory.scenario = m;
          return laboratory.ok && laboratory.stubbed();
        }, mode),
      );
      await get("Start").click();
      if (mode === "late") {
        await p.waitForFunction(() => laboratory.resolve);
        await get("Clear").click();
        await p.evaluate(() => laboratory.resolve());
      } else if (["denied", "no-start", "stall", "repeated"].includes(mode)) {
        await p.waitForFunction(() => plStatus.dataset.error === "true", null, {
          timeout: 12000,
        });
        assert.match(
          await status(),
          mode === "denied" ? /could not start/ : /No fresh frame/,
        );
      } else {
        await p.waitForFunction(
          () =>
            plStatus.dataset.error === "true" ||
            (plAShade.hidden && plLiveMeter.textContent),
        );
        assert.equal(await status(), "Browser inference · running");
        assert.equal(await get("Reference").textContent(), "");
        if (mode === "no-time") {
          const first = await get("LiveMeter").textContent();
          await p.waitForFunction(
            (q) =>
              plLiveMeter.textContent !== q &&
              plLiveMeter.textContent.length > 0,
            first,
            { timeout: 8500 },
          );
          await get("Clear").click();
        } else if (mode === "hidden") {
          await p.evaluate(() => {
            Object.defineProperty(document, "hidden", {
              value: true,
              configurable: true,
            });
            document.dispatchEvent(new Event("visibilitychange"));
            delete document.hidden;
          });
          assert.match(await status(), /hidden/);
        } else if (mode === "stop") await get("Clear").click();
        else if (mode === "switch") await get("ASelect").selectOption("dual");
        else if (mode === "tab") {
          await p.locator("[data-tab=study]").click();
          await get("Probe").waitFor();
          await p.locator("[data-tab=local]").click();
        } else {
          await p.evaluate((m) => {
            const r = laboratory.sessions.at(-1);
            (m === "inactive" ? r.stream : r.track).dispatchEvent(new Event(m));
          }, mode);
          assert.match(await status(), /input stopped/);
        }
      }
      await p.waitForFunction(() =>
        laboratory.sessions.every((r) => r.track.readyState === "ended"),
      );
      await checkBlank();
      await get("ASelect").selectOption("smoke");
    }
    assert(
      await p.evaluate(
        (n) =>
          laboratory.audio.length === n &&
          laboratory.audio.every((v) => v === false),
        patterns.length,
      ),
    );
    assert(
      workers.length >= patterns.length &&
        workers.every((s) => s === "/plume-worker.js"),
    );
    assert.deepEqual(issues, []);
    console.log(
      browser.browserType().name(),
      provider,
      workers.length,
      "real workers, teaching clip, file, checksum failure,",
      patterns.length,
      "synthetic camera scenarios, no external requests",
    );
  } catch (e) {
    console.error(
      checkpoint,
      await p.evaluate(() => [
        laboratory.pending,
        laboratory.stubbed(),
        laboratory.sessions.length,
      ]),
      await get("Status")
        .textContent({ timeout: 1000 })
        .catch(() => "no status"),
      issues.slice(0, 2),
    );
    throw e;
  } finally {
    await ctx.close();
  }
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
