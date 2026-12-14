// Exercise lazy runtime loading and a recoverable outage with the offline all or study profile.
const { chromium } = require("playwright-core");
const assert = require("node:assert/strict");
const base = new URL(process.argv[2] || "http://127.0.0.1:8787/");
assert.equal(base.hostname, "127.0.0.1");
(async () => {
  const b = await chromium.launch({ channel: "chrome" });
  try {
    const ctx = await b.newContext({
      locale: "en-US",
      serviceWorkers: "block",
    });
    const p = await ctx.newPage();
    const failures = [];
    let fail = true,
      loads = 0;
    await ctx.route("**/*", (r) => {
      const req = r.request(),
        u = new URL(req.url());
      if (["data:", "blob:"].includes(u.protocol)) return r.continue();
      if (u.origin !== base.origin || !["GET", "HEAD"].includes(req.method())) {
        failures.push(u.origin);
        return r.abort();
      }
      if (u.pathname === "/runtime/ort.min.js") {
        loads++;
        if (fail)
          return r.fulfill({ status: 503, body: "Unavailable in this test" });
      }
      return r.continue();
    });
    p.on("pageerror", (e) => failures.push(e.message));
    p.setDefaultTimeout(18000);
    for (const [file, action, status, success] of [
      [
        "browser.html?model=vehicle&clip=tipper",
        "#sample",
        "#state",
        () => /\d+ ms/.test(document.querySelector("#stats").innerText),
      ],
      [
        "compare.html",
        "#run",
        "#status",
        () => /WASM/.test(document.querySelector("#status").innerText),
      ],
    ]) {
      loads = 0;
      fail = true;
      await p.goto(new URL(file, base).href);
      await p.waitForSelector(action + ":enabled");
      await p.waitForTimeout(140);
      assert.equal(loads, 0);
      await p.click(action);
      await p.waitForFunction(
        (s) =>
          /failed|Could not load/i.test(document.querySelector(s).textContent),
        status,
      );
      assert.equal(loads, 1);
      fail = false;
      await p.click(action);
      await p.waitForFunction(success, null, { timeout: 60000 });
      assert.equal(loads, 2);
      if (action === "#sample") await p.click("#stop");
      console.log(file, "no eager load, failure, retry and inference OK");
    }
    assert.deepEqual(failures, []);
  } finally {
    await b.close();
  }
})().catch((e) => {
  console.error(e);
  process.exitCode = 1;
});
