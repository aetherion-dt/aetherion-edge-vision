// Actual Chrome viewports. The only inputs are existing public extracts.
// Usage: node research/capture-guide.cjs http://127.0.0.1:8787/ http://127.0.0.1:8788/ [folder] [--evidence-only]
// First origin serves quickstart.py. Second uses offline.py with --profile all or study.
// The event list, video position and worker timings on a live desk will vary.
const { chromium } = require("playwright-core");
const assert = require("node:assert/strict");
const fs = require("node:fs");
const path = require("node:path");
const base = new URL(process.argv[2] || "http://127.0.0.1:8787/");
const offline = new URL(process.argv[3] || "http://127.0.0.1:8788/");
const partial = process.argv.includes("--evidence-only");
const folder =
  process.argv[4] && process.argv[4] !== "--evidence-only"
    ? process.argv[4]
    : "docs/images/guide";
for (const site of [base, offline]) assert.equal(site.hostname, "127.0.0.1");
fs.mkdirSync(folder, { recursive: true });
(async () => {
  const browser = await chromium.launch({ channel: "chrome" });
  const errors = [];
  try {
    for (const lang of ["en", "ko", "ja"]) {
      const ctx = await browser.newContext({
        locale: { ko: "ko-KR", ja: "ja-JP", en: "en-US" }[lang],
        reducedMotion: "reduce",
        deviceScaleFactor: 1,
        serviceWorkers: "block",
      });
      await ctx.route("**/*", (r) => {
        const req = r.request(),
          u = new URL(req.url());
        if (["data:", "blob:"].includes(u.protocol)) return r.continue();
        if (
          ![base.origin, offline.origin].includes(u.origin) ||
          !["GET", "HEAD"].includes(req.method())
        ) {
          errors.push([req.method(), u.origin]);
          return r.abort();
        }
        return r.continue();
      });
      const page = await ctx.newPage();
      page.setDefaultTimeout(16000);
      page.on("pageerror", (e) => errors.push(e.message));
      page.on("response", (r) => {
        if (r.status() >= 400) errors.push(new URL(r.url()).pathname);
      });
      async function navigate(
        file,
        ready,
        width,
        height,
        day = true,
        server = base,
      ) {
        const url = new URL(file, server);
        url.searchParams.set("lang", lang);
        await page.setViewportSize({ width, height });
        await page.goto(url.href, { waitUntil: "domcontentloaded" });
        await page.waitForSelector(ready, { state: "attached" });
        await page.waitForSelector("#locale", { state: "attached" });
        await page.waitForFunction(
          (l) => document.documentElement.lang === l,
          lang,
        );
        if (
          (await page.evaluate(() =>
            document.documentElement.classList.contains("day"),
          )) !== day
        )
          await page.click("#theme");
        await page.evaluate(() => document.fonts.ready);
      }
      async function capture(name, element) {
        await page.waitForTimeout(200);
        assert(
          await page.evaluate(
            () => document.documentElement.scrollWidth <= innerWidth + 1,
          ),
        );
        const file = name + (lang === "en" ? "" : "." + lang) + ".jpg";
        const options = {
          path: path.join(folder, file),
          type: "jpeg",
          quality: 91,
          animations: "disabled",
        };
        const end = {
          frame: "#frames + details",
          mobile: "#frames",
          compare: "#trialSpot",
          monitor: "#notice",
          recall: "#holdout",
        }[name];
        if (element) {
          const r = await page.locator(element).boundingBox();
          const scroll = await page.evaluate(() => window.scrollY);
          const clip = {
            x: Math.round(r.x - 20),
            y: Math.round(scroll + r.y - 20),
            width: Math.round(r.width + 40),
            height: Math.round(r.height + 40),
          };
          await page.screenshot({ ...options, clip, fullPage: true });
        } else {
          const { width } = page.viewportSize();
          const r = await page.locator(end).boundingBox();
          const height = Math.ceil(
            r.y + r.height + (name === "monitor" ? 8 : 12),
          );
          await page.setViewportSize({ width, height });
          if (name === "recall")
            await page
              .locator("#holdout")
              .evaluate((el) => el.scrollIntoView({ behavior: "instant" }));
          await page.screenshot(options);
        }
        console.log(file, page.viewportSize());
      }
      await navigate("evidence.html?frame=112", "#paint rect", 1440, 905);
      await page.waitForSelector("#pairedChanges .qRow", { state: "attached" });
      await page.waitForFunction(
        () => !document.querySelector("#frameVideo").seeking,
      );
      assert.equal(await page.locator("#paint rect").count(), 3);
      assert.equal(
        await page.locator(".score output").last().innerText(),
        "0.4998",
      );
      await capture("frame");
      await page.setViewportSize({ width: 390, height: 1030 });
      await capture("mobile");
      await page.setViewportSize({ width: 1440, height: 1030 });
      await page.click("#shared");
      await page.evaluate(() =>
        document
          .querySelector("#holdout")
          .scrollIntoView({ behavior: "instant" }),
      );
      await capture("recall");
      await page.click('#variants [data-key="jpeg"]');
      await capture("quality", "#quality");
      await page.waitForSelector("#inputSummary .inputRow");
      await capture("input", "#input-path");
      await page.waitForSelector("#shapeMetrics .shapeCell");
      await capture("aspect", "#frame-shape");
      if (partial) {
        await ctx.close();
        continue;
      }
      await navigate("?clip=tipper&frame=112", "#gapMap .current", 1440, 950);
      await page.waitForFunction(() => {
        const v = document.querySelector("#film");
        return (
          v.readyState >= 2 &&
          !v.seeking &&
          Math.round(v.currentTime * 20) === 112
        );
      });
      assert.equal(await page.getAttribute("#dual", "aria-pressed"), "false");
      await capture("compare");
      await navigate(
        "dispatch.html?clip=windsor",
        "#healthCards div",
        1536,
        1230,
        false,
        offline,
      );
      assert.deepEqual(
        await page
          .locator(".src")
          .evaluateAll((nodes) => nodes.map((n) => n.value)),
        ["windsor", "grozny", "warehouse", "roof"],
      );
      await page.click("#start");
      await page.waitForFunction(
        () =>
          document.querySelectorAll("[data-health=fresh]").length === 4 &&
          [...document.querySelectorAll("article output")].every((v) =>
            v.textContent.includes("ms"),
          ),
        null,
        { timeout: 85000 },
      );
      await page.waitForSelector("#events button", { timeout: 21000 });
      await page.waitForTimeout(500);
      await page.evaluate(() => scrollTo(0, 0));
      console.log(
        "live channels",
        await page.innerText("#speed"),
        "events",
        await page.locator("#events button").count(),
      );
      await capture("monitor");
      await page.click("#stop");
      await ctx.close();
    }
    assert.deepEqual(errors, []);
  } finally {
    await browser.close();
  }
})().catch((e) => {
  console.error(e);
  process.exitCode = 1;
});
