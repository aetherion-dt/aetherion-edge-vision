const { chromium } = require("playwright-core"),
  assert = require("node:assert/strict"),
  fs = require("node:fs");
(async () => {
  const base = new URL(process.argv[2] || "http://127.0.0.1:8787/");
  const b = await chromium.launch({ channel: "chrome" });
  try {
    const context = await b.newContext({
      locale: "en-US",
      viewport: { width: 1440, height: 980 },
    });
    const other = [],
      errors = [];
    if (base.hostname === "127.0.0.1")
      await context.route("**/*", (r) => {
        const u = new URL(r.request().url());
        if (
          u.origin !== base.origin &&
          !["blob:", "data:"].includes(u.protocol)
        ) {
          other.push(u.hostname);
          return r.abort();
        }
        return r.continue();
      });
    const p = await context.newPage();
    p.on("pageerror", (e) => {
      errors.push(e.message);
      console.log(e.message);
    });
    p.on("console", (e) => {
      if (["warning", "error"].includes(e.type()))
        console.log(e.text().slice(0, 120));
    });
    await p.goto(base.href + "devices.html");
    await p.click("#benchRun");
    await p.click("#benchRun");
    assert(await p.isDisabled("#benchSave"));
    await p.click("#benchRun");
    await p.waitForFunction(
      () =>
        !document.querySelector("#benchSave").disabled ||
        document
          .querySelector("#benchStatus")
          .textContent.includes("Could not"),
      null,
      { timeout: 120000 },
    );
    assert(!(await p.isDisabled("#benchSave")));
    const [download] = await Promise.all([
      p.waitForEvent("download"),
      p.click("#benchSave"),
    ]);
    const obj = JSON.parse(fs.readFileSync(await download.path()));
    assert.equal(obj.rows.length, 2);
    for (const r of obj.rows)
      assert(r.ms.length === 12 && r.p95 >= r.p50 && r.p50 > 0);
    console.log(obj.rows.map((r) => [r.model, r.p50, r.p95]));
    await p.click("#offlineLabel");
    if (process.argv[3]) await p.screenshot({ path: process.argv[3] });
    for (const lang of ["ja", "ko", "en"]) {
      await p.selectOption("#locale", lang);
      await p.waitForTimeout(150);
      assert.equal(await p.locator("#benchOutput tr").count(), 3);
    }
    assert.deepEqual(other, []);
    assert.deepEqual(errors, []);
  } finally {
    await b.close();
  }
})();
