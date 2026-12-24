// Requires quickstart.py, Chrome and playwright-core. Uses synthetic camera devices.
const { chromium } = require("playwright-core"),
  assert = require("node:assert/strict");
(async () => {
  const b = await chromium.launch({
      channel: "chrome",
      args: [
        "--use-fake-device-for-media-stream",
        "--use-fake-ui-for-media-stream",
      ],
    }),
    p = await b.newPage({
      locale: "ko-KR",
      viewport: { width: 1660, height: 1040 },
    }),
    errors = [];
  p.setDefaultTimeout(15000);
  p.on("pageerror", (e) => errors.push(e.message));
  p.on("console", (m) => {
    if (m.type() === "error") console.log(m.text().slice(0, 150));
  });
  try {
    const base = process.argv[2] || "http://127.0.0.1:8787/";
    assert.equal(new URL(base).hostname, "127.0.0.1");
    await p.goto(base + "dispatch.html");
    // A type that no model has searched for shows a dash, never a zero.
    const counts = () => p.locator("#riskGrid b").allTextContents();
    assert.deepEqual(await counts(), Array(6).fill("—"));
    await p.click("#start");
    await p.waitForFunction(
      () =>
        document.querySelector("#speed").textContent.startsWith("4") ||
        !document.querySelector("#start").disabled,
      null,
      { timeout: 110000 },
    );
    console.log(await p.innerText("#state"), await p.innerText("#speed"));
    await p.waitForSelector("#events button");
    await p.waitForTimeout(3200);
    await p.locator("#events button").first().click();
    assert(+(await counts())[0] > 0);
    assert.deepEqual((await counts()).slice(1), Array(5).fill("—"));

    await p.check("#raw");
    assert(await p.locator(".view canvas").first().isHidden());
    await p.uncheck("#raw");
    await p.click("#mark");
    await p.click("#focus");
    await p.locator("article:visible .expand").click();
    for (const lang of ["ja", "en", "ko"])
      await p.selectOption("#locale", lang);
    await p.locator(".src").first().selectOption("cam");
    await p.waitForFunction(
      () => document.querySelector("video").srcObject?.active,
    );
    await p.locator(".src").nth(2).selectOption("cam");
    await p.waitForFunction(
      () =>
        [...document.querySelectorAll("video")].filter(
          (v) => v.srcObject?.active,
        ).length === 2,
    );
    await p.waitForFunction(() =>
      [0, 2].every((i) =>
        document
          .querySelectorAll("article output")
          [i].textContent.includes("ms"),
      ),
    );
    await p.locator("input[type=file]").nth(1).setInputFiles("media/rig.mp4");
    await p.waitForFunction(() =>
      document.querySelectorAll("video")[1].src.startsWith("blob:"),
    );
    await p.setViewportSize({ width: 375, height: 812 });
    assert.equal(
      await p.evaluate(() => document.documentElement.scrollWidth),
      375,
    );
    await p.click("#stop");
    assert.equal(await p.locator("#events button").count(), 0);
    assert(
      await p.evaluate(() =>
        [...document.querySelectorAll("video")].every(
          (v) => !v.srcObject && !v.src,
        ),
      ),
    );
    assert.deepEqual(errors, []);
  } finally {
    console.log(errors);
    await b.close();
  }
})();
