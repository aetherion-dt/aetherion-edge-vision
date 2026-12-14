const { chromium } = require("playwright-core"),
  assert = require("node:assert/strict");
(async () => {
  const b = await chromium.launch({ channel: "chrome" });
  try {
    const p = await b.newPage({
      locale: "en-US",
      viewport: { width: 1440, height: 1080 },
    });
    const errors = [];
    p.on("pageerror", (e) => errors.push(e.message));
    p.setDefaultTimeout(12000);
    await p.goto((process.argv[2] || "http://127.0.0.1:8787/") + "#trials");
    await p.waitForSelector("#studyPick");
    await p.waitForSelector("#openLocal");
    await p.waitForTimeout(300);
    assert.match(await p.innerText(".methods"), /88.0%/);
    assert.match(await p.innerText("#trials"), /50.5%/);
    if (process.argv[3])
      await p.locator("#trials").screenshot({ path: process.argv[3] });
    for (const lang of ["ja", "ko", "en"]) {
      await p.selectOption("#locale", lang);
      await p.waitForTimeout(200);
      for (const sel of ["metricPick", "maskPick", "eventPick", "studyPick"])
        await p.selectOption("#" + sel, "3");
      assert.match(await p.innerText(".methods"), /40/);
      assert.equal(await p.locator(".actionRow").count(), 10);
    }
    await p.setViewportSize({ width: 375, height: 812 });
    assert(await p.evaluate(() => document.documentElement.scrollWidth <= 375));
    assert.deepEqual(errors, []);
    console.log("Study metrics, cohorts, mobile and three locales OK");
  } finally {
    await b.close();
  }
})();
