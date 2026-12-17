// Real browser worker outputs and the separate saved experiment. Use the
// "all" offline profile. No camera access, private files or external requests.
"use strict";
const fs = require("node:fs"),
  path = require("node:path"),
  assert = require("node:assert/strict");
const { chromium } = require("playwright-core");
const base = new URL(process.argv[2] || "http://127.0.0.1:8787/");
assert(
  base.protocol === "http:" &&
    base.hostname === "127.0.0.1" &&
    base.href === base.origin + "/",
);
const work = path.resolve(__dirname, "../work");
assert(fs.realpathSync(work) === work);
const dest = path.join(work, "camera-captures");
fs.mkdirSync(dest, { mode: 0o700 });
async function run() {
  const b = await chromium.launch({ channel: "chrome" });
  const errors = [];
  try {
    for (const lang of ["en", "ko", "ja"]) {
      const ctx = await b.newContext({
        reducedMotion: "reduce",
        deviceScaleFactor: 1.5,
        viewport: { width: 1536, height: 1600 },
        locale: lang,
        colorScheme: "light",
        serviceWorkers: "block",
      });
      const page = await ctx.newPage();
      page.setDefaultTimeout(34000);
      page.on("pageerror", (e) => errors.push(e.message));
      await ctx.route("**/*", (r) => {
        const req = r.request(),
          u = new URL(req.url());
        if (["blob:", "data:"].includes(u.protocol)) return r.continue();
        if (
          u.origin !== base.origin ||
          req.method() !== "GET" ||
          req.postDataBuffer()
        ) {
          errors.push(u.pathname);
          return r.abort();
        }
        return r.continue();
      });
      const load = async (args) => {
        await page.goto(
          new URL("browser.html?lang=" + lang + "&" + args, base).href,
        );
        await page.waitForFunction(
          (l) => !!window.visionText && document.documentElement.lang === l,
          lang,
        );
      };
      const play = async (mode) => {
        await page.click("#sample");
        await page.waitForFunction(
          (mode) =>
            [mode, "error"].includes(
              document.getElementById("signal").dataset.state,
            ),
          mode,
        );
        assert.equal(await page.getAttribute("#signal", "data-state"), mode);
        assert.equal(await page.locator(".modelReport").count(), 2);
        assert.equal(await page.innerText("#engineBadge"), "WASM");
      };
      const capture = async (name, first, last = first) => {
        await page.evaluate(async () => {
          await document.fonts.ready;
          await new Promise(requestAnimationFrame);
        });
        const clip = await page.evaluate(
          ([a, b]) => {
            const f = document.querySelector(a).getBoundingClientRect();
            const t = document.querySelector(b).getBoundingClientRect();
            return {
              x: f.left + scrollX,
              y: f.top + scrollY,
              width: t.right - f.left,
              height: t.bottom - f.top,
            };
          },
          [first, last],
        );
        assert(clip.width >= 320 && clip.height >= 180);
        const file = name + (lang === "en" ? "" : "." + lang) + ".jpg";
        await page.screenshot({
          type: "jpeg",
          quality: 92,
          fullPage: true,
          clip,
          path: path.join(dest, file),
        });
        console.log(file, Math.round(clip.width), Math.round(clip.height));
      };
      await load("model=multi&clip=hall&pair=1&at=2.8");
      await play("still");
      await page.locator("#divider").fill("59");
      await capture("pair", "#viewer", "#board");
      await page.click("#demo-menu #theme");
      await page.waitForFunction(
        () => !document.documentElement.classList.contains("day"),
      );
      await page.click('[data-paint="skeleton"]');
      await page.setViewportSize({ width: 390, height: 1500 });
      await capture("phone", "#viewer", "#inputs");
      await page.setViewportSize({ width: 1460, height: 1670 });
      await load("model=multi&clip=slab&pair=1&zoom=3&at=4.071&inspect=1");
      await play("inspectState");
      await page.click('[data-camera="both"]');
      await capture("shift", "#viewer", "#board");
      await load("study=crop&frame=101&metric=repeat");
      await page.waitForSelector("#cropStudy[data-frame='101']");
      assert.equal(await page.innerText("#ccropfall"), "4 / 4");
      await capture("study", "#pairView", "#sTotals");
      await ctx.close();
    }
    assert.deepEqual(errors, []);
  } finally {
    await b.close();
  }
}
run().catch((e) => {
  console.error(e);
  process.exitCode = 1;
});
