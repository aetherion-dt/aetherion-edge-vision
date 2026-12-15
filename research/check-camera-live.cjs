// Real ONNX worker and browser lifecycle with a Chromium test camera.
// Use offline.py serve --profile all. This is an integration test on loopback,
// not a physical camera, a device benchmark or an accuracy evaluation.
const { chromium } = require("playwright-core");
const assert = require("node:assert/strict");
const base = new URL(process.argv[2] || "http://127.0.0.1:8787/");
assert.equal(base.hostname, "127.0.0.1");
assert.equal(base.protocol, "http:");

function observe() {
  const audit = (window.cameraAudit = {
    counts: [0, 0, 0, 0],
    leaks: 0,
    late: 0,
    muted: false,
    workers: [],
    readers: 0,
    locks: 0,
    opened: 0,
    closed: 0,
    live: new Set(),
    peak: 0,
    times: 0,
    frozen: 0,
    restored: 0,
    wasm: 0,
    track: null,
  });
  document.addEventListener("freeze", () => audit.frozen++);
  addEventListener("pageshow", (e) => {
    if (e.persisted) audit.restored++;
  });
  addEventListener("vision:sample", ({ detail: d }) => {
    audit.counts[d.channel - 1]++;
    if (d.channel !== 4) return;
    if (d.provider === "WASM") audit.wasm++;
    if (audit.muted) audit.late++;
    if (/"wall"|"frameUS"|"deviceId"|"image"|"points"/.test(JSON.stringify(d)))
      audit.leaks++;
  });
  addEventListener("vision:frameclock", ({ detail: d }) => {
    if (d.channel === 4) audit.leaks++;
    else audit.times++;
  });
  window.Worker = class extends Worker {
    constructor(...a) {
      super(...a);
      audit.workers.push(this);
    }
    terminate() {
      this.stopped = true;
      super.terminate();
    }
  };
  // Count ownership only. No pixel reads, device identifiers or recorded frames.
  const Processor = window.MediaStreamTrackProcessor;
  if (!Processor) return;
  window.MediaStreamTrackProcessor = class {
    constructor(options) {
      const source = new Processor(options);
      audit.readers++;
      this.readable = {
        getReader() {
          const reader = source.readable.getReader();
          audit.locks++;
          return {
            async read() {
              const result = await reader.read();
              if (!result.done) {
                const value = result.value;
                audit.live.add(value);
                audit.opened++;
                audit.peak = Math.max(audit.peak, audit.live.size);
                const close = value.close.bind(value);
                value.close = () => {
                  if (!audit.live.delete(value)) audit.leaks++;
                  audit.closed++;
                  close();
                };
              }
              return result;
            },
            cancel: () => reader.cancel(),
            releaseLock() {
              audit.locks--;
              reader.releaseLock();
            },
          };
        },
      };
    }
  };
}

(async () => {
  const b = await chromium.launch({
    channel: "chrome",
    ignoreDefaultArgs: ["--disable-back-forward-cache"],
    args: [
      "--use-fake-device-for-media-stream",
      "--use-fake-ui-for-media-stream",
    ],
  });
  try {
    const p = await b.newPage({
      viewport: { width: 1280, height: 768 },
      locale: "en-US",
      reducedMotion: "reduce",
      serviceWorkers: "block",
    });
    p.setDefaultTimeout(30000);
    const errors = [];
    let weights = 0;
    p.on("pageerror", (e) => errors.push(e.message));
    await p.context().route("**/*", (r) => {
      const req = r.request(),
        u = new URL(req.url());
      if (["blob:", "data:"].includes(u.protocol)) return r.continue();
      if (u.origin !== base.origin || !["GET", "HEAD"].includes(req.method())) {
        errors.push("Unexpected network request");
        return r.abort();
      }
      if (u.pathname.startsWith("/weights/") && u.pathname.endsWith(".onnx"))
        weights++;
      return r.continue();
    });
    await p.addInitScript(observe);
    await p.goto(
      new URL(
        "dispatch.html?clip=cadence&policy=deadline&lang=en&clock=1&measure=1",
        base,
      ).href,
    );
    const source = p.locator("#screens .src").last();
    if (
      !(await p.evaluate(() => typeof MediaStreamTrackProcessor === "function"))
    )
      throw Error(
        "This camera pathway requires a Chrome build exposing MediaStreamTrackProcessor on window",
      );
    await source.selectOption("cam");
    await p.waitForFunction(
      () => document.querySelectorAll("#screens video")[3]?.srcObject?.active,
    );
    await p.evaluate(() => {
      cameraAudit.track = document
        .querySelectorAll("#screens video")[3]
        .srcObject.getVideoTracks()[0];
    });
    await p.click("#start");
    await p.evaluate(() => scrollTo({ top: 0, behavior: "instant" }));
    await p.waitForFunction(
      () =>
        (cameraAudit.counts.every((n) => n > 0) && cameraAudit.wasm >= 3) ||
        !document.querySelector("#start").disabled,
      null,
      { timeout: 90000 },
    );
    assert(await p.isDisabled("#start"));
    const outside = async () =>
      assert(
        await p.evaluate(
          () =>
            document
              .querySelectorAll("#screens video")[3]
              .getBoundingClientRect().top >= innerHeight,
        ),
      );
    await outside();
    const setMute = async (on) =>
      p.evaluate((on) => {
        const f = cameraAudit;
        Object.defineProperty(f.track, "muted", {
          configurable: true,
          get: () => on,
        });
        f.muted = on;
        f.track.dispatchEvent(new Event(on ? "mute" : "unmute"));
        return f.counts[3];
      }, on);
    const prior = await setMute(true);
    await p.waitForFunction(
      () => cameraAudit.locks === 0 && cameraAudit.live.size === 0,
    );
    await p.waitForTimeout(1000);
    assert.equal(await p.evaluate(() => cameraAudit.counts[3]), prior);
    await setMute(false);
    await p.waitForFunction((n) => cameraAudit.counts[3] >= n + 4, prior);
    await outside();
    // On navigation the monitor receives pagehide first. Require a real cache
    // restore so a reload cannot masquerade as a cleanly released session.
    await p.goto(new URL("timing.html?lang=en", base).href);
    await p.goBack({ waitUntil: "commit" });
    await p.waitForFunction(() => window.cameraAudit?.restored === 1);
    await p.waitForFunction(
      () =>
        cameraAudit.frozen &&
        cameraAudit.locks === 0 &&
        cameraAudit.live.size === 0 &&
        cameraAudit.track.readyState === "ended" &&
        cameraAudit.workers.every((w) => w.stopped),
    );
    const result = await p.evaluate(() => {
      const {
        counts,
        leaks,
        late,
        readers,
        locks,
        opened,
        closed,
        peak,
        times,
        frozen,
        restored,
        wasm,
      } = cameraAudit;
      return {
        counts,
        leaks,
        late,
        readers,
        locks,
        opened,
        closed,
        peak,
        times,
        frozen,
        restored,
        wasm,
      };
    });
    assert.equal(result.leaks + result.late + result.locks, 0);
    assert.equal(result.opened, result.closed);
    assert(
      result.peak <= 2 &&
        result.opened >= result.wasm &&
        result.readers >= 2 &&
        result.times > 0,
    );
    assert(result.wasm >= prior + 4);
    assert(weights >= 4, "Use the verified all-profile offline server");
    assert(await p.isEnabled("#start"));
    assert.equal(await p.locator("#frameClock dd").count(), 0);
    assert.equal(await p.locator("#events button").count(), 0);
    assert.equal(await source.inputValue(), "off");
    assert.deepEqual(errors, []);
    console.log(
      "Real WASM, three public channels, one synthetic camera, mute event, offscreen recovery and browser freeze",
      JSON.stringify(result),
    );
  } finally {
    await b.close();
  }
})().catch((e) => {
  console.error(e);
  process.exitCode = 1;
});
