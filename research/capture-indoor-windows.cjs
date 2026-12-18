// Capture the controls only after local parity checks. All results come from the app.
"use strict";
const fs = require("node:fs");
const path = require("node:path");
const assert = require("node:assert/strict");
const pw = require("playwright-core");
const base = new URL(process.argv[2] || "http://127.0.0.1:8787/");
assert(/^http:\/\/127\.0\.0\.1:\d+\/$/.test(base.href));
async function run() {
  const dest = path.resolve(__dirname, "../work/indoor/windows");
  fs.mkdirSync(dest, { recursive: true, mode: 0o700 });
  assert.equal(fs.realpathSync(dest), dest);
  const b = await pw.chromium.launch({ channel: "chrome" });
  try {
    const failures = [];
    for (const lang of ["ko", "en", "ja"]) {
      const page = await b.newPage({
        viewport: { width: 1550, height: 1220 },
        deviceScaleFactor: 1.5,
        colorScheme: "light",
        reducedMotion: "reduce",
        serviceWorkers: "block",
      });
      page.on("pageerror", (e) => failures.push(e.message));
      page.on("request", (r) => {
        const u = new URL(r.url());
        if (
          !["data:", "blob:"].includes(u.protocol) &&
          (u.origin !== base.origin || r.method() !== "GET")
        )
          failures.push("Nonlocal request");
      });
      await page.goto(
        new URL("plume.html?view=indoor&lang=" + lang + "#inWindow", base).href,
      );
      await page.waitForSelector('#inWindow[data-ready="true"]');
      await page.waitForSelector("#inQuickRun:not(:disabled)");
      assert.equal(await page.locator("html").getAttribute("lang"), lang);
      assert.equal(await page.locator("#iwTo").textContent(), "88.3%");
      async function crop(name, selector, margin = 13) {
        const file = path.join(
          dest,
          name + (lang === "en" ? "" : "." + lang) + ".jpg",
        );
        await page.evaluate(async () => {
          await document.fonts.ready;
          document.activeElement.blur();
          await Promise.all(
            [...document.querySelectorAll("#inClips img")].map((i) =>
              i.decode(),
            ),
          );
        });
        await page.mouse.move(2, 2);
        await page
          .locator(selector)
          .evaluate((e) =>
            e.scrollIntoView({ block: "center", behavior: "instant" }),
          );
        await page.waitForTimeout(150);
        const box = await page.locator(selector).boundingBox();
        const x = Math.floor(box.x) - margin,
          y = Math.floor(box.y) - margin;
        const width = Math.ceil(box.x + box.width) - x + margin,
          height = Math.ceil(box.y + box.height) - y + margin;
        assert(
          x >= 0 &&
            y > 54 &&
            width > 305 &&
            x + width <= page.viewportSize().width &&
            y + height <= page.viewportSize().height,
          JSON.stringify({ name, x, y, width, height }),
        );
        await page.screenshot({
          path: file,
          clip: { x, y, width, height },
          type: "jpeg",
          quality: 93,
          animations: "disabled",
        });
      }
      await crop("duration", "#iwMain");
      await page.click("#iwControls summary");
      await page.click("#iwRun");
      await page.waitForFunction(() =>
        /distributions match|일치합니다|一致しました/.test(
          document.getElementById("iwState").textContent,
        ),
      );
      await crop("shuffle", "#iwControls");
      await page.setViewportSize({ width: 390, height: 1260 });
      await page.click("#iwWeak");
      assert.match(await page.locator("#iwWhy").textContent(), /30/);
      await crop("phone", "#iwChart", 7);
      await page.close();
    }
    assert.deepEqual(failures, []);
    console.log(b.version(), "9 screenshots");
  } finally {
    await b.close();
  }
}
run().catch((e) => {
  console.error(e);
  process.exitCode = 1;
});
