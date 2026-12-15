// Validate the public source ledger, filters and dialog navigation. No live models.
const { chromium } = require("playwright-core");
const assert = require("node:assert/strict");
const input = new URL(process.argv[2] || "http://127.0.0.1:8787/");
assert.equal(input.hostname, "127.0.0.1");
(async () => {
  const b = await chromium.launch({ channel: "chrome" });
  try {
    const p = await b.newPage({
      locale: "ko-KR",
      viewport: { width: 1440, height: 1050 },
      reducedMotion: "reduce",
    });
    const errors = [];
    p.setDefaultTimeout(9000);
    p.on("pageerror", (e) => errors.push(e.message));
    let unavailable = false;
    await p.route("**/*", (r) => {
      const u = new URL(r.request().url());
      if (u.origin !== input.origin || r.request().method() !== "GET") {
        errors.push(u.origin);
        return r.abort();
      }
      if (unavailable && u.pathname.endsWith("/provenance.json"))
        return r.fulfill({ status: 503, body: "Test outage" });
      return r.continue();
    });
    await p.addInitScript(() =>
      Object.defineProperty(navigator, "clipboard", {
        value: {
          writeText: async (s) => {
            window.savedLink = s;
          },
        },
      }),
    );
    const open = (qs) => p.goto(new URL("catalog.html?" + qs, input).href);
    const trigger = (id) => p.locator('.sourceButton[data-clip="' + id + '"]');
    const modal = p.locator("#originPanel");
    await open("lang=ko");
    await trigger("deck").waitFor();
    assert.equal(await p.locator(".sourceButton").count(), 36);
    assert.deepEqual(await p.locator(".ledgerStats b").allTextContents(), [
      "36",
      "32",
      "26",
    ]);
    await trigger("deck").press("Enter");
    await modal.waitFor();
    assert.equal(await p.locator(".peerList button").count(), 4);
    assert.equal(await p.locator(".sourceRow").count(), 1);
    await p.locator(".peerList button").first().click();
    assert.notEqual(new URL(p.url()).searchParams.get("origin"), "deck");
    await p.keyboard.press("Escape");
    await modal.waitFor({ state: "hidden" });
    assert(await trigger("deck").evaluate((n) => document.activeElement === n));
    assert(!new URL(p.url()).searchParams.has("origin"));
    await p.goForward();
    await modal.waitFor();
    await p.goBack();
    await modal.waitFor({ state: "hidden" });
    await p.fill("#q", "paired");
    assert.equal(await p.locator(".sourceButton").count(), 1);
    await trigger("paired").click();
    assert.equal(await p.locator(".sourceRow").count(), 2);
    assert((await modal.innerText()).includes("TCN 48"));
    await p.locator(".sourceActions button").click();
    assert.equal(
      new URL(await p.evaluate(() => window.savedLink)).searchParams.get(
        "origin",
      ),
      "paired",
    );
    await p.click(".closeSource");
    await modal.waitFor({ state: "hidden" });
    assert.equal(await p.inputValue("#q"), "paired");
    for (const lang of ["ko", "en", "ja"]) {
      await open("set=industrial&origin=works&lang=" + lang);
      await p.waitForSelector("#originPanel[open]");
      await p.waitForFunction(
        (l) => document.documentElement.lang === l && !!window.visionText,
        lang,
      );
      await p.locator(".ledgerCheck summary").click();
      assert.equal(await p.locator(".ledgerCheck code").count(), 2);
      assert((await modal.innerText()).includes("55276840"));
      if (lang !== "ko") assert(!/[가-힣]/.test(await modal.innerText()));
      for (const width of [1440, 768, 390, 320]) {
        await p.setViewportSize({ width, height: 870 });
        const over = await p.evaluate(() => [
          document.documentElement.scrollWidth - innerWidth,
          document.querySelector("#originPanel").scrollWidth -
            document.querySelector("#originPanel").clientWidth,
        ]);
        assert(Math.max(...over) <= 1, [lang, width, ...over].join(","));
      }
      await p.keyboard.press("Escape");
      await modal.waitFor({ state: "hidden" });
      assert.equal(await p.locator("#cards .sourceButton").count(), 3);
      assert.equal(new URL(p.url()).searchParams.get("set"), "industrial");
    }
    await open("lang=ko&origin=deck&set=industrial");
    await p.locator(".peerList button").first().click();
    await p.keyboard.press("Escape");
    await modal.waitFor({ state: "hidden" });
    const afterDirect = new URL(p.url());
    assert.equal(afterDirect.searchParams.get("lang"), "ko");
    assert.equal(afterDirect.searchParams.get("set"), "industrial");
    assert.equal(afterDirect.searchParams.get("origin"), null);
    unavailable = true;
    await open("origin=__proto__&lang=en");
    await p.waitForSelector("#ledgerSummary button");
    assert.equal(await p.locator("#cards img").count(), 36);
    unavailable = false;
    await p.click("#ledgerSummary button");
    await trigger("crane").waitFor();
    assert(!(await modal.isVisible()));
    assert.deepEqual(errors, []);
    console.log(
      "All sources, shared origins, composition, focus, history, languages, widths and retry passed",
    );
  } finally {
    await b.close();
  }
})().catch((e) => {
  console.error(e);
  process.exitCode = 1;
});
