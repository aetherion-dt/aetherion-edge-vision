// Real screenshots of the browser UI only. No camera or user files.
"use strict";
const { chromium } = require("playwright-core");
const path = require("path"),
  fs = require("node:fs"),
  assert = require("node:assert/strict");
const root = new URL(process.argv[2] || "http://127.0.0.1:8787/");
assert(/^http:\/\/127\.0\.0\.1:\d+\/$/.test(root.href));
const out = path.resolve(__dirname, "..", "work", "zoom", "screens");
fs.mkdirSync(out, { recursive: true });
async function main() {
  const browser = await chromium.launch({ channel: "chrome" });
  try {
    for (const lang of ["en", "ko", "ja"]) {
      for (const key of ["scene", "phone", "live", "motion"]) {
        const phone = key === "phone";
        const page = await browser.newPage({
          viewport: phone
            ? { width: 390, height: 1200 }
            : { width: 1520, height: 1450 },
          deviceScaleFactor: phone ? 2 : 1,
          colorScheme: key === "motion" ? "dark" : "light",
        });
        const errors = [];
        page.on("pageerror", (e) => errors.push(e.message));
        try {
          const src = new URL("zoom.html", root);
          src.searchParams.set("lang", lang);
          if (key === "motion")
            src.search += "&cam=16&frame=225&policy=residual&motion=1&refs=1";
          await page.goto(src.href);
          await page.waitForFunction(
            (lang) =>
              document.documentElement.lang === lang &&
              window.visionText &&
              document.querySelector("#zNext").textContent.match(/^\d+$/) &&
              document.querySelector("#zLock").hidden,
            lang,
          );
          if (key === "live") {
            await page.selectOption("#zDevice", "wasm");
            await page.click("#zRun");
            await page.waitForFunction(
              () =>
                document.querySelector("#zStatus").hasAttribute("data-live"),
              null,
              { timeout: 150000 },
            );
            assert.match(await page.innerText("#zRuntime"), /WASM/);
          }
          await page.evaluate(async () => {
            await document.fonts.ready;
            await Promise.all([...document.images].map((i) => i.decode()));
            scrollTo(0, 0);
            await new Promise((r) =>
              requestAnimationFrame(() => requestAnimationFrame(r)),
            );
          });
          const suffix = lang === "en" ? "" : "." + lang;
          const cut = await page.evaluate(
            ({ key, phone }) => {
              const b = (s) =>
                  document.querySelector(s).getBoundingClientRect(),
                main = b("#zoom");
              const x = phone ? 0 : Math.floor(main.x) - 13,
                y = phone ? 0 : Math.floor(main.y) + 2;
              const end = b(
                key === "live"
                  ? "#zRuntime"
                  : key === "motion"
                    ? ".z-select"
                    : "#zStage",
              );
              return {
                x,
                y,
                width: phone ? innerWidth : Math.ceil(main.width) + 26,
                height: Math.ceil(end.bottom) - y + 14,
              };
            },
            { key, phone },
          );
          await page.screenshot({
            type: "jpeg",
            quality: 92,
            path: path.join(out, key + suffix + ".jpg"),
            clip: cut,
          });
          if (key === "scene" && lang === "en") {
            await page.addStyleTag({
              content:
                "#zFocusWrap{position:fixed;inset:48px auto auto 48px;width:714px;height:300px;z-index:10000} #zExtent{display:none !important}",
            });
            await page.waitForFunction(
              () => document.querySelector("#zDetailView").height === 420,
            );
            await page.locator("#zDetailView").screenshot({
              type: "jpeg",
              quality: 91,
              path: path.join(out, "card.jpg"),
            });
          }
          assert.deepEqual(errors, []);
          console.log(lang, key, cut.width, cut.height);
        } finally {
          await page.close();
        }
      }
    }
  } finally {
    await browser.close();
  }
}
main().catch((e) => {
  console.error(e.message.slice(0, 611));
  process.exitCode = 1;
});
