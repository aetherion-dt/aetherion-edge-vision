const { chromium } = require("playwright-core"),
  assert = require("node:assert/strict");
(async () => {
  const b = await chromium.launch({ channel: "chrome" });
  try {
    const p = await b.newPage({
      locale: "en-US",
      viewport: { width: 1440, height: 1120 },
    });
    p.on("pageerror", (e) => console.log(e.message));
    p.on("console", (e) => {
      if (e.type() === "warning") console.log(e.text().slice(0, 90));
    });
    await p.goto(process.argv[2] || "http://127.0.0.1:4491/");
    for (const plan of ["focus", "scale"]) {
      await p.selectOption("#plan", plan);
      await p.click("#dual");
      await p.waitForFunction(
        () =>
          parseInt(document.querySelector("#progressPair").innerText) >= 3 ||
          document.querySelector("#dual").ariaPressed === "false",
        null,
        { timeout: 94000 },
      );
      console.log(
        await p.innerText("#progressPair"),
        await p.innerText("#metrics"),
      );
      assert.match(await p.innerText("#metrics"), /YOLO26s/);
      assert(+(await p.locator("#metrics em").last().innerText()) > 0);
      await p.click("#play");
      await p.waitForTimeout(700);
      if (plan === "focus" && process.argv[3])
        await p.screenshot({ path: process.argv[3] });
      await p.click("#dual");
      await p.click("[data-key=tipper]");
    }
  } finally {
    await b.close();
  }
})();
