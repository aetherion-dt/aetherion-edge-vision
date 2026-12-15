// Fault injection only. Fake model replies, a public clip selected via the file
// picker, and Chrome's synthetic camera. Never use these timings as measurements.
const { chromium } = require("playwright-core");
const fs = require("node:fs");
const assert = require("node:assert/strict");
const base = new URL(process.argv[2] || "http://127.0.0.1:8787/");
assert.equal(base.hostname, "127.0.0.1");

function delays() {
  const test = (window.fixture = {
    jobs: [],
    samples: 0,
    clock: [],
    discard: 0,
    closed: 0,
    boundaries: 0,
  });
  for (const key of ["sample", "frameclock", "discard", "boundary"]) {
    addEventListener("vision:" + key, ({ detail: r }) => {
      if (key === "sample") test.samples++;
      if (key === "frameclock") test.clock.push(r.frameUS);
      if (key === "discard") test.discard++;
      if (key === "boundary") test.boundaries++;
    });
  }
  window.Worker = class {
    postMessage(d) {
      const answer = (data) => this.onmessage({ currentTarget: this, data });
      if (!d.frame) {
        queueMicrotask(() => answer({ ready: true }));
        return;
      }
      d.frame.close();
      test.jobs.push(() =>
        answer({
          boxes: [],
          ms: 1,
          provider: "WASM",
          completed: performance.timeOrigin + performance.now(),
        }),
      );
    }
    terminate() {
      test.closed++;
    }
  };
}

(async () => {
  const b = await chromium.launch({
    channel: "chrome",
    args: [
      "--use-fake-device-for-media-stream",
      "--use-fake-ui-for-media-stream",
    ],
  });
  try {
    const p = await b.newPage({
      locale: "en-US",
      viewport: { width: 1200, height: 920 },
      reducedMotion: "reduce",
    });
    p.setDefaultTimeout(12500);
    const errors = [];
    p.on("pageerror", (e) => errors.push(e.message));
    await p.context().route("**/*", (r) => {
      const req = r.request(),
        u = new URL(req.url());
      if (
        (u.origin !== base.origin && u.protocol !== "blob:") ||
        !["GET", "HEAD"].includes(req.method())
      ) {
        errors.push("network");
        return r.abort();
      }
      return r.continue();
    });
    await p.addInitScript(delays);
    const panel = p.locator("#frameClock");
    const video = p.locator("#screens video").last();
    const source = p.locator("#screens .src").last();
    const reading = panel.locator("dd").first();
    const begin = async (suffix = "&clock=1") => {
      await p.goto(
        new URL(
          "dispatch.html?clip=cadence&lang=en&layout=one&measure=1" + suffix,
          base,
        ).href,
      );
      await panel.locator("summary").waitFor();
      await p.click("#start");
    };
    const pending = () => p.waitForFunction(() => fixture.jobs.length === 1);
    const counts = () =>
      p.evaluate(() => [
        fixture.samples,
        fixture.clock.length,
        fixture.discard,
      ]);
    const reply = async (kind) => {
      await pending();
      const before = await counts();
      await p.evaluate(() => fixture.jobs.shift()());
      const expected = before.slice();
      if (kind === "discard") expected[2]++;
      else if (kind !== "ignore") {
        expected[0]++;
        if (kind === "public") expected[1]++;
      }
      assert.deepEqual(await counts(), expected, kind);
    };
    const clear = async () =>
      assert.equal(await panel.locator("dd").count(), 0);
    const toggle = async () => {
      await panel.evaluate((el) => {
        window.fixture.toggled = new Promise((done) =>
          el.addEventListener("toggle", () => done(), { once: true }),
        );
      });
      await panel.locator("summary").click();
      await p.evaluate(() => fixture.toggled);
    };
    const ready = async () => {
      await reply("public");
      await reading.waitFor();
      assert.notEqual(await reading.innerText(), "—");
    };
    await begin();
    await ready();
    // Do not display the result of a pending job across a pause.
    await pending();
    await video.evaluate((v) => v.pause());
    await panel.locator(".fc-empty").waitFor();
    await reply("discard");
    await clear();
    await video.evaluate((v) => v.play());
    await ready();
    // A seek can finish before the worker sends its old result.
    await pending();
    await video.evaluate(
      (v) =>
        new Promise((done) => {
          v.addEventListener("seeked", () => done(), { once: true });
          v.currentTime = v.currentTime < 2 ? 3 : 0.3;
        }),
    );
    await reply("discard");
    await clear();
    await ready();
    // Hold an outstanding job across a real playback loop.
    await pending();
    await video.evaluate(
      (v) =>
        new Promise((done) => {
          v.addEventListener("seeked", () => done(), { once: true });
          v.currentTime = v.duration - 0.8;
        }),
    );
    await reply("discard");
    await pending();
    const cut = await p.evaluate(() => fixture.boundaries);
    await p.waitForFunction((n) => fixture.boundaries > n, cut);
    await reply("discard");
    await clear();
    await ready();
    await pending();
    await source.selectOption("backward");
    await reply("discard");
    await clear();
    await ready();
    await pending();
    await toggle();
    await clear();
    await reply("unmeasured");
    await pending();
    await toggle();
    await reply("unmeasured"); // already captured while the panel was closed
    await ready();
    await pending();
    await p
      .locator("#screens input[type=file]")
      .last()
      .setInputFiles({
        name: "private-fixture.mp4",
        mimeType: "video/mp4",
        buffer: fs.readFileSync("media/forward.mp4"),
      });
    await reply("discard");
    await reply("unmeasured");
    await panel.locator(".fc-empty").waitFor();
    assert.match(await panel.innerText(), /Camera and file input/);
    assert(!p.url().includes("private-fixture"));
    await clear();
    await pending();
    await source.selectOption("cam");
    await reply("discard");
    await video.evaluate(async (v) => {
      if (!v.srcObject)
        await new Promise((resolve) =>
          v.addEventListener("loadedmetadata", resolve, { once: true }),
        );
      window.fixture.track = v.srcObject.getVideoTracks()[0];
    });
    await reply("unmeasured");
    await clear();
    await pending();
    await p.evaluate(() => fixture.track.dispatchEvent(new Event("ended")));
    await reply("discard");
    assert.equal(await p.evaluate(() => fixture.track.readyState), "ended");
    await clear();
    await source.selectOption("forward");
    await ready();
    await pending();
    const old = await counts();
    await p.click("#stop");
    await reply("ignore");
    await clear();
    assert.deepEqual(await counts(), old);
    assert(
      await p.evaluate(
        () =>
          fixture.closed > 0 &&
          [...document.querySelectorAll("#screens video")].every(
            (v) => !v.srcObject && !v.getAttribute("src"),
          ),
      ),
    );
    // If the browser cannot expose a frame timestamp, preserve the unknown value.
    await p.addInitScript(() =>
      Object.defineProperty(window, "VideoFrame", { value: undefined }),
    );
    await begin();
    await reply("public");
    await reading.waitFor();
    assert.equal(await reading.innerText(), "—");
    assert.deepEqual(await p.evaluate(() => fixture.clock), [null]);
    assert.match(await panel.innerText(), /Frame time unavailable/);
    await p.selectOption("#locale", "ja");
    await p.waitForFunction(() =>
      document.querySelector("#frameClock").innerText.includes("フレーム時刻"),
    );
    await p.click("#stop");
    await clear();
    await begin("");
    assert.equal(await panel.evaluate((el) => el.open), false);
    await reply("unmeasured");
    await clear();
    await p.click("#stop");
    assert.deepEqual(errors, []);
    console.log(
      "Delayed fixture replies passed across pause, seek, loop, replacement, file, synthetic camera, stop, disabled measurement and missing PTS.",
    );
  } finally {
    await b.close();
  }
})().catch((e) => {
  console.error(e);
  process.exitCode = 1;
});
