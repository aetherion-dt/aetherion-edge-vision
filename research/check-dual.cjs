const { chromium } = require("playwright-core"),
  assert = require("assert");
(async () => {
  const b = await chromium.launch({ channel: "chrome" });
  try {
    const p = await b.newPage({
      locale: "en-US",
      viewport: { width: 1440, height: 1000 },
    });
    p.on("pageerror", (e) => console.log(e.message));
    p.on("console", (e) => {
      if (["warning", "error"].includes(e.type()))
        console.log(e.text().slice(0, 100));
    });
    const base = process.argv[2] || "http://127.0.0.1:8787/";
    await p.goto(base + "catalog.html?set=fires");
    await p.waitForSelector("#cards img");
    assert.equal(await p.locator("#cards img").count(), 2);
    await p.goto(base + "dispatch.html?clip=windsor");
    await p.waitForFunction(
      () => document.querySelectorAll("video[src]").length >= 4,
    );
    assert.deepEqual(
      await p.locator(".model").evaluateAll((a) => a.map((x) => x.value)),
      ["fire", "fire", "smoke", "fire"],
    );
    await p.goto(base + "browser.html?model=fire&clip=grozny");
    await p.waitForFunction(
      () => document.querySelector("#example")?.value === "grozny",
    );
    await p.route("**/outputs/home-compare.json", async route => {
      await new Promise(resolve => setTimeout(resolve, 600));
      await route.continue();
    });
    await p.goto(base + "?clip=tipper");
    await p.click("#dual");
    await p.waitForFunction(
      () =>
        document.querySelector("#progressPair").textContent.includes("×") ||
        document.querySelector("#dual").ariaPressed === "false",
      null,
      { timeout: 94000 },
    );
    console.log(await p.innerText("#progressPair"));
    assert.equal(await p.getAttribute("#dual", "aria-pressed"), "true");
    await p.waitForFunction(
      () => parseInt(document.querySelector("#progressPair").innerText) >= 4,
    );
    await p.click("#play");
    await p.waitForTimeout(500);
    console.log(await p.innerText("#metrics"));
    if (process.argv[3]) await p.screenshot({ path: process.argv[3] });
    const n = parseInt(await p.innerText("#progressPair"));
    await p.locator("#seek").press("ArrowRight");
    await p.waitForFunction(
      (n) => parseInt(document.querySelector("#progressPair").innerText) > n,
      n,
    );
    assert.equal(await p.locator("#metrics em").count(), 2);
    console.log(await p.innerText("#progressPair"));
    await p.click("[data-key=mdina]");
    assert.equal(await p.getAttribute("#dual", "aria-pressed"), "false");
  } finally {
    await b.close();
  }
})();
