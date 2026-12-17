// End-to-end ONNX checks against offline.py --profile ceiling.
// Camera input is a generated test pattern only. No device permission is requested.
"use strict";
const assert = require("node:assert/strict"),
  path = require("node:path"),
  fs = require("node:fs");
const { chromium, webkit } = require("playwright-core");
const root = path.resolve(__dirname, "..");
const base = new URL(process.argv[2] || "http://127.0.0.1:8848/");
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
    get = (id) => p.locator("#c" + id);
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
    await p.goto(new URL("ceiling.html?lang=en&view=local", base).href);
    assert(await p.locator('meta[name="edge-local"]').count());
    await get("Start").waitFor();
    assert(
      await p.evaluate(() => window.laboratory?.ok === true),
      "Synthetic stream unavailable. Test cannot access any device.",
    );
    const engine = process.env.TEST_PROVIDER === "gpu" ? "gpu" : "cpu";
    const status = () => get("Live").innerText();
    const wait = async () => {
      await p.waitForFunction(
        () => !cCompare.hidden || !cStart.disabled,
        null,
        { timeout: 55000 },
      );
      assert(await get("Start").isDisabled(), await status());
      assert.match(await status(), /calls/);
      if (engine === "cpu") assert.match(await status(), /^WASM/);
    };
    const blank = async () => {
      assert(await get("Start").isEnabled());
      assert(
        await p.evaluate(
          () =>
            cCompare.hidden &&
            cHeat.hidden &&
            cPixels.hidden &&
            cAgainst.hidden &&
            !cRows.textContent &&
            !cStatusBox.textContent &&
            !cStateA.textContent &&
            !cStateB.textContent &&
            !cFile.value,
        ),
      );
      assert(
        await p.evaluate(() =>
          [cFull, cCanvasA, cCanvasB, cRef, cDecoded, cDiff].every((c) => {
            const d = c
              .getContext("2d")
              .getImageData(0, 0, c.width, c.height).data;
            return !d.some((x, i) => i % 4 !== 3 && x);
          }),
        ),
      );
    };
    const close = async () => {
      await get("Stop").click();
      await blank();
    };
    await get("Engine").selectOption(engine);
    assert.equal(workers.length, 0);
    checkpoint = "bridge";
    await get("Start").click();
    await wait();
    assert(await get("Pixels").isVisible());
    const native = await get("Against").innerText();
    assert.match(native, /IoU/);
    await get("Fix").click();
    await p.waitForFunction(
      () => !cHeat.hidden || !cStart.disabled || !cFix.disabled,
    );
    assert(await get("Heat").isVisible(), await get("PixelHint").innerText());
    assert.match(await get("PixelNumber").innerText(), /maximum/);
    assert.equal(await get("Fixed").getAttribute("aria-pressed"), "true");
    const fixed = await get("Against").innerText();
    assert.match(fixed, /IoU/);
    const provider = (await status()).split(" · ")[0];
    await get("Native").click();
    assert.equal(await get("Native").getAttribute("aria-pressed"), "true");
    assert.equal(await get("Against").locator("thead th").count(), 4);
    await get("Fixed").click();
    assert.equal(await get("Against").innerText(), fixed);
    await get("A").selectOption("axis");
    assert.equal(
      await get("StateA").innerText(),
      await get("StateB").innerText(),
    );
    await close();
    checkpoint = "private image";
    await get("Source").selectOption("movie");
    await get("Model").selectOption("newppe");
    const file = async (name, type, buffer) =>
      get("File").setInputFiles({
        name: "local-test-video-" + name,
        mimeType: type,
        buffer,
      });
    await file(
      "photo.jpg",
      "image/jpeg",
      fs.readFileSync(path.join(root, "media/focus/road.jpg")),
    );
    await get("Start").click();
    await wait();
    assert(
      (await get("Against").isHidden()) && (await get("Pixels").isHidden()),
    );
    assert(await get("Transport").isHidden());
    assert(!(await get("Credit").textContent()));
    assert(!p.url().includes("local-test-video"));
    assert(!p.url().includes("slot="));
    await close();
    checkpoint = "private video";
    await file(
      "clip.mp4",
      "video/mp4",
      fs.readFileSync(path.join(root, "media/focus/bridge.mp4")),
    );
    await get("Start").click();
    await wait();
    assert(await get("Transport").isVisible());
    await get("Seek").evaluate((n) => {
      n.value = 4;
      n.dispatchEvent(new Event("input"));
    });
    await p.waitForFunction(
      () => cClock.textContent.includes("4.00") && cStart.disabled,
    );
    await get("Play").click();
    await p.waitForFunction(
      () => cClock.textContent && parseFloat(cClock.textContent) > 4.05,
    );
    await get("Play").click();
    assert(!p.url().includes("local-test-video"));
    assert(!p.url().includes("&at="));
    await close();
    checkpoint = "damaged file";
    await file("broken.mp4", "video/mp4", Buffer.from("invalid"));
    await get("Start").click();
    await p.waitForFunction(() => !cStart.disabled);
    assert.match(await status(), /Could not read/);
    await blank();
    checkpoint = "camera";
    await get("Source").selectOption("camera");
    await get("Model").selectOption("ppe");
    const modes = [
      "end",
      "mute",
      "inactive",
      "denied",
      "late",
      "no-start",
      "stall",
      "repeated",
      "no-time",
      "hidden",
      "stop",
      "tab",
    ];
    for (const kind of modes) {
      checkpoint = "synthetic " + kind;
      assert(
        await p.evaluate((mode) => {
          laboratory.resolve = null;
          laboratory.scenario = mode;
          return laboratory.ok && laboratory.stubbed();
        }, kind),
      );
      await get("Start").click();
      if (kind === "late") {
        await p.waitForFunction(() => laboratory.resolve != null);
        await get("Stop").click();
        await p.evaluate(() => laboratory.resolve());
      } else if (["denied", "no-start", "stall", "repeated"].includes(kind)) {
        await p.waitForFunction(() => !cStart.disabled);
        assert.match(
          await status(),
          kind === "denied" ? /Could not start/ : /no fresh frame/,
        );
      } else {
        await wait();
        assert(await get("Against").isHidden());
        assert(await get("Pixels").isHidden());
        assert(!p.url().includes("slot="));
        if (kind === "hidden") {
          await p.evaluate(() => {
            Object.defineProperty(document, "hidden", {
              value: true,
              configurable: true,
            });
            document.dispatchEvent(new Event("visibilitychange"));
            delete document.hidden;
          });
        } else if (kind === "stop") await get("Stop").click();
        else if (kind === "tab") {
          await p.locator('[data-tab="lab"]').click();
          await p.locator('[data-tab="local"]').click();
        } else if (kind === "no-time") {
          const first = await status();
          await p.waitForFunction(
            (v) =>
              cLive.textContent !== v && cLive.textContent.includes("calls"),
            first,
          );
          await get("Stop").click();
        } else {
          await p.evaluate((mode) => {
            const r = laboratory.sessions.at(-1);
            (mode === "inactive" ? r.stream : r.track).dispatchEvent(
              new Event(mode === "end" ? "ended" : mode),
            );
          }, kind);
          assert.match(await status(), /no fresh frame/);
        }
      }
      await blank();
      await p.waitForFunction(() =>
        laboratory.sessions.every((r) => r.track.readyState === "ended"),
      );
    }
    assert(
      await p.evaluate(
        (count) =>
          laboratory.pending === count &&
          laboratory.audio.every((a) => a === false) &&
          laboratory.stubbed(),
        modes.length,
      ),
    );
    assert(
      workers.length >= 4 + modes.length &&
        workers.every((u) => u === "/ceiling-worker.js"),
    );
    assert.deepEqual(issues, []);
    console.log(
      browser.browserType().name(),
      browser.version(),
      provider,
      "verified video and reference rerun, image, movie, damaged media,",
      modes.length,
      "synthetic stream tests, no external requests",
    );
  } catch (error) {
    console.error(
      "Failure during",
      checkpoint,
      "·",
      (
        await get("Live")
          .innerText()
          .catch(() => "")
      ).slice(0, 135),
      issues.slice(0, 2),
    );
    throw error;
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
