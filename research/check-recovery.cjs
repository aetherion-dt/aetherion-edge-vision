// Run with the local study server. No webcam or private video is used.
const { chromium } = require("playwright-core");
const assert = require("node:assert/strict");
const base = new URL(process.argv[2] || "http://127.0.0.1:8787/");
assert.equal(base.hostname, "127.0.0.1");
(async () => {
  const b = await chromium.launch({ channel: "chrome" });
  try {
    const ctx = await b.newContext({
      locale: "en-US",
      serviceWorkers: "block",
      reducedMotion: "reduce",
    });
    const p = await ctx.newPage();
    const errors = [],
      outbound = [];
    p.setDefaultTimeout(12500);
    p.on("pageerror", (e) => errors.push(e.message));
    // A deliberate permission denial. Browser permissions are never requested.
    await p.addInitScript(() => {
      Object.defineProperty(navigator.mediaDevices, "getUserMedia", {
        value: async () => {
          throw new DOMException("no camera in this test", "NotAllowedError");
        },
      });
      Object.defineProperty(navigator, "clipboard", {
        value: {
          writeText: async (url) => {
            window.testLink = url;
          },
        },
      });
    });
    let block = "";
    await ctx.route("**/*", (r) => {
      const req = r.request(),
        url = new URL(req.url());
      if (["blob:", "data:"].includes(url.protocol)) return r.continue();
      if (
        url.origin !== base.origin ||
        !["GET", "HEAD"].includes(req.method())
      ) {
        outbound.push([req.method(), url.origin]);
        return r.abort();
      }
      if (block && url.pathname.endsWith(block))
        return r.fulfill({ status: 503, body: "Simulated outage" });
      return r.continue();
    });
    const open = (suffix) => p.goto(new URL(suffix, base).href);
    const ready = () => p.waitForSelector("#paint rect", { state: "attached" });
    await open("evidence.html?frame=112&extra=test");
    await ready();
    await p.locator("#layers button").last().press("Space");
    assert.equal(await p.locator("#paint rect").count(), 2);
    await p.click("#share");
    const link = new URL(await p.evaluate(() => window.testLink));
    assert.equal(link.searchParams.has("extra"), false);
    assert.equal(link.searchParams.get("layers"), "110");
    await p.reload();
    await ready();
    assert.equal(await p.locator("#paint rect").count(), 2);
    await p.click("#reset");
    assert.equal(await p.locator("#paint rect").count(), 3);
    for (const src of [
      "tipper.mp4",
      "truck-reference.json",
      "detector-holdout.json",
    ]) {
      block = src;
      await open("evidence.html?frame=48");
      const study = src === "detector-holdout.json";
      const sel = study ? "#studyError" : "#frameError";
      await p.waitForSelector(sel);
      await p.selectOption("#locale", "ja");
      assert.equal(await p.isDisabled(study ? "#tune" : "#next"), true);
      if (!study) {
        assert.equal(await p.isDisabled("#jumpDiff"), true);
        await p.waitForSelector("#results .studyLine");
      } else await ready();
      block = "";
      await p.click(sel + " button");
      await ready();
      await p.waitForSelector("#results .studyLine");
      assert.match(await p.innerText("#frameID"), /F048/);
    }
    block = "home-compare.json";
    await open("?lang=en&clip=tipper&frame=112");
    await p.waitForSelector("#loadHelp");
    block = "";
    await p.click("#loadHelp button");
    await p.waitForSelector("#gapMap .current");
    block = "tipper.mp4";
    await p.reload();
    await p.waitForSelector("#lostClip");
    assert.equal(await p.isDisabled("#dual"), true);
    block = "";
    await p.click("#reloadClip");
    await p.waitForFunction(
      () => document.getElementById("film").readyState >= 2,
    );
    assert.equal(await p.inputValue("#seek"), "28");
    await p.click("#openCam");
    await p.waitForSelector("#issue:not(:empty)");
    assert.match(await p.innerText("#issue"), /Camera/);
    assert.equal(await p.inputValue("#seek"), "28");
    assert.equal(await p.getAttribute("#dual", "aria-pressed"), "false");
    block = "rtv4-s.onnx";
    await p.selectOption("#plan", "transformer");
    await p.click("#dual");
    await p.waitForFunction(
      () =>
        document
          .querySelector("#progressPair")
          .textContent.includes("Could not run"),
      null,
      { timeout: 32000 },
    );
    assert.match(await p.innerText("#modeBadge"), /PRECOMPUTED/);
    block = "";
    await p.click("#dual");
    await p.waitForFunction(
      () => parseInt(document.getElementById("progressPair").innerText) >= 2,
      null,
      { timeout: 50000 },
    );
    assert.match(await p.innerText("#metrics"), /RT-DETRv4-S/);
    await p.click("#dual");
    assert.deepEqual(errors, []);
    assert.deepEqual(outbound, []);
    console.log(
      "Layer visibility, share allowlist, video, labels, results, camera denial, graph failure and real retry OK",
    );
  } finally {
    await b.close();
  }
})().catch((e) => {
  console.error(e);
  process.exitCode = 1;
});
