// Read-only checks with JavaScript disabled. No external URLs are opened.
const { chromium } = require("playwright-core"),
  assert = require("node:assert/strict");
const fs = require("node:fs");
const path = require("node:path");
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
    const verifyAsset = async (name, mediaType) => {
      const response = await p.request.get(new URL(name, base).href, {
        maxRedirects: 0,
      });
      assert.equal(response.status(), 200, name);
      assert.equal(response.headers()["content-type"].split(";")[0], mediaType);
      const bytes = fs.readFileSync(path.join(__dirname, "..", name));
      assert(
        bytes.equals(await response.body()),
        "Unexpected content in " + name,
      );
      return bytes;
    };
    const sitemap = (
      await verifyAsset("sitemap.xml", "application/xml")
    ).toString();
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
      assert(sitemap.includes("<loc>" + article.url + "</loc>"));
      const prefix = "docs/research/Edge-Vision-Study-" + lang.toUpperCase();
      const pdf = prefix + ".pdf";
      assert.equal(await p.getAttribute("a.pdf[download]", "href"), pdf);
      assert.equal(article.encoding.contentUrl, new URL(pdf, article.url).href);
      assert.equal(article.encoding.encodingFormat, "application/pdf");
      assert.equal(
        article.encoding.contentUrl,
        await p.getAttribute('meta[name="citation_pdf_url"]', "content"),
      );
      assert.equal(article.image, new URL(prefix + ".png", article.url).href);
      assert.equal(
        article.image,
        await p.getAttribute('meta[property="og:image"]', "content"),
      );
      await verifyAsset(pdf, "application/pdf");
      await verifyAsset(prefix + ".png", "image/png");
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
      for (const width of [320, 390, 601, 767, 768, 841, 1440]) {
        await p.setViewportSize({ width, height: 880 });
        assert.equal(
          await p.evaluate(() => document.documentElement.scrollWidth),
          width,
        );
        const pageWidth = await p.evaluate(() => window.innerWidth);
        const visible = p.locator("main svg:visible");
        assert.equal(await visible.count(), width < 768 ? 2 : 1);
        for (const chart of await visible.all())
          assert((await chart.boundingBox()).height > 80);
        for (const el of await p.locator("tbody td").all()) {
          const rect = await el.boundingBox();
          assert(rect.x >= 0 && rect.x + rect.width <= pageWidth + 1);
        }
        const totals = await visible.locator("text").allTextContents();
        for (const n of [284, 259, 145, 170, 101, 112, 68, 80])
          assert(totals.includes(String(n)), "Missing number " + n);
      }
      console.log(
        lang,
        "research brief without JavaScript, 7 widths, PDF and preview OK",
      );
    }
    assert.deepEqual(errors, []);
  } finally {
    await browser.close();
  }
})().catch((e) => {
  console.error(e);
  process.exitCode = 1;
});
