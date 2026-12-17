const { chromium } = require("playwright-core"),
  assert = require("node:assert/strict"),
  fs = require("node:fs");
// Run from the project root after offline.py serve --profile focus.
// Synthetic capture only. The two input files are credited public examples.
// A loopback origin is mandatory. This test writes no frames or persistent IDs.
const port = process.env.PORT || "8787";
assert.ok(/^\d{1,5}$/.test(port) && +port > 0 && +port < 65536);
const BASE = "http://127.0.0.1:" + port + "/";

const timeout = 55000;
const log = { events: [], requests: [], errors: [] };
function mark(action, obs) {
  console.log(action, JSON.stringify(obs)?.slice(0, 147) || "");
  log.events.push({ action, obs });
}
(async () => {
  const b = await chromium.launch({
    channel: "chrome",
    headless: true,
    args: [
      "--use-fake-device-for-media-stream",
      "--use-fake-ui-for-media-stream",
      "--disable-background-networking",
    ],
  });
  const p = await b.newPage({
    viewport: { width: 1520, height: 1040 },
    acceptDownloads: false,
    serviceWorkers: "block",
  });
  p.setDefaultTimeout(timeout);
  const denied = [];
  await p.route("**/*", (route) => {
    const r = route.request(),
      url = new URL(r.url());
    if (["blob:", "data:"].includes(url.protocol)) return route.continue();
    if (
      url.origin !== new URL(BASE).origin ||
      r.method() !== "GET" ||
      r.postData() ||
      url.href.includes("only-local")
    ) {
      denied.push(r.method());
      return route.abort();
    }
    return route.continue();
  });
  console.log("Chrome", b.version());
  const I = (name) => p.locator("#fl" + name),
    tap = async (name) => I(name).click();
  const waitMode = (mode) =>
    p.waitForFunction(
      (mode) =>
        document.querySelector("#flStatusTag")?.dataset.mode === mode &&
        !document.querySelector("#flRun")?.disabled &&
        document.querySelector("#flBusy")?.hidden,
      mode,
    );
  const status = () =>
    p.evaluate(() =>
      ["StatusTag", "SourceName", "Status", "Change", "Timings"].map(
        (k) => document.querySelector("#fl" + k)?.textContent,
      ),
    );
  const old = () =>
    p.evaluate(() => [
      document.querySelector("#flPins").children.length,
      document.querySelectorAll("#flSides [data-state=empty]").length,
      document.querySelector("#flCurtain").hidden,
      document.querySelector("#flTimings").hidden,
    ]);
  const privateName = "only-local-731.png";
  try {
    p.on("pageerror", (e) => {
      log.errors.push(e.message.slice(0, 155));
      console.log("ERROR", e.stack?.slice(0, 230));
    });
    p.on("request", (r) => {
      let u = new URL(r.url());
      if (u.protocol.startsWith("http"))
        log.requests.push([
          u.host,
          u.pathname.slice(0, 91),
          r.method(),
          !!r.postData(),
        ]);
    });
    log.version = b.version();
    await p.goto(BASE + "focus.html?lang=ko&sample=road&slot=3");
    await waitMode("replayTag");
    assert.equal(await I("Pins").locator("button").count(), 4);
    assert.equal(await I("Side0").getAttribute("data-state"), "absent");
    assert.equal(await I("Side1").getAttribute("data-state"), "helmet");
    assert.equal(
      log.requests.filter(([v, path]) =>
        /weights|runtime|\.onnx|\.wasm/.test(path),
      ).length,
      0,
    );
    mark("direct route", await status());
    await I("Numbers").locator("button").nth(3).click();
    assert.match(p.url(), /slot=4/);
    await tap("Overlay");
    assert.equal(await I("Pins").locator("button").count(), 0);
    await tap("Overlay");
    await tap("Expand");
    await p.keyboard.press("Escape");
    await I("Pins").locator("button").nth(2).click();
    await tap("Run");
    await waitMode("actual");
    mark("real browser AI", await status());
    assert.equal(await I("Side1").getAttribute("data-state"), "helmet");
    await tap("Recorded");
    await waitMode("replayTag");
    await I("Examples").locator("[data-source=bridge]").click();
    await waitMode("replayTag");
    assert.match(await I("Clock").textContent(), /00:09/);
    await tap("Prev");
    await p.waitForFunction(() =>
      document.querySelector("#flClock").textContent.startsWith("00:08"),
    );
    await tap("Next");
    await p.waitForFunction(() =>
      document.querySelector("#flClock").textContent.startsWith("00:09"),
    );
    await tap("Play");
    await p.waitForTimeout(1333);
    await tap("Play");
    mark("bridge pause", await I("Clock").textContent());
    await I("Seek").fill("3");
    await p.waitForTimeout(490);
    assert.match(await I("Clock").textContent(), /00:03/);
    await I("Base").selectOption("wide");
    await I("Model").selectOption("ppe");
    await tap("Run");
    await waitMode("actual");
    await tap("Play");
    await p.waitForTimeout(1702);
    await tap("Play");
    mark("sample stream", await status());
    await I("Examples").locator("[data-source=crew]").click();
    await waitMode("replayTag");
    await I("Model").selectOption("rf");
    await tap("Run");
    await p.waitForTimeout(130);
    await I("Examples").locator("[data-source=road]").click();
    await waitMode("replayTag");
    await p.waitForTimeout(900);
    assert.equal(await I("StatusTag").getAttribute("data-mode"), "replayTag");
    mark("cancel stale RF load", await status());
    await I("Model").selectOption("newppe");
    await I("Base").selectOption("full");
    await I("Picker").setInputFiles({
      name: privateName,
      mimeType: "image/png",
      buffer: Buffer.from(
        "iVBORw0KGgoAAAANSUhEUgAAAAgAAAAICAYAAADED76L",
        "base64",
      ),
    });
    await p.waitForSelector("#flStatus.fl-error");
    assert.deepEqual(await old(), [0, 2, false, true]);
    mark("malformed file clears outputs", await status());
    await I("Picker").setInputFiles({
      name: privateName.replace("png", "jpg"),
      mimeType: "image/jpeg",
      buffer: fs.readFileSync("media/focus/road.jpg"),
    });
    await waitMode("preview");
    await tap("Run");
    await waitMode("actual");
    assert.equal(await I("Share").isDisabled(), true);
    assert.equal(await I("Pins").locator("button").count(), 4);
    assert.equal(p.url(), BASE + "focus.html?lang=ko");
    mark("local file", await status());
    await I("Picker").setInputFiles("media/focus/bridge.mp4");
    await waitMode("preview");
    await I("Seek").fill("5.15");
    await p.waitForTimeout(500);
    await tap("Run");
    await waitMode("actual");
    await tap("Play");
    await p.waitForFunction(() => +document.querySelector("#flSeek").value > 6);
    mark("video in progress", await status());
    await tap("Play");
    await p.waitForTimeout(220);
    mark("video stopped", await status());
    assert(+(await I("Seek").inputValue()) > 5.15);
    await tap("Camera");
    await waitMode("preview");
    await tap("Run");
    await p.waitForSelector('#flStatusTag[data-mode="actual"]');
    mark("Chrome synthetic webcam", await status());
    await tap("Camera");
    assert.deepEqual(await old(), [0, 2, false, true]);
    mark("explicit camera stop", await status());
    await p.evaluate(() => {
      const d = document.createElement("canvas");
      d.width = 900;
      d.height = 540;
      const ctx = d.getContext("2d");
      const a = new Image();
      a.src = "media/focus/road.jpg";
      navigator.mediaDevices.getUserMedia = async ({ audio }) => {
        if (audio !== false) throw Error("request should be silent");
        await a.decode();
        ctx.drawImage(a, 0, 0, 900, 540);
        const stream = (window.testStream = d.captureStream(12));
        window.noFrames = false;
        const timer = setInterval(() => {
          if (!stream.active) {
            clearInterval(timer);
            return;
          }
          if (!window.noFrames) ctx.drawImage(a, 0, 0, 900, 540);
        }, 95);
        return stream;
      };
    });
    await tap("Camera");
    await waitMode("preview");
    await tap("Run");
    await p.waitForFunction(
      () =>
        document.querySelector("#flStatusTag").dataset.mode === "actual" &&
        document.querySelector("#flNumbers").children.length > 0,
    );
    mark("camera with known public image", await status());
    await p.evaluate(() => window.testStream.getTracks()[0].stop());
    await p.waitForTimeout(650);
    assert.deepEqual(await old(), [0, 2, false, true]);
    await p.waitForTimeout(820);
    assert.deepEqual(await old(), [0, 2, false, true]);
    mark("camera disconnected, no stale boxes", await status());
    await tap("Camera");
    await waitMode("preview");
    await tap("Run");
    await p.evaluate(() => {
      Object.defineProperty(document, "hidden", {
        value: true,
        configurable: true,
      });
      document.dispatchEvent(new Event("visibilitychange"));
    });
    await p.waitForTimeout(600);
    assert.equal(await p.evaluate(() => window.testStream.active), false);
    assert.deepEqual(await old(), [0, 2, false, true]);
    await p.evaluate(() => {
      delete document.hidden;
    });
    mark("tab hidden stops tracks and clears data", await status());
    const cameraAgain = async () => {
      await tap("Camera");
      await waitMode("preview");
      assert.equal(await I("Pins").locator("button").count(), 0);
      await tap("Run");
      await p.waitForFunction(
        () =>
          document.querySelector("#flStatusTag").dataset.mode === "actual" &&
          document.querySelector("#flNumbers").children.length > 0,
      );
    };
    // Deliberately keep the track live while the producer stops drawing.
    // currentTime continues to advance. No event or URL fakes a disconnect.
    await cameraAgain();
    await p.evaluate(() => {
      window.noFrames = true;
    });
    await p.waitForTimeout(1100);
    assert.equal(await p.evaluate(() => window.testStream.active), true);
    await p.waitForFunction(() => !window.testStream.active, undefined, {
      timeout: 3300,
    });
    assert.deepEqual(await old(), [0, 2, false, true]);
    await p.waitForTimeout(650);
    assert.deepEqual(await old(), [0, 2, false, true]);
    mark("no delivered frames, live clock cleared", await status());
    await cameraAgain();
    await p.evaluate(() => document.dispatchEvent(new Event("freeze")));
    await p.waitForTimeout(500);
    assert.deepEqual(await old(), [0, 2, false, true]);
    assert.equal(await p.evaluate(() => window.testStream.active), false);
    mark("simulated freeze, cleared until manual restart", await status());
    // Exercise the presentation-count fallback on a decoded stream.
    await p.evaluate(() =>
      Object.defineProperty(
        HTMLVideoElement.prototype,
        "requestVideoFrameCallback",
        { value: undefined, configurable: true },
      ),
    );
    await cameraAgain();
    await p.evaluate(() => {
      window.testStream.getVideoTracks()[0].enabled = false;
    });
    await p.waitForTimeout(540);
    assert.deepEqual(await old(), [0, 2, false, true]);
    assert.equal(await p.evaluate(() => window.testStream.active), false);
    mark("disabled track with fallback counter", await status());
    const storage = await p.evaluate(() =>
      JSON.stringify([
        localStorage,
        sessionStorage,
        document.body.textContent.includes("only-local-731"),
      ]),
    );
    assert(
      !storage.includes("only-local") &&
        !storage.includes("blob:") &&
        !storage.includes("true]") &&
        !storage.includes("frameData"),
    );
    assert(
      !log.requests.some(
        ([v, path, m, body]) =>
          m !== "GET" || body || path.includes("only-local"),
      ),
    );
    assert.equal(log.errors.length, 0);
    assert.deepEqual(denied, []);
    console.log(
      "PASS",
      log.events.length,
      "steps,",
      log.requests.length,
      "GET requests on loopback only",
    );
  } catch (e) {
    console.error(
      "STOP",
      e.message.slice(0, 297),
      await status().catch(() => []),
    );
    process.exitCode = 1;
  } finally {
    await b.close();
  }
})().catch((e) => {
  console.error(e.message);
  process.exitCode = 1;
});
