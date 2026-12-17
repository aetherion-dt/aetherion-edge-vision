// Real model requests. Only the checked-in CC0 clip and a synthetic canvas
// ever enter the private input paths. No physical camera is requested.
"use strict";
const assert = require("node:assert/strict");
const path = require("node:path");
const pw = require("playwright-core");
const base = new URL(process.argv[2] || "http://127.0.0.1:8787/");
const publicSite =
  base.href === "https://aetherion-dt.github.io/aetherion-edge-vision/";
assert(publicSite || /^http:\/\/127\.0\.0\.1:\d+\/$/.test(base.href));
const wk = process.env.ENGINE === "webkit",
  gpu = process.env.GPU === "1",
  network = publicSite || process.env.REMOTE_ASSETS === "1";
function instrumentation() {
  const releases = new Set(),
    cameras = new Set(),
    workers = new Set(),
    log = [];
  const Native = window.Worker;
  window.Worker = class extends Native {
    constructor(...args) {
      super(...args);
      workers.add(this);
      this.addEventListener("message", (e) => {
        const { type, results, backend, calls, stage } = e.data;
        if (type === "ready") log.push({ type, backend });
        if (type === "error") log.push({ type, stage });
        if (type === "result")
          log.push({
            type,
            calls,
            keys: results.map((r) => r.key),
            bodyOnly: results.every((r) =>
              r.boxes.every(
                (b) => b.points.length === 12 && !Object.hasOwn(b, "id"),
              ),
            ),
          });
      });
    }
    terminate() {
      workers.delete(this);
      return super.terminate();
    }
  };
  const create = URL.createObjectURL.bind(URL),
    revoke = URL.revokeObjectURL.bind(URL);
  URL.createObjectURL = (blob) => {
    const u = create(blob);
    releases.add(u);
    return u;
  };
  URL.revokeObjectURL = (u) => {
    releases.delete(u);
    return revoke(u);
  };
  let cameraRequests = 0,
    valid = true;
  Object.defineProperty(navigator, "mediaDevices", {
    configurable: true,
    value: {
      async getUserMedia(cfg) {
        cameraRequests++;
        valid = valid && cfg.audio === false && cfg.video === true;
        const c = document.createElement("canvas");
        c.width = 480;
        c.height = 270;
        const ctx = c.getContext("2d");
        let j = 0;
        const stream = c.captureStream(10);
        const track = stream.getVideoTracks()[0];
        cameras.add(track);
        const step = () => {
          if (track.readyState === "ended") return;
          ctx.fillStyle = "#233b4a";
          ctx.fillRect(0, 0, c.width, c.height);
          ctx.fillStyle = "#6bdee4";
          ctx.fillRect((j++ * 9) % 420, 30, 38, 118);
          requestAnimationFrame(step);
        };
        step();
        return stream;
      },
    },
  });
  window.__test = () => ({
    workers: workers.size,
    cameraRequests,
    valid,
    live: [...cameras].filter((t) => t.readyState === "live").length,
    objects: releases.size,
    log,
  });
  window.__hide = () => {
    Object.defineProperty(document, "hidden", {
      get: () => true,
      configurable: true,
    });
    document.dispatchEvent(new Event("visibilitychange"));
    delete document.hidden;
  };
}
async function test() {
  const b = await (wk
    ? pw.webkit.launch()
    : pw.chromium.launch({ channel: "chrome" }));
  const errors = [];
  try {
    const p = await b.newPage({
      viewport: { width: 1350, height: 900 },
      colorScheme: "light",
      serviceWorkers: "block",
    });
    p.setDefaultTimeout(15000);
    const resource = [],
      foreign = [];
    p.on("request", (r) => {
      const u = new URL(r.url());
      if (["blob:", "data:"].includes(u.protocol)) return;
      if (u.origin !== base.origin) {
        if (
          !network ||
          !/(^|\.)hf\.co$|^huggingface\.co$|^cdn\.jsdelivr\.net$/.test(
            u.hostname,
          )
        )
          errors.push(["external", u.hostname]);
        foreign.push(u.hostname);
      }
      resource.push(u.pathname);
      if (!["GET", "HEAD"].includes(r.method()) || r.postData())
        errors.push("request body");
    });
    p.on("pageerror", (e) => errors.push(e.message.slice(0, 130)));
    p.on("response", (r) => {
      if (r.status() >= 400) errors.push(r.status());
    });
    await p.addInitScript(instrumentation);
    await p.goto(new URL("browser.html?study=torso&lang=ko", base).href);
    const log = () => p.evaluate(() => __test());
    const saved = () => p.waitForSelector("#ptStatus[data-tone=saved]");
    const live = async () => {
      await p.waitForFunction(
        () =>
          document.querySelector("#ptStatus").dataset.tone === "live" ||
          !document.querySelector("#ptProblem").hidden,
        null,
        { timeout: 180000 },
      );
      assert(
        await p.isHidden("#ptProblem"),
        (await p.innerText("#ptProblem")) +
          JSON.stringify((await log()).log.slice(-1)),
      );
    };
    const progress = async (n) =>
      p.waitForFunction(
        (n) => __test().log.filter((r) => r.type === "result").length > n,
        n,
        { timeout: 120000 },
      );
    const count = async () =>
      (await log()).log.filter((r) => r.type === "result").length;
    const settled = async () => {
      const state = await log();
      assert.equal(state.workers, 0);
      assert.equal(state.objects, 0);
      assert.equal(state.live, 0);
      assert(state.valid);
      assert(
        !state.log.some((r) => r.type === "error" || r.bodyOnly === false),
      );
    };
    const numbers = () => p.locator("#ptRows .ptNum").allTextContents();
    const settings = async () => {
      if (!(await p.locator("#ptSettings").evaluate((n) => n.open)))
        await p.click("#ptSettings summary");
    };
    const source = (k) => p.click("#ptSource [data-val=" + k + "]");
    await saved();
    assert.equal((await log()).cameraRequests, 0);
    assert.equal(foreign.length, 0);
    await settled();
    assert.deepEqual(await numbers(), ["3 / 4", "2 / 2", "7 / 9"]);
    await settings();
    await p.selectOption("#ptEngine", gpu ? "webgpu" : "wasm");
    assert.equal(await p.isChecked("#ptDoCheck"), false);
    await p.click("#ptGo");
    await live();
    assert.deepEqual(await numbers(), ["4 / 4", "2 / 2", "9 / 9"]);
    const inputEqual = await p.getAttribute("#ptMatch", "data-same");
    assert.equal(inputEqual, wk ? "false" : "true");
    assert.equal(
      (await log()).log.find((a) => a.type === "ready").backend,
      gpu ? "webgpu+wasm" : "wasm",
    );
    const one = await count();
    await p.click("#ptRepeat");
    await progress(one);
    assert.deepEqual(await numbers(), ["3 / 4", "2 / 2", "7 / 9"]);
    await p.click("#ptLens");
    await p.click("#ptLayers [data-val=bones]");
    await p.click("#ptMode [data-val=trio]");
    assert.equal(await count(), one + 1);
    assert.deepEqual(
      (await log()).log.filter((x) => x.type === "result").map((r) => r.calls),
      [3, 15],
    );
    await p.click("#ptStop");
    await saved();
    await settled();
    console.log(
      "Shared frame and 4 shifts OK",
      wk ? "webkit" : "chrome",
      gpu ? "gpu" : "wasm",
      foreign.length,
    );
    if (network || process.env.POSTERS_ONLY === "1") {
      assert.deepEqual(errors, []);
      return;
    }
    // Keep subsequent checks small. They exercise state transitions with real ONNX.
    await settings();
    await p.uncheck("#ptChoices input[value=rf]");
    await p.uncheck("#ptChoices input[value=multi]");
    await source("clip");
    await p.selectOption("#ptClipsPick", "hall");
    await p.click("#ptGo");
    await live();
    await p.waitForSelector("#ptPlay");
    let n = await count();
    await p.click("#ptPlay");
    await progress(n + 1);
    await p.click("#ptPlay");
    await p.locator("#ptPosition").evaluate((el) => {
      el.value = "3.65";
      el.dispatchEvent(new Event("input"));
      el.dispatchEvent(new Event("change"));
    });
    await p.waitForFunction(
      () =>
        parseFloat(document.querySelector("#ptTime").textContent) > 3.4 &&
        !document.querySelector("#ptPlay").disabled,
    );
    n = await count();
    await p.selectOption("#ptZoom", "2");
    await progress(n);
    await p.click("#ptStop");
    await settled();
    console.log("Video, seek and zoom OK");
    await source("file");
    assert(await p.isDisabled("#ptGo"));
    await p.setInputFiles(
      "#ptFile",
      path.resolve(__dirname, "../media/hall.mp4"),
    );
    await p.click("#ptGo");
    await live();
    assert.equal(
      await p.getAttribute("#ptLayers [data-val=bones]", "aria-pressed"),
      "true",
    );
    const boundary = resource.length;
    assert(!p.url().includes("hall.mp4"));
    await p.click("#ptPlay");
    await progress(await count());
    assert.equal(resource.length, boundary);
    await p.evaluate(() => __hide());
    await settled();
    assert(await p.isVisible("#ptProblem"));
    assert.equal(
      await p.locator("#ptFile").evaluate((el) => el.files.length),
      0,
    );
    assert.equal(await p.locator("#ptCanvas").evaluate((el) => el.width), 1);
    console.log("Local file was cleared");
    let camera = false;
    if (
      await p.evaluate(() => !!document.createElement("canvas").captureStream)
    ) {
      await source("camera");
      assert.equal((await log()).cameraRequests, 0);
      await p.click("#ptGo");
      await live();
      await progress(await count());
      const state = await log();
      assert.equal(state.live, 1);
      assert.equal(state.cameraRequests, 1);
      assert(state.valid);
      assert.equal(
        await p.getAttribute("#ptLayers [data-val=bones]", "aria-pressed"),
        "true",
      );
      await p.evaluate(() => __hide());
      await settled();
      camera = true;
      assert.equal(await p.locator("#ptCanvas").evaluate((el) => el.width), 1);
      console.log("Virtual camera cleared");
    }
    await source("still");
    await saved();
    await p.click("#ptGo");
    await p.click("#ptStop");
    await saved();
    await settled();
    assert.deepEqual(errors, []);
    console.log(
      JSON.stringify({
        build: b.version(),
        gpu,
        virtualCamera: camera,
        frames: await count(),
        offOrigin: foreign.length,
        errors: errors.length,
      }),
    );
  } finally {
    await b.close();
  }
}
test().catch((e) => {
  console.error(e);
  process.exitCode = 1;
});
