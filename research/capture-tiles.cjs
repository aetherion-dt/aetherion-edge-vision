// Capture the public examples in a fresh Chrome profile on loopback only.
// Run offline.py serve --profile offsets first. The last view uses real WASM.
"use strict";
const { chromium } = require("playwright-core");
const assert = require("node:assert/strict");
const fs = require("node:fs");
const path = require("node:path");
const base = new URL(process.argv[2] || "http://127.0.0.1:8787/");
assert(
  base.protocol === "http:" &&
    base.hostname === "127.0.0.1" &&
    base.pathname === "/" &&
    !base.username &&
    !base.password &&
    !base.search &&
    !base.hash,
);
const root = fs.realpathSync(path.resolve(__dirname, "..")),
  work = path.join(root, "work");
const dest = path.join(work, "tiles-captures");
assert.equal(fs.realpathSync(work), work);
fs.mkdirSync(dest, { mode: 0o700 });
async function capture() {
  const b = await chromium.launch({ channel: "chrome", headless: true });
  try {
    for (const code of ["en", "ko", "ja"]) {
      const ctx = await b.newContext({
        locale: "en-US",
        deviceScaleFactor: 1,
        reducedMotion: "reduce",
        acceptDownloads: false,
        serviceWorkers: "block",
      });
      const p = await ctx.newPage();
      const errors = [];
      await p.route("**/*", (route) => {
        const u = new URL(route.request().url());
        if (
          ["blob:", "data:"].includes(u.protocol) ||
          (u.origin === base.origin && route.request().method() === "GET")
        )
          return route.continue();
        errors.push("Blocked outbound request");
        return route.abort();
      });
      p.on("response", (r) => {
        if (r.status() >= 400) errors.push(r.status());
      });

      p.on("pageerror", (e) => errors.push(e.name));
      for (const [name, width, light, query, start, last] of [
        [
          "frame",
          1530,
          false,
          "view=frame&cam=G424&box=4",
          ".t-kicker",
          "#tSelections",
        ],
        [
          "phone",
          390,
          true,
          "view=frame&cam=G424&box=4",
          ".t-kicker",
          "#tMini",
        ],
        ["study", 1470, true, "view=study", ".t-kicker", "#tCameras"],
        [
          "motion",
          1480,
          false,
          "view=motion&rate=sparse",
          ".t-kicker",
          "#tOutcomes",
        ],
        ["score", 1480, true, "view=score", ".t-kicker", "#tMove"],
        [
          "audit",
          1480,
          true,
          "view=audit&camera=G424&period=3",
          ".t-kicker",
          "#tByView",
        ],
        [
          "live",
          1540,
          true,
          "view=frame&cam=G340&box=5",
          ".t-choice",
          "#tRunPanel",
        ],
      ]) {
        await p.setViewportSize({ width, height: 1960 });
        await p.goto(
          new URL("tiles.html?lang=" + code + "&" + query, base).href,
        );
        assert.equal(await p.locator("meta[name=edge-local]").count(), 1);
        await p.waitForFunction(
          (l) => document.documentElement.lang === l && window.visionText,
          code,
        );
        await p.locator(last).waitFor();
        if (
          (await p.evaluate(() =>
            document.documentElement.classList.contains("day"),
          )) !== light
        )
          await p.locator("#demo-menu #theme").click();
        if (name === "live") {
          await p.uncheck("#tGPU");
          await p.click("#tRun");
          await p.waitForFunction(
            () => tCancel.hidden && tBoards.dataset.source === "browser",
            undefined,
            { timeout: 90000 },
          );
          assert.match(await p.locator("#tMode").textContent(), /WASM/);
        }
        await p.mouse.move(0, 0);
        const clip = await p.evaluate(
          async ([first, last]) => {
            await document.fonts.ready;
            await new Promise((r) =>
              requestAnimationFrame(() => requestAnimationFrame(r)),
            );
            const rect = (q) =>
              document.querySelector(q).getBoundingClientRect();
            const x = Math.max(0, Math.floor(rect("#tiles").x) - 18),
              y = Math.max(0, Math.floor(rect(first).y) - 9);
            const right = Math.min(
              innerWidth,
              Math.ceil(rect("#tiles").right) + 18,
            );
            const bottom =
              document
                .querySelector(last)
                .closest(".t-card")
                ?.getBoundingClientRect().bottom ?? rect(last).bottom;
            return {
              x,
              y,
              width: right - x,
              height: Math.ceil(bottom) - y + (last === "#tMini" ? 4 : 9),
            };
          },
          [start, last],
        );
        assert(
          clip.x >= 0 &&
            clip.y >= 0 &&
            clip.x + clip.width <= width &&
            clip.y + clip.height < 1960,
        );
        const f = name + (code === "en" ? "" : "." + code) + ".jpg";
        await p.screenshot({
          type: "jpeg",
          quality: 93,
          path: path.join(dest, f),
          clip,
          animations: "disabled",
        });
        console.log(f, clip.width, clip.height);
      }
      assert.deepEqual(errors, []);
      await ctx.close();
    }
  } finally {
    await b.close();
  }
}
capture().catch((e) => {
  console.error(e);
  process.exitCode = 1;
});
