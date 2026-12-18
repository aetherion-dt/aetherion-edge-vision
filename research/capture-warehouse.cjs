// Capture only the rendered app, without reading any user media or calling a camera.
"use strict";
const assert = require("node:assert/strict");
const fs = require("node:fs"),
  path = require("node:path");
const { chromium } = require("playwright-core");
const base = new URL(process.argv[2] || "http://127.0.0.1:8787/");
assert(/^http:\/\/127\.0\.0\.1:\d+\/$/.test(base.href));
const folder = path.resolve(__dirname, "../work/warehouse/screens");
fs.mkdirSync(folder, { recursive: true });
async function main() {
  const browser = await chromium.launch({ channel: "chrome" });
  const problems = [];
  try {
    for (const [lang, ext] of [
      ["en", ""],
      ["ko", ".ko"],
      ["ja", ".ja"],
    ]) {
      for (const [file, width, height, theme, query] of [
        ["pair", 1450, 1060, "light", "cam=16&frame=225&model=vehicle&box=2"],
        ["blue", 1420, 1110, "dark", "cam=3&frame=75&model=scale&box=18"],
        ["phone", 390, 844, "light", "cam=16&frame=225&model=vehicle&box=2"],
        ["grid", 1440, 1100, "light", "test=native&group=all&chart=scale"],
        ["local", 1400, 1130, "dark", "cam=16&frame=225&model=vehicle&box=2"],
      ]) {
        const phone = file === "phone";
        const p = await browser.newPage({
          viewport: { width, height },
          deviceScaleFactor: phone ? 2 : 1,
          hasTouch: phone,
          isMobile: phone,
          colorScheme: theme,
        });
        p.on("pageerror", (err) => problems.push(err.message));
        await p.goto(
          new URL("warehouse.html?lang=" + lang + "&" + query, base).href,
        );
        await p.waitForFunction(
          () =>
            document.querySelector("#whCounts")?.children.length === 4 &&
            document.querySelector("#wsCells")?.children.length === 16,
        );
        assert.equal(await p.locator("html").getAttribute("lang"), lang);
        if (file === "local") {
          await p.selectOption("#whDevice", "cpu");
          await p.click("#whRun");
          await p.waitForFunction(
            () => !document.querySelector("#whDetails").hidden,
            null,
            { timeout: 120000 },
          );
          assert.match(await p.innerText("#whDetails"), /WASM/);
        }
        await p.evaluate(async () => {
          await document.fonts.ready;
          await Promise.all([...document.images].map((img) => img.decode()));
          scrollTo(0, 0);
        });
        const clip = await p.evaluate(
          ({ file, phone }) => {
            const rect = (selector) =>
              document.querySelector(selector).getBoundingClientRect();
            const left = phone ? 0 : Math.floor(rect("#warehouse").left) - 14,
              top =
                file === "grid"
                  ? Math.floor(rect("#whStudy").top) - 14
                  : phone
                    ? 0
                    : Math.floor(rect("#warehouse").top) + 3;
            const bottom =
              file === "grid"
                ? rect(".ws-grid").bottom
                : rect(file === "local" ? ".wh-run" : ".wh-main").bottom;
            return {
              x: left,
              y: top,
              width:
                (phone
                  ? innerWidth
                  : Math.ceil(rect("#warehouse").right) + 14) - left,
              height: Math.ceil(bottom) + 14 - top,
            };
          },
          { file, phone },
        );
        assert(clip.y >= 0 && clip.x >= 0);
        const name = file + ext + ".jpg";
        await p.screenshot({
          path: path.join(folder, name),
          type: "jpeg",
          quality: 92,
          clip,
          fullPage: true,
          animations: "disabled",
        });
        console.log(name, clip.width, clip.height);
        await p.close();
      }
    }
    assert.deepEqual(problems, []);
  } finally {
    await browser.close();
  }
}
main().catch((e) => {
  console.error(e.message);
  process.exitCode = 1;
});
