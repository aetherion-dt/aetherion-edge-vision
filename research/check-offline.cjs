// Start offline.py serve before running. Only loopback traffic is allowed in this test.
const { chromium } = require("playwright-core"),
  assert = require("node:assert/strict");
(async () => {
  const base = new URL(process.argv[2] || "http://127.0.0.1:8787/");
  assert.equal(base.hostname, "127.0.0.1");
  const b = await chromium.launch({ channel: "chrome" });
  try {
    const context = await b.newContext({
      locale: "en-US",
      serviceWorkers: "block",
    });
    const other = [],
      errors = [],
      seen = new Set();
    await context.route("**/*", (r) => {
      const u = new URL(r.request().url());
      if (
        u.origin !== base.origin &&
        !["blob:", "data:"].includes(u.protocol)
      ) {
        other.push(u.hostname);
        return r.abort();
      }
      seen.add(u.pathname);
      return r.continue();
    });
    const p = await context.newPage();
    p.on("pageerror", (e) => errors.push(e.message));
    p.on("console", (e) => {
      if (["warning", "error"].includes(e.type()))
        console.log(e.text().slice(0, 145));
    });
    await p.goto(base.href);
    for (const path of ["", "evidence.html", ""]) {
      if (path || new URL(p.url()).pathname !== "/")
        await p.goto(new URL(path, base).href);
      await p.waitForSelector("#locale", { state: "attached" });
      for (const locale of ["ko", "ja", "en"]) {
        await p.selectOption("#locale", locale);
        await p.waitForFunction(
          (l) => document.documentElement.lang === l,
          locale,
        );
        assert.ok((await p.title()).startsWith("[Offline] "));
        assert.equal((await p.title()).split("[Offline]").length, 2);
      }
    }
    await p.selectOption("#plan", "focus");
    await p.click("#dual");
    await p.waitForFunction(
      () =>
        parseInt(document.querySelector("#progressPair").innerText) >= 3 ||
        document.querySelector("#dual").ariaPressed === "false",
    );
    assert.match(await p.innerText("#metrics"), /YOLO26s/);
    assert([...seen].some((s) => s.endsWith(".wasm")));
    assert([...seen].filter((s) => s.startsWith("/weights/")).length === 2);
    await p.click("#dual");
    await p.goto(base.href + "dispatch.html?clip=tipper");
    await p.check("#metadata");
    await p.click("#start");
    await p.waitForFunction(
      () => document.querySelectorAll("[data-health=fresh]").length === 4,
    );
    await p.click("#stop");
    assert.deepEqual(other, []);
    assert.deepEqual(errors, []);
    console.log(
      "Offline: paired inference, four channels and no external requests OK",
    );
  } finally {
    await b.close();
  }
})();
