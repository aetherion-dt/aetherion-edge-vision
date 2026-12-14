// Read-only checks with JavaScript disabled. No external URLs are opened.
const { chromium } = require("playwright-core"),
  assert = require("node:assert/strict");
const base = new URL(process.argv[2] || "http://127.0.0.1:8787/");
assert.equal(base.hostname, "127.0.0.1");
(async () => {
  const browser = await chromium.launch({ channel: "chrome" });
  try {
    const p = await browser.newPage({
      javaScriptEnabled: false,
      serviceWorkers: "block",
    });
    const errors = [];
    await p.route("**/*", (r) => {
      const req = r.request(),
        u = new URL(req.url());
      if (u.protocol === "data:") return r.continue();
      if (u.origin !== base.origin || !["GET", "HEAD"].includes(req.method())) {
        errors.push([req.method(), u.origin]);
        return r.abort();
      }
      return r.continue();
    });
    p.on("response", (r) => {
      if (r.status() >= 400) errors.push(r.url());
    });
    for (const entry of ["", "evidence.html"]) {
      await p.goto(new URL(entry, base).href);
      assert.equal(await p.locator("h1").count(), 1);
      assert.equal(await p.locator("noscript a[href^='findings']").count(), 3);
      assert.match(await p.innerText("main"), /300/);
    }
    for (const [lang, suffix] of [
      ["en", ""],
      ["ko", ".ko"],
      ["ja", ".ja"],
    ]) {
      await p.goto(new URL("findings" + suffix + ".html", base).href);
      assert.equal(await p.getAttribute("html", "lang"), lang);
      const article = JSON.parse(
        await p.textContent('script[type="application/ld+json"]'),
      );
      assert.equal(article.headline, await p.innerText("h1"));
      assert.equal(
        article.url,
        await p.getAttribute('link[rel="canonical"]', "href"),
      );
      assert.equal(article.inLanguage, lang);
      assert.equal(await p.locator("link[hreflang]").count(), 4);
      assert.equal(
        await p.locator("script:not([type='application/ld+json'])").count(),
        0,
      );
      assert.equal(await p.locator("nav a[hreflang]").count(), 3);
      assert.equal(await p.locator("tbody tr").count(), 3);
      assert.equal(await p.locator(".actions a[href$='.json']").count(), 3);
      const text = await p.innerText("main");
      for (const s of ["40.7%", "58.2%", "37.2%", "7.17", "300"])
        assert(text.includes(s));
      for (const width of [320, 390, 768, 1440]) {
        await p.setViewportSize({ width, height: 880 });
        assert.equal(
          await p.evaluate(() => document.documentElement.scrollWidth),
          width,
        );
        assert((await p.locator("svg").boundingBox()).height > 80);
      }
      console.log(lang, "research brief without JavaScript, 4 widths OK");
    }
    assert.deepEqual(errors, []);
  } finally {
    await browser.close();
  }
})().catch((e) => {
  console.error(e);
  process.exitCode = 1;
});
