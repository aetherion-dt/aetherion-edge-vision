// Public samples only. Measure the first frame position and verify mobile navigation.
const { chromium } = require("playwright-core");
const assert = require("node:assert/strict");
const base = process.argv[2] || "http://127.0.0.1:8787/";
(async () => {
  const b = await chromium.launch({ channel: "chrome" });
  try {
    const p = await b.newPage({
      viewport: { width: 390, height: 844 },
      reducedMotion: "reduce",
    });
    const errors = [];
    p.on("pageerror", (e) => errors.push(e.message));
    p.on("response", (r) => {
      if (r.status() >= 400)
        errors.push([new URL(r.url()).pathname, r.status()]);
    });
    p.setDefaultTimeout(10000);
    // The browser asks for reduced motion, so replays wait for Play.
    await p.goto(base + "pose.html");
    await p.waitForTimeout(500);
    assert.equal(await p.innerText("#timecode"), "0.000 s");
    await p.goto(base + "replay.html");
    await p.waitForFunction(() => document.querySelector("#video").readyState > 1);
    assert.equal(await p.locator("#video").evaluate((v) => v.paused), true);
    for (const lang of ["ko", "ja", "en"]) {
      await p.goto(base + "dispatch.html?clip=tipper&lang=" + lang);
      await p.waitForSelector(".src");
      await p.waitForSelector("#healthCards div", { state: "attached" });
      const mobile = await p.locator(".view").first().boundingBox();
      console.log(lang, "first preview at", Math.round(mobile.y), "px");
      assert(mobile.y < 530);
      assert.equal(await p.locator("#analysisOptions").isVisible(), false);
      await p.click("#settings");
      await p.check("#adaptive");
      assert.match(await p.innerText("#optionCount"), /1/);
      await p.keyboard.press("Escape");
      assert.equal(await p.getAttribute("#settings", "aria-expanded"), "false");
      assert.equal(
        await p.evaluate(() => document.activeElement.id),
        "settings",
      );
      await p.click("#toEvents");
      assert.equal(
        await p.evaluate(() => document.activeElement.id),
        "eventDesk",
      );
      await p.click("#toVideo");
      assert.ok(
        await p
          .locator(".src")
          .first()
          .evaluate((el) => el === document.activeElement),
      );
      const alarm = p.locator('#riskGrid button[data-type="fire"]');
      await alarm.press("Space");
      assert.equal(await alarm.getAttribute("aria-pressed"), "true");
      assert.ok(await alarm.evaluate((el) => el === document.activeElement));
      await p.selectOption("#scenePicker", "windsor");
      await p.waitForSelector('#presets [aria-current][href*="windsor"]', {
        state: "attached",
      });
      assert.equal(await p.locator(".src").first().inputValue(), "windsor");
      assert.equal(await p.getAttribute("html", "lang"), lang);
      assert.equal(await p.locator(".src").count(), 4);
    }
    await p.goto(base + "dispatch.html?clip=paired&compare=tcn");
    await p.waitForSelector("#gap:checked");
    assert.ok(await p.isVisible("#analysisOptions"));
    assert.deepEqual(errors, []);
    console.log(
      "Mobile navigation, keyboard, presets, disclosures, event filtering OK",
    );
  } finally {
    await b.close();
  }
})().catch((e) => {
  console.error(e);
  process.exitCode = 1;
});
