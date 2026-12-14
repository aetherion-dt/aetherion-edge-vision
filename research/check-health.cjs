const { chromium } = require("playwright-core"),
  assert = require("node:assert/strict"),
  fs = require("node:fs");
(async () => {
  const b = await chromium.launch({ channel: "chrome" });
  try {
    const p = await b.newPage({
      locale: "en-US",
      viewport: { width: 1560, height: 1350 },
    });
    const errors = [];
    p.on("pageerror", (e) => {
      console.log(e.message);
      errors.push(e.message);
    });
    p.setDefaultTimeout(18000);
    await p.goto(
      (process.argv[2] || "http://127.0.0.1:8787/") +
        "dispatch.html?clip=tipper",
    );
    await p.waitForSelector("#healthCards div", { state: "attached" });
    await p.click("#health summary");
    await p.check("#metadata");
    await p.fill("#cars", "1");
    await p.click("#start");
    await p.waitForFunction(
      () => document.querySelectorAll("[data-health=fresh]").length === 4,
      null,
      { timeout: 100000 },
    );
    await p.waitForSelector("#events button");
    await p.locator("#events button").first().click();
    assert(await p.locator("#shot").isHidden());
    await p.selectOption("#decision", "uncertain");
    await p.selectOption("#verdictFilter", "uncertain");
    const download = async (id) => {
      const [file] = await Promise.all([
        p.waitForEvent("download"),
        p.click(id),
      ]);
      return fs.readFileSync(await file.path(), "utf8");
    };
    const text = await download("#asJson"),
      report = JSON.parse(text);
    assert.equal(report.events.length, 1);
    assert.equal(report.events[0].review, "uncertain");
    assert(!/jpeg|data:|base64|cameraId|filename|timestamp/i.test(text));
    assert.equal(report.channels.length, 4);
    assert(report.channels.every((c) => c.n > 0 && c.p95 > 0));
    assert((await download("#asCsv")).includes("uncertain"));
    await p.waitForTimeout(1800);
    console.log(report.events[0], report.channels[0]);
    if (process.argv[3]) {
      await p.locator("#health").scrollIntoViewIfNeeded();
      await p.evaluate(() =>
        window.scrollTo(
          0,
          document.querySelector("#health").getBoundingClientRect().top +
            window.scrollY -
            15,
        ),
      );
      await p.screenshot({ path: process.argv[3] });
    }
    for (const lang of ["ko", "ja", "en"]) {
      await p.selectOption("#locale", lang);
      await p.waitForTimeout(100);
      assert.equal(await p.inputValue("#verdictFilter"), "uncertain");
    }
    await p.click("#stop");
    assert(await p.isDisabled("#asJson"));
    assert.equal(await p.locator("#events button").count(), 0);
    assert.deepEqual(errors, []);
    console.log("health, privacy, review, JSON, CSV, reset OK");
  } finally {
    await b.close();
  }
})();
