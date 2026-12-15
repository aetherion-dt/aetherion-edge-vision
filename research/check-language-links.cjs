// Check language hand-off without persistent storage, including dynamic links.
// No camera, model files, page uploads or live inference.
const assert = require("node:assert/strict");
const { chromium } = require("playwright-core");
const base = new URL(process.argv[2] || "http://127.0.0.1:8787/");
assert.equal(base.hostname, "127.0.0.1");
(async () => {
  const b = await chromium.launch({ channel: "chrome" });
  try {
    const p = await b.newPage({
      locale: "en-US",
      reducedMotion: "reduce",
      serviceWorkers: "block",
    });
    const errors = [];
    p.setDefaultTimeout(8000);
    p.on("pageerror", (e) => errors.push(e.message));
    await p.route("**/*", (r) => {
      const u = new URL(r.request().url());
      if (
        u.origin === base.origin &&
        ["GET", "HEAD"].includes(r.request().method())
      )
        return r.continue();
      errors.push(u.origin);
      return r.abort();
    });
    await p.addInitScript(() => {
      Object.defineProperty(window, "localStorage", {
        get() {
          throw new DOMException("Blocked", "SecurityError");
        },
      });
    });
    const lang = async (l) => {
      await p.waitForFunction(
        (expected) =>
          document.documentElement.lang === expected &&
          window.visionText &&
          document
            .querySelector("#demo-menu")
            ?.shadowRoot?.querySelector("#locale")?.value === expected,
        l,
      );
      for (const url of await p
        .locator("#demo-menu nav a:not(.git)")
        .evaluateAll((links) => links.map((a) => a.href))) {
        const u = new URL(url);
        assert.deepEqual([...u.searchParams], [["lang", l]]);
        assert.equal(u.origin, base.origin);
      }
    };
    await p.goto(new URL("catalog.html?set=distance&lang=ja", base).href);
    await lang("ja");
    await p.locator(".distanceIntro a[href*='clip=distance']").click();
    await lang("ja");
    assert.equal(new URL(p.url()).searchParams.get("clip"), "distance");
    await p.goBack();
    await lang("ja");
    await p.waitForSelector(".distanceIntro a");
    await p.selectOption("#locale", "ko");
    await lang("ko");
    assert.equal(new URL(p.url()).searchParams.get("set"), "distance");
    await p.fill("#q", "railcrew");
    assert.equal(await p.locator("#cards img").count(), 1);
    await p.locator("#cards .details a").last().click();
    await lang("ko");
    assert.equal(await p.inputValue("#example"), "railcrew");
    await p.selectOption("#locale", "en");
    await lang("en");
    const credit = p.locator("a[href*='/media/SOURCES']").first();
    assert((await credit.getAttribute("href")).endsWith("/SOURCES.md"));
    const urls = await p.evaluate(async () => {
      const slot = document.createElement("div");
      document.body.appendChild(slot);
      const raw = [
        "lab.html#search",
        "?clip=tipper&frame=36#x",
        "#chart",
        "outputs/dispatch.json",
        "https://example.org/browser.html",
        "mailto:example@example.org",
        "/other/field.html",
        "./",
        "data:text/plain,example",
        "blob:" + location.origin + "/placeholder",
        "findings.ko.html",
        "findings.html",
      ];
      const nodes = raw.map((href) => {
        const a = document.createElement("a");
        a.setAttribute("href", href);
        slot.appendChild(a);
        return a;
      });
      await new Promise(requestAnimationFrame);
      const first = nodes.map((a) => a.getAttribute("href"));
      nodes[0].setAttribute("href", "catalog.html?set=fires#peek");
      await new Promise(requestAnimationFrame);
      slot.remove();
      return { raw, first, changed: nodes[0].getAttribute("href") };
    });
    assert.deepEqual(
      urls.first,
      urls.raw.map(
        (v, i) =>
          ({
            0: "lab.html?lang=en#search",
            1: "?clip=tipper&frame=36&lang=en#x",
            7: "./?lang=en",
          })[i] || v,
      ),
    );
    assert.equal(urls.changed, "catalog.html?set=fires&lang=en#peek");
    await p.selectOption("#locale", "ja");
    await lang("ja");
    assert((await credit.getAttribute("href")).endsWith("/SOURCES.ja.md"));
    await p.locator("#demo-menu .returnHome").click();
    await lang("ja");
    assert.equal(new URL(p.url()).pathname, base.pathname);
    await p.goto(new URL("catalog.html", base).href);
    await lang("en");
    await p.selectOption("#locale", "ko");
    await lang("ko");
    assert.equal(new URL(p.url()).searchParams.get("lang"), "ko");
    assert.deepEqual(errors, []);
    console.log(
      "Menu, dynamic links, language switching, home, history, media credits and storage denial passed",
    );
  } finally {
    await b.close();
  }
})().catch((e) => {
  console.error(e);
  process.exitCode = 1;
});
