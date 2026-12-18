// Actual, local Chrome captures of the CC0 station poster and aggregate study.
"use strict";
const fs = require("node:fs"),
  path = require("node:path"),
  assert = require("node:assert/strict");
const pw = require("playwright-core");
const site = new URL(process.argv[2] || "http://127.0.0.1:8787/");
assert(/^http:\/\/127\.0\.0\.1:\d+\/$/.test(site.href));
async function main() {
  const out = path.resolve(__dirname, "../work/pixels/captures");
  fs.mkdirSync(out, { recursive: true, mode: 0o700 });
  assert.equal(fs.realpathSync(out), out);
  const b = await pw.chromium.launch({ channel: "chrome" });
  const errors = [];
  try {
    for (const lang of ["ko", "en", "ja"]) {
      const p = await b.newPage({
        viewport: { width: 1560, height: 2140 },
        colorScheme: "light",
        deviceScaleFactor: 1.5,
        reducedMotion: "reduce",
      });
      p.on("pageerror", (e) => errors.push(e.message));
      p.on("request", (r) => {
        const u = new URL(r.url());
        if (
          !["blob:", "data:"].includes(u.protocol) &&
          u.origin !== site.origin
        )
          errors.push("Network request");
      });
      await p.goto(
        new URL("browser.html?study=torso&panel=pixels&lang=" + lang, site)
          .href,
      );
      await p.waitForSelector("#pxPreview[data-open=true]");
      await p.waitForSelector("#pxBars button");
      async function snap(name, id) {
        const file = name + (lang === "en" ? "" : "." + lang) + ".jpg";
        await p.evaluate(() => {
          document.activeElement.blur();
          window.scrollTo(0, 0);
        });
        await p.evaluate(() => document.fonts.ready);
        const box = await p.locator(id).boundingBox();
        const pad = name === "phone" ? 6 : 11;
        const x = Math.floor(box.x) - pad,
          y = Math.floor(box.y) - pad;
        const width = Math.ceil(box.x + box.width) - x + pad;
        const height = Math.ceil(box.y + box.height) - y + pad;
        assert(
          width > 310 &&
            x >= 0 &&
            y >= 0 &&
            x + width <= p.viewportSize().width &&
            y + height <= p.viewportSize().height,
        );
        await p.screenshot({
          type: "jpeg",
          path: path.join(out, file),
          quality: 94,
          clip: { x, y, width, height },
          animations: "disabled",
        });
        console.log(file, width, height);
      }
      await p.click("#pxModes [data-mode=diff]");
      await snap("map", "#pxStage");
      await snap("study", "#pxStudy");
      await p.selectOption("#pxEngine", "webgpu");
      await p.click("#pxGo");
      await p.waitForSelector("#pxInference", { timeout: 100000 });
      assert.equal(await p.inputValue("#pxScene"), "hall");
      assert((await p.innerText("#pxChip")).includes("WebGPU + WASM"));
      const info = {
        browser: b.version(),
        lang,
        peak: await p.innerText("#pxPeak"),
        counts: await p.locator("#pxInference b").allTextContents(),
        pixels: await p.innerText("#pxTotal"),
      };
      console.log(JSON.stringify(info));
      await snap("live", "#pxStage");
      await p.setViewportSize({ width: 394, height: 2000 });
      await p.locator("#demo-menu #theme").evaluate((el) => el.click());
      await p.waitForFunction(
        () => !document.documentElement.classList.contains("day"),
      );
      await snap("phone", "#pxLeft");
      await p.close();
    }
    assert.deepEqual(errors, []);
  } finally {
    await b.close();
  }
}
main().catch((e) => {
  console.error(e);
  process.exitCode = 1;
});
