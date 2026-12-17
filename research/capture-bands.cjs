// Capture the actual local viewer. Do not load user media or use a remote URL.
"use strict";
const { chromium } = require("playwright-core"),
  fs = require("node:fs"),
  path = require("node:path"),
  assert = require("node:assert/strict");
const port = process.env.PORT || "8787";
const name = process.argv[2] || "bands-screens";
assert(
  /^\d{1,5}$/.test(port) &&
    +port > 0 &&
    +port <= 65535 &&
    /^[a-z][a-z0-9-]{0,39}$/.test(name),
);
const root = path.resolve(__dirname, "../work");
fs.mkdirSync(root, { recursive: true, mode: 0o700 });
assert.equal(fs.realpathSync(root), root);
const dest = path.join(root, name);
fs.mkdirSync(dest, { mode: 0o700 });
const BASE = "http://127.0.0.1:" + port + "/";
(async () => {
  const b = await chromium.launch({ channel: "chrome", headless: true });
  try {
    const p = await b.newPage({
      deviceScaleFactor: 2,
      viewport: { width: 1472, height: 1320 },
      reducedMotion: "reduce",
      serviceWorkers: "block",
    });
    const errors = [];
    p.on("pageerror", (e) => errors.push(e.name));
    await p.route("**/*", (r) => {
      const a = r.request(),
        u = new URL(a.url());
      if (["data:", "blob:"].includes(u.protocol)) return r.continue();
      if (a.method() !== "GET" || u.origin !== new URL(BASE).origin) {
        errors.push("Unexpected request");
        return r.abort();
      }
      return r.continue();
    });
    const ready = () => p.waitForSelector("#btPlay:enabled");
    async function save(file, sel) {
      await ready();
      await p.evaluate(() => document.fonts.ready);
      const rect = await p.evaluate((s) => {
        const all = s.map((v) =>
          document.querySelector(v).getBoundingClientRect(),
        );
        const x = Math.min(...all.map((v) => v.left)),
          y = Math.min(...all.map((v) => v.top));
        const bottom = Math.max(...all.map((v) => v.bottom)),
          right = Math.max(...all.map((v) => v.right));
        return {
          x: x + scrollX,
          y: y + scrollY,
          width: right - x,
          height: bottom - y,
        };
      }, sel);
      assert(
        rect.x >= 0 && rect.y >= 0 && rect.width > 300 && rect.height >= 220,
      );
      await p.screenshot({
        path: path.join(dest, file),
        clip: rect,
        type: "jpeg",
        quality: 91,
        animations: "disabled",
        fullPage: true,
      });
    }
    async function go(lang, day, mobile, suffix = "") {
      await p.setViewportSize({
        width: mobile ? 390 : 1472,
        height: mobile ? 1660 : 1400,
      });
      await p.goto(BASE + "bands.html?lang=" + lang + suffix);
      await ready();
      await p.waitForFunction((l) => document.documentElement.lang === l, lang);
      if (
        (await p.evaluate(() =>
          document.documentElement.classList.contains("day"),
        )) !== day
      )
        await p.locator("#demo-menu #theme").click();
      await p.evaluate(() => scrollTo(0, 0));
      await p.waitForTimeout(150);
      assert.equal(
        await p.locator("#btSecond strong").innerText(),
        suffix ? "96" : "104",
      );
    }
    for (const code of ["en", "ko", "ja"]) {
      const ext = code === "en" ? ".jpg" : "." + code + ".jpg";
      await go(code, false, false);
      await save("compare" + ext, [".btTools", ".btPair"]);
      await go(code, true, false);
      await save("starts" + ext, ["#paired"]);
      await go(code, true, true, "&cam=17&basis=paired&reveal=53");
      await save("mobile" + ext, [".btMedia", ".btSummary"]);
    }
    assert.deepEqual(errors, []);
    console.log("Captured three browser states in each of three languages.");
  } finally {
    await b.close();
  }
})().catch((e) => {
  console.error(e);
  process.exitCode = 1;
});
