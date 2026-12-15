// Public camera self-test against offline.py serve --profile all. No permissions
// or video files. The only input is a generated test pattern. Use real ONNX.
const { chromium } = require("playwright-core");
const assert = require("node:assert/strict");
const base = new URL(process.argv[2] || "http://127.0.0.1:8787/");
assert.equal(base.hostname, "127.0.0.1");
assert.equal(base.protocol, "http:");
function privacy() {
  const audit = (window.signalAudit = {
    devices: 0,
    frames: 0,
    clock: 0,
    workers: [],
    streams: [],
  });
  for (const name of ["getUserMedia", "enumerateDevices"]) {
    navigator.mediaDevices[name] = async () => {
      audit.devices++;
      throw Error("Synthetic inputs only");
    };
  }
  addEventListener("vision:sample", ({ detail }) => {
    if (detail.channel === 1 && detail.provider === "WASM") audit.frames++;
  });
  addEventListener("vision:frameclock", () => audit.clock++);
  window.Worker = class extends Worker {
    constructor(...args) {
      super(...args);
      audit.workers.push(this);
    }
    terminate() {
      this.done = true;
      super.terminate();
    }
  };
  const capture = HTMLCanvasElement.prototype.captureStream;
  if (location.search.includes("unsupported"))
    HTMLCanvasElement.prototype.captureStream = undefined;
  else
    HTMLCanvasElement.prototype.captureStream = function (...args) {
      const s = capture.apply(this, args);
      audit.streams.push(s);
      return s;
    };
}
(async () => {
  const b = await chromium.launch({
    channel: "chrome",
    args: ["--use-fake-device-for-media-stream"],
  });
  try {
    const p = await b.newPage({
      locale: "en-US",
      serviceWorkers: "block",
      reducedMotion: "reduce",
    });
    p.setDefaultTimeout(15000);
    let weights = 0;
    const errors = [];
    p.on("pageerror", (e) => errors.push(e.message));
    await p.context().route("**/*", (r) => {
      const req = r.request(),
        u = new URL(req.url());
      if (["data:", "blob:"].includes(u.protocol)) return r.continue();
      if (
        u.origin !== base.origin ||
        !["GET", "HEAD"].includes(req.method()) ||
        /\.(mp4|png|jpe?g|webm)$/.test(u.pathname)
      ) {
        errors.push("Unexpected media, upload or external request");
        return r.abort();
      }
      if (u.pathname.startsWith("/weights/") && u.pathname.endsWith(".onnx"))
        weights++;
      return r.continue();
    });
    await p.addInitScript(privacy);
    const phase = (state) =>
      p.waitForFunction(
        (s) => document.getElementById("cameraCheck").dataset.phase === s,
        state,
      );
    const stats = () =>
      p.evaluate(() =>
        ["generated", "results", "runs", "skipped", "recovery"].map(
          (k) => document.getElementById("sc-" + k).textContent,
        ),
      );
    const audit = () =>
      p.evaluate(() => {
        const a = signalAudit;
        return [
          a.devices,
          a.clock,
          a.frames,
          a.workers.filter((w) => !w.done).length,
          a.streams.filter((s) => s.active).length,
        ];
      });
    const verifyLinks = async (l) => {
      const lang = l === "en" ? "" : "." + l;
      await p.selectOption("#locale", l);
      await p.waitForFunction(
        (lang) =>
          document
            .querySelector("#sc-doc")
            .href.endsWith("camera-check" + lang + ".md"),
        lang,
      );
      assert.equal(
        await p.locator("#sc-back").getAttribute("href"),
        "dispatch.html?lang=" + l,
      );
      assert.equal(
        await p.locator("#sc-clock").getAttribute("href"),
        "timing.html?lang=" + l + "#viewport-test",
      );
      assert.equal(await p.evaluate(() => document.documentElement.lang), l);
    };
    const link = new URL("dispatch.html?clip=signal&measure=1&lang=en", base);
    await p.goto(link.href);
    await phase("ready");
    for (const l of ["en", "ja", "ko"]) {
      await verifyLinks(l);
      for (const w of [320, 390, 748, 1120, 1480, 1640]) {
        await p.setViewportSize({ width: w, height: 960 });
        assert(
          await p.evaluate(
            () =>
              document.documentElement.scrollWidth <= innerWidth + 1 &&
              [
                ...document.querySelectorAll(
                  "#cameraCheck button,#cameraCheck a,#cameraCheck dd",
                ),
              ].every((n) => n.scrollWidth <= n.clientWidth + 2),
          ),
        );
      }
      await p.click("#theme");
    }
    await p.focus("#sc-pause");
    await p.keyboard.press("Space");
    await phase("interrupted");
    const frozen = await stats();
    assert.equal(frozen[1], "0");
    await p.waitForTimeout(410);
    assert.deepEqual(await stats(), frozen);
    assert(await p.isDisabled("#start"));
    await p.keyboard.press("Enter");
    await phase("ready");
    assert.deepEqual(await audit(), [0, 0, 0, 0, 1]);
    assert.equal(weights, 0);
    await p.click("#start");
    await p.waitForFunction(
      () =>
        signalAudit.frames >= 4 || !document.getElementById("start").disabled,
      null,
      { timeout: 90000 },
    );
    assert(weights >= 1);
    await phase("running");
    for (const [id, state, lang] of [
      ["#sc-pause", "interrupted", "ja"],
      ["#sc-connect", "detached", "ko"],
    ]) {
      await p.click(id);
      await phase(state);
      const before = await stats();
      assert.equal(before[4], "—");
      await verifyLinks(lang);
      await p.waitForTimeout(650);
      const after = await stats();
      assert.deepEqual(after.slice(0, 3), before.slice(0, 3));
      assert.equal(after[2], "0");
      assert.equal((await audit())[4], id === "#sc-pause" ? 1 : 0);
      await p.click(id);
      await phase("recovered");
      const restored = await stats();
      assert(+restored[1] > +before[1] && +restored[0] > +before[0]);
      assert.match(restored[4], /^\d+ ms$/);
      // The counter can advance between two separate Playwright calls.
      const proof = await p.evaluate(() => [
        signalAudit.devices,
        signalAudit.clock,
        signalAudit.frames -
          Number(document.querySelector("#sc-results").textContent),
        signalAudit.workers.filter((w) => !w.done).length,
        signalAudit.streams.filter((s) => s.active).length,
      ]);
      assert.deepEqual(proof, [0, 0, 0, 1, 1]);
    }
    assert.equal(await p.locator("#events button").count(), 0);
    assert.equal(await p.locator("#sc-steps .sc-done").count(), 3);
    assert((await p.locator("#sc-output .sc-filled").count()) > 0);
    await p.click("#stop");
    await phase("cleared");
    assert.deepEqual(await stats(), ["0", "0", "0", "0", "—"]);
    assert.equal(await p.locator(".sc-filled").count(), 0);
    assert.deepEqual((await audit()).slice(3), [0, 0]);
    await p.click("#sc-connect");
    await phase("ready");
    assert.equal((await stats())[1], "0");
    await p.click("#stop");
    await phase("cleared");
    const before = weights;
    await p.goto(link.href + "&unsupported=1");
    await phase("signalFailure");
    for (const k of ["#start", "#sc-pause", "#sc-connect"])
      assert(await p.isDisabled(k));
    assert.deepEqual(await audit(), [0, 0, 0, 0, 0]);
    assert.equal(weights, before);
    assert.deepEqual(errors, []);
    console.log(
      "Generated input, actual WASM updates, 18 layouts, keyboard, pause, reconnect, reset, unsupported stream and no device requests passed.",
    );
  } finally {
    await b.close();
  }
})().catch((e) => {
  console.error(e);
  process.exitCode = 1;
});
