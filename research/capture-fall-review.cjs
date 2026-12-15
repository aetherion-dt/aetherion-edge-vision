// Capture the shipped view and the paired-results panel directly in Chrome.
const fs = require("node:fs/promises"),
  path = require("node:path"),
  assert = require("node:assert/strict");
const { chromium } = require("playwright-core");
const base = new URL(process.argv[2] || "http://127.0.0.1:8787/");
assert.equal(base.hostname, "127.0.0.1");
const folder = path.resolve(process.argv[3] || "work/fall-review-screens");
const destination = path.relative(path.resolve("work"), folder);
assert(
  destination && !destination.startsWith("..") && !path.isAbsolute(destination),
);
(async () => {
  await fs.mkdir(path.dirname(folder), { recursive: true });
  await fs.mkdir(folder);
  const browser = await chromium.launch({ channel: "chrome" });
  try {
    const errors = [];
    const ctx = await browser.newContext({
      locale: "en-US",
      deviceScaleFactor: 1,
      reducedMotion: "reduce",
      serviceWorkers: "block",
    });
    await ctx.route("**/*", (route) => {
      const req = route.request(),
        u = new URL(req.url());
      if (
        ["data:", "blob:"].includes(u.protocol) ||
        (req.method() === "GET" && u.origin === base.origin)
      )
        return route.continue();
      errors.push(u.hostname);
      return route.abort();
    });
    for (const lang of ["en", "ko", "ja"]) {
      const page = await ctx.newPage();
      page.setDefaultTimeout(12000);
      page.on("pageerror", (e) => errors.push(e.message));
      const shot = (name, clip) =>
        page.screenshot({
          path: path.join(
            folder,
            name + (lang === "en" ? "" : "." + lang) + ".jpg",
          ),
          type: "jpeg",
          quality: 93,
          animations: "disabled",
          clip,
        });
      await page.setViewportSize({ width: 1440, height: 1024 });
      await page.goto(
        new URL("fall-review.html?clip=backward&frame=76&lang=" + lang, base)
          .href,
      );
      await page.waitForFunction((l) => {
        const v = document.querySelector("#frPlayer video"),
          host = document.getElementById("frPlayer");
        return (
          window.visionText &&
          document.documentElement.lang === l &&
          host.dataset.ready === "yes" &&
          host.dataset.sample === "3800" &&
          v?.readyState >= 2 &&
          !v.seeking &&
          document.querySelector("[data-study-csv]")
        );
      }, lang);
      await page.evaluate(() => document.fonts.ready);
      assert.equal(
        await page
          .locator("[data-read=instant] .fr-result")
          .getAttribute("data-state"),
        "D",
      );
      assert.equal(
        await page
          .locator("[data-read=trend] .fr-result")
          .getAttribute("data-state"),
        "F",
      );
      assert.equal(await page.innerText("[data-metric=matched] b"), "45 / 61");
      const playerHeight = await page
        .locator(".fr-console")
        .evaluate((el) => Math.ceil(el.getBoundingClientRect().bottom) + 16);
      assert(playerHeight <= 1024);
      await shot("player", { x: 0, y: 0, width: 1440, height: playerHeight });
      await page.locator("#analysis").evaluate((el) => el.scrollIntoView());
      const bounds = await page.evaluate(() => {
        const box = (s) => document.querySelector(s).getBoundingClientRect();
        const a = box("#analysis"),
          end = box("#analysis .fr-part").bottom;
        return {
          x: Math.floor(a.left) - 18,
          y: Math.ceil(a.top + 20),
          width: Math.floor(a.width) + 36,
          height: Math.ceil(end - a.top),
        };
      });
      assert(bounds.y >= 0 && bounds.y + bounds.height <= 1024);
      await shot("analysis", bounds);
      await page.setViewportSize({ width: 390, height: 1200 });
      await page.evaluate(() => window.scrollTo(0, 0));
      await page.waitForFunction(
        () =>
          document.querySelector(".fr-graph").getBoundingClientRect().bottom <
          800,
      );
      const height = await page
        .locator(".fr-console")
        .evaluate((el) => Math.ceil(el.getBoundingClientRect().bottom) + 12);
      assert(height < 1200);
      await shot("mobile", { x: 0, y: 0, width: 390, height });
      await page.close();
    }
    assert.deepEqual(errors, []);
    console.log("Nine verified browser captures", browser.version());
  } finally {
    await browser.close();
  }
})().catch((e) => {
  console.error(e);
  process.exitCode = 1;
});
