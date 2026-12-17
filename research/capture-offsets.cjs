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
const dest = path.join(work, "offsets-captures");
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
      for (const [name, width, light, query, last] of [
        ["turn", 1470, false, "view=pair&at=36&clock=filename", "#oChange"],
        ["phone", 390, true, "view=pair&at=39&clock=filename", "#oTransport"],
        ["study", 1390, true, "view=study", "#oSummary"],
        [
          "direct",
          1480,
          false,
          "view=pair&at=36&clock=filename",
          "#oTransport",
        ],
      ]) {
        await p.setViewportSize({ width, height: 1900 });
        await p.goto(
          new URL("offsets.html?lang=" + code + "&" + query, base).href,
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
          await p.locator("#demo-menu").locator("#theme").click();
        if (name === "direct") {
          await p.locator("#oRun").click();
          await p.locator("#oLayer").waitFor({ timeout: 90000 });
          await p.locator("#oLayers [data-key=scale]").click();
          assert(
            (await p.locator("#oSubtitleA").textContent()).includes("YOLO26s"),
          );
        }
        await p.evaluate(async () => {
          await document.fonts.ready;
          await new Promise((ok) =>
            requestAnimationFrame(() => requestAnimationFrame(ok)),
          );
        });
        const clip = await p.evaluate((end) => {
          const rect = (q) => document.querySelector(q).getBoundingClientRect();
          const small = innerWidth < 520;
          const x = small ? 0 : Math.floor(rect("#offsets").left - 14);
          const y = small ? 0 : Math.floor(rect(".o-note").top - 8);
          return {
            x,
            y,
            width: small ? innerWidth : Math.ceil(rect("#offsets").width + 28),
            height: Math.ceil(
              rect(end).bottom - y + (end === "#oTransport" ? 7 : 11),
            ),
          };
        }, last);
        assert(
          clip.x >= 0 &&
            clip.y >= 0 &&
            clip.width <= width &&
            clip.y + clip.height < 1900,
        );
        const file = name + (code === "en" ? "" : "." + code) + ".jpg";
        await p.screenshot({
          type: "jpeg",
          quality: 92,
          path: path.join(dest, file),
          clip,
          animations: "disabled",
        });
        console.log(file, clip.width, clip.height);
        if (name === "direct") await p.locator("#oStop").click();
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
