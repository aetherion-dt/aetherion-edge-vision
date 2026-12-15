// Local fault injection. Synthetic camera, delayed model replies and one
// bundled video via the file picker. Nothing here measures model accuracy.
const { chromium } = require("playwright-core");
const assert = require("node:assert/strict");
const fs = require("node:fs");
const base = new URL(process.argv[2] || "http://127.0.0.1:8787/");
assert.equal(base.hostname, "127.0.0.1");
assert.equal(base.protocol, "http:");

function syntheticInputs() {
  const f = (window.interruptions = {
    mode: "allow",
    requests: [],
    replies: [],
    workers: [],
    revoked: [],
    samples: 0,
    discarded: 0,
    clocks: 0,
    leaked: 0,
    wallOffset: 0,
  });
  const now = Date.now;
  Date.now = () => now() + f.wallOffset;
  const media = navigator.mediaDevices;
  const mockCamera = media.getUserMedia.bind(media);
  media.enumerateDevices = async () => [
    {
      kind: "videoinput",
      deviceId: "fixture-hidden-id",
      label: "fixture-hidden-label",
    },
  ];
  media.getUserMedia = async ({ video, audio }) => {
    if (!video || audio !== false) {
      f.leaked++;
      throw Error("Unexpected media request");
    }
    if (f.mode === "deny")
      throw new DOMException("fixture-hidden-error", "NotAllowedError");
    const stream = await mockCamera({ video: true, audio: false });
    const request = { track: stream.getVideoTracks()[0] };
    f.requests.push(request);
    if (f.mode === "defer")
      await new Promise((resolve) => {
        request.release = resolve;
      });
    return stream;
  };
  f.mute = (value) => {
    const track = f.requests.at(-1).track;
    Object.defineProperty(track, "muted", {
      configurable: true,
      get: () => value,
    });
    track.dispatchEvent(new Event(value ? "mute" : "unmute"));
  };
  const revoke = URL.revokeObjectURL.bind(URL);
  URL.revokeObjectURL = (url) => {
    f.revoked.push(url);
    revoke(url);
  };
  for (const name of ["sample", "boundary", "discard", "frameclock"]) {
    addEventListener("vision:" + name, ({ detail }) => {
      if (name === "sample") f.samples++;
      if (name === "discard") f.discarded++;
      if (name === "frameclock") f.clocks++;
      if (
        /fixture-hidden|"wall"|"deviceId"|"frameUS"|"image"|"points"|"track"/i.test(
          JSON.stringify(detail),
        )
      )
        f.leaked++;
    });
  }
  window.Worker = class {
    constructor() {
      f.workers.push(this);
    }
    postMessage(job) {
      const send = (data) => this.onmessage({ currentTarget: this, data });
      if (!job.frame) {
        queueMicrotask(() => send({ ready: true }));
        return;
      }
      job.frame.close();
      f.replies.push(() =>
        send({
          boxes: [],
          provider: "WASM",
          ms: 1,
          completed: performance.timeOrigin + performance.now(),
        }),
      );
    }
    fail() {
      this.onerror({ currentTarget: this, message: "Synthetic failure" });
    }
    terminate() {
      this.closed = true;
    }
  };
}

(async () => {
  const browser = await chromium.launch({
    channel: "chrome",
    args: [
      "--use-fake-device-for-media-stream",
      "--use-fake-ui-for-media-stream",
    ],
  });
  try {
    const p = await browser.newPage({
      locale: "en-US",
      serviceWorkers: "block",
      reducedMotion: "reduce",
      viewport: { width: 1280, height: 900 },
    });
    p.setDefaultTimeout(15000);
    const errors = [];
    p.on("pageerror", (e) => errors.push(e.message));
    await p.context().route("**/*", (r) => {
      const req = r.request(),
        u = new URL(req.url());
      if (
        (u.origin !== base.origin && u.protocol !== "blob:") ||
        !["GET", "HEAD"].includes(req.method()) ||
        /fixture-hidden|\.(onnx|wasm)$/.test(u.href)
      ) {
        errors.push("network");
        return r.abort();
      }
      return r.continue();
    });
    await p.addInitScript(syntheticInputs);
    const card = p.locator("#screens .card2").last();
    const source = card.locator(".src"),
      badge = card.locator(".badgeLive");
    const probe = () =>
      p.evaluate(() => {
        const f = interruptions;
        return [f.samples, f.discarded, f.clocks, f.replies.length];
      });
    const ready = () =>
      p.waitForFunction(() => interruptions.replies.length === 1);
    const answer = async (kind) => {
      await ready();
      const [samples, discards, clocks] = await probe();
      await p.evaluate(() => interruptions.replies.shift()());
      assert.deepEqual(
        (await probe()).slice(0, 3),
        [samples + (kind === "show"), discards + (kind === "drop"), clocks],
        kind,
      );
    };
    const checkPrivacy = async () => {
      const state = await p.evaluate(() => ({
        url: location.href,
        local: { ...localStorage },
        session: { ...sessionStorage },
        errors: interruptions.leaked,
        clocks: interruptions.clocks,
        privateClock: document.querySelectorAll("#frameClock dd").length,
        leakedText: document.getElementById("state").textContent,
      }));
      assert.equal(state.errors + state.clocks + state.privateClock, 0);
      assert(
        !/fixture-hidden|blob:|base64,|data:image/.test(JSON.stringify(state)),
      );
    };
    const begin = async () => {
      await p.goto(
        new URL(
          "dispatch.html?lang=en&clip=cadence&layout=one&clock=1&measure=1",
          base,
        ).href,
      );
      await p.waitForFunction(() =>
        document
          .querySelectorAll("#screens select.src")[3]
          ?.querySelector('option[value="fixture-hidden-id"]'),
      );
      await p.selectOption("#locale", "en");
    };
    const connect = async () => {
      await source.selectOption("fixture-hidden-id");
      await p.waitForFunction(
        () => document.querySelectorAll("#screens video")[3].srcObject?.active,
      );
      if (await p.isEnabled("#start")) await p.click("#start");
      await ready();
    };
    const stopped = async () => {
      await p.waitForFunction(() =>
        interruptions.requests.every((r) => r.track.readyState === "ended"),
      );
      assert(
        await p.evaluate(() => interruptions.workers.every((w) => w.closed)),
      );
      assert(
        await p.evaluate(() =>
          [...document.querySelectorAll("#screens video")].every(
            (v) => !v.srcObject && !v.hasAttribute("src"),
          ),
        ),
      );
      assert.equal(await p.locator("#events button").count(), 0);
      assert.equal(await card.locator("output").innerText(), "—");
      await checkPrivacy();
    };
    await begin();
    await p.evaluate(() => (interruptions.mode = "deny"));
    await source.selectOption("cam");
    const words = [
      ["en", "Camera access blocked"],
      ["ko", "카메라 권한 없음"],
      ["ja", "カメラの使用が許可されていません"],
    ];
    for (const [lang, label] of words) {
      await p.selectOption("#locale", lang);
      await p.waitForFunction(
        (label) =>
          document.querySelectorAll("#screens .badgeLive")[3].textContent ===
          label,
        label,
      );
      assert.equal(await source.inputValue(), "off");
      await checkPrivacy();
    }
    // An unresolved permission request cannot resurrect a stopped input.
    for (const reason of ["stop", "replace", "worker", "freeze"]) {
      await begin();
      await p.evaluate(() => (interruptions.mode = "defer"));
      await source.selectOption("cam");
      await p.waitForFunction(() => !!interruptions.requests[0]?.release);
      await p.click("#start");
      if (reason === "stop") await p.click("#stop");
      if (reason === "replace") await source.selectOption("off");
      if (reason === "worker")
        await p.evaluate(() => interruptions.workers.at(-1).fail());
      if (reason === "freeze")
        await p.evaluate(() => document.dispatchEvent(new Event("freeze")));
      await p.evaluate(() => interruptions.requests[0].release());
      await p.waitForFunction(
        () => interruptions.requests[0].track.readyState === "ended",
      );
      assert.equal(await source.inputValue(), "off");
      if (reason === "replace") await p.click("#stop");
      await stopped();
    }
    await begin();
    await connect();
    await answer("show");
    await ready();
    await p.evaluate(() => interruptions.mute(true));
    assert.equal(await badge.innerText(), "Camera feed paused");
    assert.equal(await card.locator("output").innerText(), "—");
    await answer("drop");
    await p.waitForTimeout(450);
    assert.equal((await probe())[3], 0);
    await p.evaluate(() => interruptions.mute(false));
    await answer("show");
    await ready();
    // A pause and recovery can both finish while a worker is occupied.
    await p.evaluate(() => {
      interruptions.mute(true);
      interruptions.mute(false);
    });
    await answer("drop");
    await answer("show");
    await checkPrivacy();
    await ready();
    await p.evaluate(() =>
      interruptions.requests.at(-1).track.dispatchEvent(new Event("ended")),
    );
    await answer("drop");
    assert.equal(await source.inputValue(), "off");
    assert.equal(await badge.innerText(), "Camera disconnected");
    await connect();
    await answer("show");
    await ready();
    await p.evaluate(() => interruptions.requests.at(-1).track.stop());
    await p.waitForFunction(
      () => document.querySelectorAll("#screens .src")[3].value === "off",
    );
    await answer("drop");
    assert.equal(await badge.innerText(), "Camera disconnected");
    await connect();
    await answer("show");
    await ready();
    await p.evaluate(() => document.dispatchEvent(new Event("freeze")));
    await answer("ignore");
    await stopped();
    assert.match(await p.innerText("#state"), /Page suspended/);
    // The browser must not reopen a camera on its own.
    await p.evaluate(() => document.dispatchEvent(new Event("resume")));
    await stopped();
    await connect();
    await answer("show");
    await p.click("#stop");
    await stopped();
    // Delay the first result, when no previous sample exists to time out.
    await begin();
    await connect();
    await p.waitForTimeout(3700);
    await answer("drop");
    assert.equal(await card.locator("output").innerText(), "—");
    await answer("show");
    await ready();
    await p.evaluate(() => (interruptions.wallOffset += 5000));
    await answer("drop");
    assert.equal(await card.locator("output").innerText(), "—");
    await answer("show");
    await ready();
    await p.evaluate(() => interruptions.workers.at(-1).fail());
    await answer("ignore");
    await stopped();
    // Select a bundled file under a distinctive name. Never read user files.
    for (const reason of ["worker", "freeze", "stop", "pagehide"]) {
      await begin();
      await card.locator('input[type="file"]').setInputFiles({
        name: "fixture-hidden-filename.mp4",
        mimeType: "video/mp4",
        buffer: fs.readFileSync("media/forward.mp4"),
      });
      await p.waitForFunction(() =>
        document.querySelectorAll("#screens video")[3].src.startsWith("blob:"),
      );
      const src = await card.locator("video").evaluate((v) => v.src);
      await p.click("#start");
      await answer("show");
      await checkPrivacy();
      await ready();
      if (reason === "worker")
        await p.evaluate(() => interruptions.workers.at(-1).fail());
      if (reason === "freeze")
        await p.evaluate(() => document.dispatchEvent(new Event("freeze")));
      if (reason === "stop") await p.click("#stop");
      if (reason === "pagehide")
        await p.evaluate(() => window.dispatchEvent(new Event("pagehide")));
      await answer("ignore");
      await stopped();
      assert(
        await p.evaluate((url) => interruptions.revoked.includes(url), src),
      );
      assert.equal(await card.locator('input[type="file"]').inputValue(), "");
    }
    // Same visible input on browsers with no main-thread processor, a rejected
    // constructor, or a reader that fails immediately after opening.
    for (const api of ["unavailable", "rejected", "failed-read"]) {
      await begin();
      await p.evaluate((kind) => {
        window.MediaStreamTrackProcessor =
          kind === "unavailable"
            ? undefined
            : class {
                constructor() {
                  if (kind === "rejected") throw Error("Unsupported");
                  this.readable = new ReadableStream({
                    start(c) {
                      c.error(Error("test"));
                    },
                  });
                }
              };
      }, api);
      await source.selectOption("cam");
      await p.click("#start");
      await card.locator("video").scrollIntoViewIfNeeded();
      await answer("show");
      await answer("show");
      await p.click("#stop");
      await stopped();
    }
    assert.deepEqual(errors, []);
    console.log(
      "Synthetic camera and worker. Denial in 3 languages, 4 permission races, mute, recovery, disconnect, freeze, 2 late replies, 4 file cleanup paths and 3 fallback paths passed.",
    );
  } finally {
    await browser.close();
  }
})().catch((e) => {
  console.error(e);
  process.exitCode = 1;
});
