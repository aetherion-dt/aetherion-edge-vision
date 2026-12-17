// Capture the actual loopback UI with verified local weights. Public examples only.
"use strict";
const fs = require("node:fs"),
  path = require("node:path");
const assert = require("node:assert/strict");
const { chromium } = require("playwright-core");
const base = new URL(process.argv[2] || "http://127.0.0.1:8787/");
assert(/^http:\/\/127\.0\.0\.1:\d+\/$/.test(base.href));
async function main() {
  const dir = path.resolve(__dirname, "../work/torso/captures");
  fs.mkdirSync(dir, { recursive: true, mode: 0o700 });
  assert.equal(fs.realpathSync(dir), dir);
  const b = await chromium.launch({ channel: "chrome" });
  const issues = [];
  try {
    for (const lang of ["en", "ko", "ja"]) {
      const page = await b.newPage({
        viewport: { width: 1536, height: 1760 },
        deviceScaleFactor: 1.5,
        reducedMotion: "reduce",
        colorScheme: "light",
      });
      page.on("pageerror", (e) => issues.push(e.message));
      page.on("request", (r) => {
        const u = new URL(r.url());
        if (
          !["data:", "blob:"].includes(u.protocol) &&
          u.origin !== base.origin
        )
          issues.push(u.hostname);
      });
      const open = async (add) => {
        await page.goto(
          new URL("browser.html?study=torso&lang=" + lang + add, base).href,
        );
        await page.waitForSelector(
          add.includes("labels") ? "#ptAudit h2" : "#ptStatus[data-tone=saved]",
        );
        assert.equal(await page.locator("html").getAttribute("lang"), lang);
      };
      async function capture(label, selectors) {
        await page.evaluate(() => document.fonts.ready);
        const boxes = await Promise.all(
          selectors.map((s) => page.locator(s).first().boundingBox()),
        );
        const margin = label === "phone" ? 6 : 11;
        const x = Math.floor(Math.min(...boxes.map((r) => r.x))) - margin;
        const y = Math.floor(Math.min(...boxes.map((r) => r.y))) - margin;
        const width =
          Math.ceil(Math.max(...boxes.map((r) => r.x + r.width))) - x + margin;
        const height =
          Math.ceil(Math.max(...boxes.map((r) => r.y + r.height))) - y + margin;
        assert(
          x >= 0 &&
            y >= 0 &&
            width >= 320 &&
            height >= 180 &&
            page.viewportSize().width >= x + width &&
            page.viewportSize().height >= y + height,
        );
        const file = label + (lang === "en" ? "" : "." + lang) + ".jpg";
        await page.screenshot({
          path: path.join(dir, file),
          type: "jpeg",
          quality: 93,
          clip: { x, y, width, height },
          animations: "disabled",
        });
        console.log(file, width, height);
      }
      await open("&detail=1");
      await page.click("#ptSettings summary");
      await page.selectOption("#ptEngine", "webgpu");
      await page.check("#ptDoCheck");
      await page.click("#ptSettings summary");
      await page.click("#ptGo");
      await page.waitForSelector("#ptStatus[data-tone=live]", {
        timeout: 90000,
      });
      assert.match(await page.innerText("#ptRuntime"), /webgpu\+wasm/i);
      assert.equal(await page.getAttribute("#ptMatch", "data-same"), "true");
      assert.deepEqual(await page.locator("#ptRows .ptNum").allTextContents(), [
        "3 / 4",
        "2 / 2",
        "7 / 9",
      ]);
      await capture("live", ["#ptDesk"]);
      await page.click("#ptStop");
      await page.waitForSelector("#ptStatus[data-tone=saved]");
      await page.click("#ptMode [data-val=trio]");
      await capture("three", ["#ptScene"]);
      await open("&panel=labels");
      await capture("audit", ["#ptAudit .ptAuditTop", "#ptAudit .ptCoverage"]);
      await page.setViewportSize({ width: 400, height: 2160 });
      await page.emulateMedia({ colorScheme: "dark" });
      await open("&detail=1&layer=bones");
      assert.equal(
        await page.getAttribute("#ptLayers [data-val=bones]", "aria-pressed"),
        "true",
      );
      await capture("phone", ["#ptScene", ".ptCounts"]);
      await page.close();
    }
    assert.deepEqual(issues, []);
  } finally {
    await b.close();
  }
}
main().catch((e) => {
  console.error(e);
  process.exitCode = 1;
});
