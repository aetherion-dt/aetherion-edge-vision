// Capture selected parts of the actual study. Start the local demo first.
"use strict";
const fs = require("node:fs"),
  path = require("node:path"),
  assert = require("node:assert/strict");
const { chromium } = require("playwright-core");
const base = new URL(process.argv[2] || "http://127.0.0.1:8787/");
assert(
  base.protocol === "http:" &&
    base.hostname === "127.0.0.1" &&
    base.pathname === "/" &&
    !base.search &&
    !base.hash &&
    !base.username &&
    !base.password,
);
const work = path.resolve(__dirname, "../work");
assert(fs.realpathSync(work) === work);
const dest = path.join(work, "elapsed-captures");
fs.mkdirSync(dest, { mode: 0o700 });
(async () => {
  const b = await chromium.launch({ channel: "chrome" });
  const errors = [];
  try {
    for (const code of ["en", "ko", "ja"]) {
      const page = await b.newPage({
        viewport: { width: 1470, height: 1460 },
        deviceScaleFactor: 1.5,
        locale: code,
        colorScheme: "dark",
        reducedMotion: "reduce",
        serviceWorkers: "block",
      });
      page.setDefaultTimeout(9000);
      page.on("pageerror", (e) => errors.push(e.message));
      page.on("response", (r) => {
        if (r.status() >= 400) errors.push(String(r.status()));
      });
      await page.route("**/*", (r) => {
        const q = r.request(),
          u = new URL(q.url());
        if (["data:", "blob:"].includes(u.protocol)) return r.continue();
        if (
          u.origin !== base.origin ||
          q.method() !== "GET" ||
          q.postData() !== null ||
          /onnx|mp4|webm/.test(u.pathname)
        ) {
          errors.push(u.pathname);
          return r.abort();
        }
        return r.continue();
      });
      const to = new URL(
        "bands.html?study=elapsed&cam=24&pace=early&mask=1&step=3&lang=" + code,
        base,
      );
      await page.goto(to.href);
      await page.waitForFunction(
        () =>
          window.visionText &&
          document.getElementById("etPlay")?.disabled === false,
      );
      assert.equal(await page.innerText("#etLast"), "49");
      const shot = async (name, selector) => {
        await page.evaluate(async () => {
          await document.fonts.ready;
          await new Promise(requestAnimationFrame);
        });
        const clip = await page.locator(selector).evaluate((el) => {
          const r = el.getBoundingClientRect();
          return {
            x: r.left + scrollX,
            y: r.top + scrollY,
            width: r.width,
            height: r.height,
          };
        });
        assert(clip.width > 320 && clip.height > 150);
        const file = name + (code === "en" ? "" : "." + code) + ".jpg";
        await page.screenshot({
          fullPage: true,
          type: "jpeg",
          quality: 94,
          clip,
          path: path.join(dest, file),
        });
        console.log(file, Math.round(clip.width), Math.round(clip.height));
      };
      await shot("clock", ".etGrid");
      await page.click("#etTable [data-rule='arc']");
      await page.locator("#demo-menu #theme").click();
      await page.waitForFunction(() =>
        document.documentElement.classList.contains("day"),
      );
      await shot("methods", "#etDetailed");
      await page.setViewportSize({ width: 390, height: 844 });
      await page.click("#etTime [data-step='2']");
      assert.equal(await page.innerText("#etTimeGap"), "167 ms");
      await shot("phone", ".etLeft");
      await page.close();
    }
    assert.deepEqual(errors, []);
  } finally {
    await b.close();
  }
})().catch((e) => {
  console.error(e);
  process.exitCode = 1;
});
