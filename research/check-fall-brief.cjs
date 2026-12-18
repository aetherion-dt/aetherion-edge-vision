// Verify local copies and their language/metadata links without a model or JavaScript.
const assert = require("node:assert/strict"),
  fs = require("node:fs"),
  path = require("node:path");
const { chromium } = require("playwright-core");
const base = new URL(process.argv[2] || "http://127.0.0.1:8787/");
assert.equal(base.hostname, "127.0.0.1");
const published = new URL(
  "https://vision.atrn.ai/",
);
const actions = require("../outputs/action-study.json").results.cauca.conditions
  .full.methods;
const scores = require("../outputs/alert-study.json").results.full["0.3"];
(async () => {
  const browser = await chromium.launch({
    channel: "chrome",
    args: ["--disable-gpu"],
  });
  try {
    const p = await browser.newPage({
      javaScriptEnabled: false,
      serviceWorkers: "block",
      reducedMotion: "reduce",
    });
    const errors = [];
    await p.route("**/*", (r) => {
      if (
        new URL(r.request().url()).origin !== base.origin ||
        !["GET", "HEAD"].includes(r.request().method())
      ) {
        errors.push(r.request().url());
        return r.abort();
      }
      return r.continue();
    });
    p.on("response", (r) => {
      if (r.status() >= 400) errors.push(r.url());
    });
    const local = async (name, mime) => {
      const res = await p.request.get(new URL(name, base).href, {
        maxRedirects: 0,
      });
      assert.equal(res.status(), 200, name);
      assert.equal(res.headers()["content-type"].split(";")[0], mime);
      const actual = await res.body();
      assert(
        actual.equals(fs.readFileSync(path.join(__dirname, "..", name))),
        name,
      );
      return actual;
    };
    const sitemap = (await local("sitemap.xml", "application/xml")).toString();
    await local("fall-study.css", "text/css");
    for (const [lang, suffix] of [
      ["en", ""],
      ["ja", ".ja"],
      ["ko", ".ko"],
    ]) {
      const entry = "fall-study" + suffix + ".html",
        path = "docs/research/Fall-Study-" + lang.toUpperCase();
      await local(entry, "text/html");
      await p.goto(new URL(entry, base).href);
      const item = JSON.parse(
        await p.textContent("script[type='application/ld+json']"),
      );
      assert.equal(item.inLanguage, lang);
      assert.equal(item.headline, await p.innerText("h1"));
      assert.equal(item.url, new URL(entry, published).href);
      assert.equal(
        item.url,
        await p.getAttribute("link[rel=canonical]", "href"),
      );
      assert.equal(await p.getAttribute("html", "lang"), lang);
      assert.equal(await p.locator("header").count(), 2);
      assert.equal(await p.locator("nav a[hreflang]").count(), 3);
      assert.equal(
        await p.locator("script:not([type='application/ld+json'])").count(),
        0,
      );
      assert(sitemap.includes(item.url));
      assert.equal(
        item.encoding.contentUrl,
        new URL(path + ".pdf", published).href,
      );
      assert.equal(item.image, new URL(path + ".png", published).href);
      assert.equal(
        await p.getAttribute("meta[property='og:image']", "content"),
        item.image,
      );
      const pdf = await local(path + ".pdf", "application/pdf"),
        img = await local(path + ".png", "image/png");
      assert.equal(
        pdf.toString("latin1").match(/\/Type\s*\/Page\b/g).length,
        2,
      );
      assert.deepEqual(
        [img.readUInt32BE(16), img.readUInt32BE(20)],
        [1200, 630],
      );
      assert.deepEqual(
        await p.locator(".score b").allTextContents(),
        ["instant", "trend"].map(
          (k) => Math.round(actions[k].focusRecall * 100) + "%",
        ),
      );
      assert.deepEqual(
        await p.locator(".stack b").allTextContents(),
        ["tp", "lowOverlap", "noAlarm"].map((k) => String(scores.trend[k])),
      );
      const rows = await p
        .locator("tbody tr")
        .evaluateAll((nodes) =>
          nodes.map((n) =>
            [...n.querySelectorAll("td")].map((v) => v.textContent),
          ),
        );
      const percent = (v) => (v * 100).toFixed(1) + "%";
      assert.deepEqual(
        rows,
        Object.values(scores).map((v) => [
          String(v.tp),
          String(v.fp),
          percent(v.precision),
          percent(v.recall),
          percent(v.holdRate),
        ]),
      );
      assert.equal(await p.locator(`main a[href="${entry}"]`).count(), 1);
      for (const href of await p
        .locator("main a")
        .evaluateAll((nodes) => nodes.map((a) => a.href))) {
        const u = new URL(href);
        if (u.origin !== base.origin) {
          assert.equal(u.protocol, "https:");
          continue;
        }
        if (u.href === new URL(entry, base).href) continue;
        if (u.pathname.endsWith(".html") || u.pathname === base.pathname)
          assert.equal(u.searchParams.get("lang"), lang);
      }
      for (const scheme of ["light", "dark"]) {
        await p.emulateMedia({ colorScheme: scheme });
        for (const width of [320, 390, 600, 621, 768, 852, 1024, 1490]) {
          await p.setViewportSize({ width, height: 880 });
          const problems = await p.evaluate(() => {
            const all = [
              ...document.querySelectorAll(
                "h1, h2, b, .name, td, header, .score, .stack, .hero",
              ),
            ];
            return [
              document.documentElement.scrollWidth - innerWidth,
              ...all
                .filter((el) => {
                  const r = el.getBoundingClientRect();
                  return (
                    r.width > 0 &&
                    (r.left < -1 ||
                      r.right > innerWidth + 1 ||
                      el.scrollWidth > el.clientWidth + 2)
                  );
                })
                .map((n) => n.tagName + " " + n.textContent.slice(0, 45)),
            ];
          });
          assert.deepEqual(
            problems,
            [0],
            JSON.stringify([lang, width, scheme, problems]),
          );
        }
      }
    }
    assert.deepEqual(errors, []);
    console.log(
      "3 multilingual fall study pages, PDFs, preview cards and 48 no-script layouts passed",
    );
  } finally {
    await browser.close();
  }
})().catch((e) => {
  console.error(e);
  process.exitCode = 1;
});
