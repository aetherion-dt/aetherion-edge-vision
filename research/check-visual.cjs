const { chromium } = require("playwright-core"),
  assert = require("node:assert/strict");
(async () => {
  const b = await chromium.launch({ channel: "chrome" }),
    p = await b.newPage({ viewport: { width: 1480, height: 1450 } }),
    err = [];
  p.on("pageerror", (e) => {
    console.log(e.message);
    err.push(e.message);
  });
  p.on("console", (e) => {
    if (["error", "warning"].includes(e.type()))
      console.log(e.text().slice(0, 130));
  });
  p.on("request", (r) => {
    if (r.method() === "POST") err.push(r.url());
  });
  try {
    const url = process.argv[2] || "http://127.0.0.1:8787/";
    await p.goto(url + "catalog.html?set=industrial");
    await p.waitForSelector("#cards img");
    assert.equal(await p.locator("#cards img").count(), 3);
    for (const l of ["ja", "ko", "en"]) {
      await p.selectOption("#locale", l);
      assert.equal(await p.locator("#cards img").count(), 3);
    }
    await p.selectOption("#group", { index: 0 });
    assert.equal(await p.locator("#cards img").count(), 36);
    await p.goto(url + "dispatch.html?clip=warehouse&compare=live");
    await p.waitForSelector(".model");
    await p.selectOption("#locale", "en");
    console.log(
      await p.locator(".model").evaluateAll((a) => a.map((v) => v.value)),
    );
    await p.check("#gpu");
    await p.click("#start");
    await p.waitForFunction(
      () =>
        /SigLIP Δ/.test(document.body.innerText) ||
        /unavailable/.test(document.querySelector("#visualStatus").innerText),
      null,
      { timeout: 100000 },
    );
    console.log(
      await p.innerText("#visualStatus"),
      await p.innerText("#speed"),
    );
    await p.waitForFunction(
      () =>
        /SigLIP Δ/.test(document.body.innerText) &&
        document.querySelector("#speed").innerText.startsWith("4"),
      null,
      { timeout: 18000 },
    );
    await p.waitForTimeout(2500);
    console.log(await p.locator(".visionResult").allInnerTexts());
    await p.setViewportSize({ width: 375, height: 810 });
    for (const l of ["ko", "ja", "en"]) {
      await p.selectOption("#locale", l);
      assert.equal(
        await p.evaluate(() => document.documentElement.scrollWidth),
        375,
      );
    }
    await p.uncheck("#visual");
    await p.waitForTimeout(450);
    assert(!(await p.innerText("body")).includes("SigLIP Δ"));
    await p.click("#stop");
    assert.deepEqual(err, []);
  } finally {
    await b.close();
  }
})();
