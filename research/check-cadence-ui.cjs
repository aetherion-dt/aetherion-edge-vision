// Chrome integration test on the verified offline server. Uses only bundled clips.
// The outage, worker crash, unavailable GPU and camera are deliberate test fixtures.
const { chromium } = require("playwright-core");
const assert = require("node:assert/strict");
const fs = require("node:fs");
const base = new URL(process.argv[2] || "http://127.0.0.1:8959/");
assert.equal(base.hostname, "127.0.0.1");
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
      viewport: { width: 1440, height: 980 },
      reducedMotion: "reduce",
      serviceWorkers: "block",
    });
    const errors = [],
      blocked = [];
    p.setDefaultTimeout(30000);
    p.on("pageerror", (e) => errors.push(e.message));
    let outage = true;
    await p.context().route("**/*", async (r) => {
      const req = r.request(),
        url = new URL(req.url());
      if (["blob:", "data:"].includes(url.protocol)) return r.continue();
      if (
        url.origin !== base.origin ||
        !["GET", "HEAD"].includes(req.method())
      ) {
        blocked.push(req.method());
        return r.abort();
      }
      if (outage && url.pathname.endsWith("/gap-head.json"))
        return r.fulfill({ status: 503, body: "Test outage" });
      if (url.pathname.endsWith("/dispatch-worker.js")) {
        const response = await r.fetch();
        return r.fulfill({
          response,
          body:
            'Object.defineProperty(self.navigator,"gpu",{value:undefined});\n' +
            (await response.text()),
        });
      }
      return r.continue();
    });
    await p.addInitScript(() => {
      window.testWorkers = [];
      window.Worker = class extends Worker {
        constructor(...args) {
          super(...args);
          testWorkers.push(this);
        }
        terminate() {
          this.closed = true;
          super.terminate();
        }
      };
      window.eventsSeen = { input: 0, loop: 0, worker: 0, stop: 0, start: 0 };
      window.kinds = [];
      window.mismatches = 0;
      window.samples = 0;
      window.testStep = "boot";
      window.firstKind = null;
      window.provider = null;
      window.throttled = false;
      window.addEventListener(
        "vision:boundary",
        (e) => eventsSeen[e.detail.reason]++,
      );
      window.addEventListener("vision:sample", (e) => {
        const r = e.detail;
        samples++;
        provider = r.provider;
        if (r.limited) throttled = true;
        if (r.channel !== 4) return;
        firstKind ??= r.kind;
        const output = document.querySelectorAll("#screens .motion")[3];
        const scored = /#[0-9]+ [0-9]+\.[0-9]+ \//.test(output.textContent);
        if (output.dataset.kind !== r.kind || scored !== (r.fresh || r.reused))
          mismatches++;
        if (!kinds.includes(r.kind)) kinds.push(r.kind);
      });
    });
    const open = () =>
      p.goto(
        new URL("dispatch.html?lang=en&clip=cadence&measure=1", base).href,
      );
    await open();
    await p.waitForSelector("#gapOutage");
    assert.equal(await p.inputValue("#policy"), "round");
    assert(await p.isChecked("#normal"));
    assert(await p.isChecked("#metadata"));
    assert(!(await p.isChecked("#gap")));
    for (const lang of ["ja", "ko", "en"]) {
      await p.selectOption("#locale", lang);
      assert((await p.innerText("#reloadGap")).length > 3);
    }
    outage = false;
    await p.click("#reloadGap");
    await p.waitForSelector("#gapOutage", { state: "hidden" });
    assert(await p.isChecked("#gap"));
    const source = p.locator("#screens .src"),
      readout = p.locator(".poseScore").nth(3);
    const mark = async () =>
      p.evaluate(() => {
        window.firstKind = null;
      });
    const clear = async () => assert.equal(await readout.textContent(), "");
    const score = async () =>
      p.waitForFunction(
        () =>
          document
            .querySelectorAll(".poseScore")[3]
            .textContent.includes("/ 4") &&
          document.querySelectorAll(".motion")[3].dataset.kind === "new",
      );
    await p.selectOption("#policy", "deadline");
    await p.click("#settings");
    await p.check("#gpu");
    await p.check("#adaptive");
    await p.click("#settings");
    await p.click("#start");
    await p.waitForFunction(
      () =>
        window.throttled &&
        document.querySelectorAll("[data-health=fresh]").length === 4,
    );
    assert.equal(
      await p.evaluate(() => provider),
      "WASM",
      "Forced fallback did not use WASM",
    );
    await score();
    await p.waitForFunction(() =>
      /\d+\.\d% \(\d+\/\d+\)/.test(
        document.querySelector("#posePulse .visibleShare")?.textContent || "",
      ),
    );
    // A policy change cannot let a previously captured result re-seed the TCN.
    await p.selectOption("#policy", "pose");
    await clear();
    await score();
    assert.equal(new URL(p.url()).searchParams.get("policy"), "pose");
    await p.click("#settings");
    await p.uncheck("#gap");
    await clear();
    await p.waitForFunction(
      () => document.querySelectorAll(".motion")[3].dataset.kind === "disabled",
    );
    await clear();
    await p.check("#gap");
    await p.click("#settings");
    await score();
    // Freeze a public file, expect immediate invalidation. On resuming, wait for new evidence.
    await p.evaluate(() => document.querySelectorAll("video")[3].pause());
    await p.waitForFunction(
      () => document.querySelectorAll(".motion")[3].dataset.kind === "paused",
    );
    await clear();
    await mark();
    await p.evaluate(() => document.querySelectorAll("video")[3].play());
    await score();
    assert(!["new", "reused"].includes(await p.evaluate(() => firstKind)));
    await source.nth(3).selectOption("off");
    await clear();
    assert(await p.locator(".motion").nth(3).isHidden());
    await mark();
    await source.nth(3).selectOption("forward");
    await score();
    assert(!["new", "reused"].includes(await p.evaluate(() => firstKind)));
    await p.evaluate(() =>
      testWorkers[0].dispatchEvent(
        new ErrorEvent("error", { message: "Simulated worker crash" }),
      ),
    );
    await p.waitForFunction(() => !document.getElementById("start").disabled);
    assert(await p.evaluate(() => testWorkers.every((w) => w.closed)));
    await clear();
    await mark();
    await p.click("#start");
    await score();
    assert(!["new", "reused"].includes(await p.evaluate(() => firstKind)));
    assert.equal(await p.evaluate(() => testWorkers.length), 2);
    // No human-provided media. Test filename handling with the public fixture.
    await p
      .locator("#screens input[type=file]")
      .nth(3)
      .setInputFiles({
        name: "private-input-fixture.mp4",
        mimeType: "video/mp4",
        buffer: fs.readFileSync("media/forward.mp4"),
      });
    await score();
    await source.nth(0).selectOption("cam");
    await p.waitForFunction(
      () => document.querySelector("video").srcObject?.active,
    );
    await p.evaluate(
      () =>
        (window.streamBeforeStop = document.querySelector("video").srcObject),
    );
    const checks = await p.evaluate(() => ({
      eventsSeen,
      kinds,
      mismatches,
      samples,
    }));
    assert(checks.eventsSeen.loop > 0 && checks.eventsSeen.input >= 4);
    assert.equal(checks.eventsSeen.worker, 1);
    assert.equal(checks.mismatches, 0);
    assert(checks.kinds.includes("building") && checks.kinds.includes("new"));
    await p.click("#stop");
    assert(
      await p.evaluate(
        () =>
          testWorkers.every((w) => w.closed) &&
          !streamBeforeStop.active &&
          [...document.querySelectorAll("video")].every(
            (v) => !v.srcObject && !v.getAttribute("src"),
          ),
      ),
    );
    assert.equal(await p.locator("#events button").count(), 0);
    assert.equal(await p.locator("#posePulse").textContent(), "");
    await clear();
    const persistent = await p.evaluate(() =>
      JSON.stringify([localStorage, sessionStorage, location.href]),
    );
    assert(
      !/private-input-fixture|blob:|data:image|deviceId/i.test(persistent),
    );
    await p.reload();
    await p.waitForSelector("#screens .src");
    assert.equal(await source.nth(3).inputValue(), "forward");
    assert.equal(await p.locator("#events button").count(), 0);
    assert.deepEqual(errors, []);
    assert.deepEqual(blocked, []);
    console.log(
      "Outage, fallback, pressure, policy, motion toggle, pause, disconnect, crash, restart, camera and erase passed",
      checks,
    );
  } finally {
    await b.close();
  }
})().catch((e) => {
  console.error(e);
  process.exitCode = 1;
});
