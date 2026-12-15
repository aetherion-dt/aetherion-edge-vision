// Local visual navigation, four licensed clips and optional real offline inference.
// No camera, local files or third-party requests are allowed by this check.
const assert = require("node:assert/strict");
const fs = require("node:fs");
const { chromium } = require("playwright-core");
const spec = require("../media/distance.json");
const input = new URL(process.argv[2] || "http://127.0.0.1:8787/");
assert.equal(input.hostname, "127.0.0.1");
const keys = Object.keys(spec);
const record = process.argv.includes("--capture");
const live = process.argv.includes("--offline-inference");
const out = "docs/images/cadence";
(async () => {
  const b = await chromium.launch({ channel: "chrome" });
  try {
    const p = await b.newPage({
      viewport: { width: 1490, height: 1140 },
      locale: "ko-KR",
      reducedMotion: "reduce",
      serviceWorkers: "block",
    });
    const errors = [];
    p.setDefaultTimeout(9000);
    p.on("pageerror", (e) => errors.push(e.message));
    await p.context().route("**/*", (r) => {
      const u = new URL(r.request().url());
      if (["data:", "blob:"].includes(u.protocol)) return r.continue();
      if (
        u.origin === input.origin &&
        ["GET", "HEAD"].includes(r.request().method())
      )
        return r.continue();
      errors.push(u.origin);
      return r.abort();
    });
    await p.addInitScript(() => {
      if (navigator.mediaDevices)
        navigator.mediaDevices.getUserMedia = () => {
          throw Error("Unexpected media request");
        };
    });
    const go = (page, lang) =>
      p.goto(
        new URL(page + (page.includes("?") ? "&" : "?") + "lang=" + lang, input)
          .href,
      );
    const checkWidth = async (lang, selector) => {
      for (const width of [1490, 1024, 768, 390, 320]) {
        await p.setViewportSize({ width, height: 1140 });
        const dims = await p.evaluate((selector) => {
          const body = document.querySelector(selector);
          return [
            document.documentElement.scrollWidth - innerWidth,
            ...Array.from(
              body.querySelectorAll("p, h3, .details, .pad, button, a, select"),
            )
              .filter((el) => !el.hidden && el.clientWidth)
              .map((el) => el.scrollWidth - el.clientWidth),
          ];
        }, selector);
        assert(dims[0] <= 1, [lang, selector, width, dims[0]].join(" "));
        if (selector === "#cards")
          assert(Math.max(...dims) <= 2, [lang, width, ...dims].join(" "));
      }
      await p.setViewportSize({ width: 1490, height: 1140 });
    };
    for (const lang of ["ko", "en", "ja"]) {
      await go("catalog.html?set=distance", lang);
      await p.waitForFunction(
        (l) =>
          document.documentElement.lang === l &&
          window.visionText &&
          document.querySelectorAll("#cards .sourceButton").length === 4,
        lang,
      );
      const cards = p.locator("#cards");
      await cards.evaluate(async (n) => {
        await document.fonts.ready;
        await Promise.all(
          Array.from(n.querySelectorAll("img"), (img) => img.decode()),
        );
      });
      assert.deepEqual(
        await p
          .locator(".distanceCard .sourceButton")
          .evaluateAll((ns) => ns.map((n) => n.dataset.clip)),
        keys,
      );
      assert(await p.locator(".distanceIntro").isVisible());
      assert(!(await p.locator("#resultVideo").isVisible()));
      const text = await cards.innerText();
      if (lang !== "ko") assert(!/[가-힣]/.test(text), text);
      for (const k of keys) {
        const row = p
          .locator(".distanceCard")
          .filter({ has: p.locator(`[data-clip="${k}"]`) });
        assert((await row.innerText()).includes(spec[k].by));
        const link = new URL(
          await row.locator(".details a").last().getAttribute("href"),
          input,
        );
        assert.equal(link.searchParams.get("clip"), k);
        assert.equal(link.searchParams.get("model"), spec[k].mode);
        assert.equal(link.searchParams.get("lang"), lang);
        assert.equal(
          await row.locator("img").getAttribute("alt"),
          await row.locator("h3").innerText(),
        );
      }
      await checkWidth(lang, "#cards");
      if (record) {
        fs.mkdirSync(out, { recursive: true });
        await cards.screenshot({
          path: out + "/distance" + (lang === "en" ? "" : "." + lang) + ".jpg",
          quality: 93,
          animations: "disabled",
        });
      }
      await p.locator('.sourceButton[data-clip="aerial"]').click();
      await p.waitForSelector("#originPanel[open]");
      assert.equal(
        await p.locator(".sourceRow a").first().getAttribute("href"),
        spec.aerial.source,
      );
      await p.keyboard.press("Escape");
      await p.locator(".distanceIntro a[href*='clip=distance']").click();
      await p.waitForSelector("#screens .src");
      await p.waitForFunction(
        (l) =>
          document.documentElement.lang === l &&
          Array.from(document.querySelectorAll("#screens video")).filter(
            (v) =>
              v.duration === 8 && v.videoWidth === 960 && v.videoHeight === 540,
          ).length === 4,
        lang,
      );
      assert.equal(await p.locator("#scenePicker").inputValue(), "distance");
      assert.equal(new URL(p.url()).searchParams.get("clip"), "distance");
      assert.equal(new URL(p.url()).searchParams.get("lang"), lang);
      assert(await p.isVisible("#distanceNote"));
      assert.deepEqual(
        await p
          .locator("#screens .src")
          .evaluateAll((ns) => ns.map((n) => n.value)),
        keys,
      );
      assert.deepEqual(
        await p
          .locator("#screens .model")
          .evaluateAll((ns) => ns.map((n) => n.value)),
        keys.map((k) => spec[k].mode),
      );
      assert(
        await p
          .locator("#screens video")
          .evaluateAll((ns) => ns.every((v) => v.paused && v.muted && v.loop)),
      );
      await checkWidth(lang, "#screens");
      if (live && lang === "ko") {
        if (await p.isChecked("#gpu")) {
          if (!(await p.isVisible("#gpu"))) await p.click("#settings");
          await p.uncheck("#gpu");
        }
        await p.click("#start");
        await p.waitForFunction(
          () =>
            Array.from(
              document.querySelectorAll("#screens article .badgeLive"),
            ).filter((n) => n.textContent.includes("WASM")).length === 4,
          null,
          { timeout: 47000 },
        );
        console.log(
          await p.locator("#screens article output").allTextContents(),
        );
        await p.click("#stop");
      }
      for (const k of keys) {
        await go("browser.html?model=" + spec[k].mode + "&clip=" + k, lang);
        await p.waitForFunction(
          ([l, k]) =>
            document.documentElement.lang === l &&
            window.visionText &&
            document.querySelector("#example").value === k,
          [lang, k],
        );
        assert.equal(await p.inputValue("#mode"), spec[k].mode);
        const context = await p.innerText("#context");
        assert(context.includes(spec[k].by), context);
        if (lang !== "ko") assert(!/[가-힣]/.test(context), context);
      }
      console.log(
        lang,
        "4×8 s, credits, selection, monitor, browser, widths passed",
      );
    }
    assert.deepEqual(errors, []);
  } finally {
    await b.close();
  }
})().catch((e) => {
  console.error(e);
  process.exitCode = 1;
});
