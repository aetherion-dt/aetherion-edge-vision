// Capture an open source card as rendered, without the unrelated clips underneath.
const assert = require("node:assert/strict");
const fs = require("node:fs");
const { chromium } = require("playwright-core");
const base = new URL(process.argv[2] || "http://127.0.0.1:8787/");
assert.equal(base.hostname, "127.0.0.1");
const folder = "docs/images/cadence";
(async () => {
  fs.mkdirSync(folder, { recursive: true });
  const browser = await chromium.launch({ channel: "chrome" });
  try {
    const page = await browser.newPage({
      viewport: { width: 1440, height: 1190 },
      reducedMotion: "reduce",
    });
    const errors = [];
    page.on("pageerror", (e) => errors.push(e.message));
    await page.route("**/*", (r) => {
      const request = r.request();
      if (
        new URL(request.url()).origin === base.origin &&
        ["GET", "HEAD"].includes(request.method())
      )
        return r.continue();
      errors.push("Unexpected request");
      return r.abort();
    });
    for (const lang of ["en", "ko", "ja"]) {
      await page.goto(
        new URL("catalog.html?lang=" + lang + "&origin=deck", base).href,
      );
      await page.waitForFunction(
        (l) =>
          document.documentElement.lang === l &&
          window.visionText &&
          document.querySelectorAll("#originPanel[open] img").length === 5,
        lang,
      );
      const panel = page.locator("#originPanel");
      await panel.evaluate(async (n) => {
        await document.fonts.ready;
        await Promise.all(
          Array.from(n.querySelectorAll("img"), (im) => im.decode()),
        );
      });
      assert.equal(
        await panel.evaluate((n) => n.scrollHeight - n.clientHeight),
        0,
      );
      assert((await panel.innerText()).includes("Acabashi"));
      assert.equal(await panel.locator(".peerList button").count(), 4);
      await panel.screenshot({
        path: folder + "/origins" + (lang === "en" ? "" : "." + lang) + ".jpg",
        quality: 92,
        animations: "disabled",
      });
    }
    assert.deepEqual(errors, []);
  } finally {
    await browser.close();
  }
})().catch((e) => {
  console.error(e);
  process.exitCode = 1;
});
