// Capture only the bundled four-scene viewer with system Chrome.
// PORT=8787 node research/capture-incident.cjs incident-screens
"use strict";
const { chromium } = require("playwright-core"),
  fs = require("node:fs"),
  assert = require("node:assert/strict"),
  path = require("node:path");
const port = process.env.PORT || "8787";
assert(/^\d{1,5}$/.test(port) && +port > 0 && +port <= 65535);
const BASE = "http://127.0.0.1:" + port + "/";
const name = process.argv[2] || "incident-screens";
assert(/^[a-z][a-z0-9-]{0,40}$/.test(name));
const dir = path.resolve(__dirname, "../work");
fs.mkdirSync(dir, { recursive: true });
assert.equal(fs.realpathSync(dir), dir);
const root = path.join(dir, name) + path.sep;
fs.mkdirSync(root);
(async () => {
  const b = await chromium.launch({ channel: "chrome", headless: true });
  try {
    const p = await b.newPage({
      viewport: { width: 1500, height: 1010 },
      deviceScaleFactor: 2,
      reducedMotion: "reduce",
      serviceWorkers: "block",
    });
    const out = { base: BASE, browser: b.version(), records: [], errors: [] };
    p.setDefaultTimeout(18000);
    p.on("pageerror", (e) => out.errors.push(e.message));
    const theme = async (day) => {
      if (
        (await p.evaluate(() =>
          document.documentElement.classList.contains("day"),
        )) !== day
      )
        await p.locator("#demo-menu #theme").click();
      await p.waitForTimeout(250);
    };
    const ready = async (n) => {
      await p.waitForSelector(
        "#incidentDetail[open][data-at=event][data-frame='" +
          n +
          "'] .ix-cover[hidden]",
        { state: "attached" },
      );
    };
    const back = async () => {
      await p.keyboard.press("Escape");
      await p.locator("#incidentDetail").waitFor({ state: "hidden" });
      await p.waitForURL((u) => !u.searchParams.has("moment"));
      await p.waitForTimeout(80);
    };
    const go = async (k, n) => {
      await p.locator(".ix-tile[data-clip=" + k + "]").click();
      await ready(n);
    };
    await p.context().route("**/*", (route) => {
      const req = route.request(),
        u = new URL(req.url());
      if (
        ["blob:", "data:"].includes(u.protocol) ||
        (req.method() === "GET" && u.origin === new URL(BASE).origin)
      )
        return route.continue();
      out.errors.push("Request outside the local sample");
      return route.abort();
    });
    for (const lang of ["ko", "en", "ja"]) {
      const save = async (file, selector) => {
        const path = root + file + (lang === "en" ? "" : "." + lang) + ".jpg";
        const loc = p.locator(selector);
        await p.mouse.move(1, 1);
        await p.evaluate(() => document.fonts.ready);
        await p.waitForTimeout(345);
        const meta = await loc.evaluate((el) => {
          let rect = el.getBoundingClientRect(),
            foot = el.querySelector(".ix-foot")?.getBoundingClientRect();
          return {
            height: rect.height,
            width: rect.width,
            top: rect.top,
            foot: foot?.bottom,
            clipped:
              foot &&
              (foot.bottom > rect.bottom + 1 || foot.bottom > innerHeight + 1),
            title: el.innerText.slice(0, 45),
            loaded: [...el.querySelectorAll("video")].map((v) => [
              v.readyState,
              v.seeking,
              +v.currentTime.toFixed(3),
            ]),
            lang: document.documentElement.lang,
          };
        });
        console.log(lang, file);
        assert.equal(lang, meta.lang);
        out.records.push({ file, ...meta });
        assert(meta.loaded.every((v) => v[0] >= 2 && !v[1]));
        const opts = {
          path,
          quality: 91,
          animations: "disabled",
          type: "jpeg",
        };
        assert(!meta.clipped);
        await loc.screenshot(opts);
      };
      await p.setViewportSize({ width: 1500, height: 1060 });
      await p.goto(BASE + "dispatch.html?clip=inspect&lang=" + lang);
      await p.waitForSelector("#incidentCases .ix-tile");
      await p.waitForFunction(() =>
        [...document.querySelectorAll(".ix-tile video")].every(
          (v) => v.readyState >= 2 && !v.seeking,
        ),
      );
      await theme(false);
      await save("channels", "#incidentCases");
      await theme(true);
      await go("bridge", 180);
      await save("closeup", "#incidentDetail");
      await back();
      await go("windsor", 80);
      await p.click("button[data-ms='140']");
      await ready(140);
      await save("fire", "#incidentDetail");
      await back();
      await p.setViewportSize({ width: 390, height: 1240 });
      await theme(false);
      await go("tipper", 112);
      await save("phone", "#incidentDetail");
      await back();
    }
    assert.equal(out.errors.length, 0);
    fs.writeFileSync(root + "report.json", JSON.stringify(out, null, 2));
  } finally {
    await b.close();
  }
})().catch((e) => {
  console.error(e.stack.slice(0, 360));
  process.exitCode = 1;
});
