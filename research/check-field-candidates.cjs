// Local UI regression. Do not contact data publishers or request their footage.
const assert = require("node:assert/strict");
const { chromium } = require("playwright-core");
const input = new URL(process.argv[2] || "http://127.0.0.1:8787/");
assert.equal(input.hostname, "127.0.0.1");
const counts = ["544", "123", "658"];
const listings = ["566", "125", "691"];
const ok = { en: "0 accepted", ko: "신규 등록 0편", ja: "新規登録 0本" };
(async () => {
  const b = await chromium.launch({ channel: "chrome" });
  try {
    const p = await b.newPage({ locale: "en-US", reducedMotion: "reduce" });
    p.setDefaultTimeout(9500);
    const errors = [];
    let integrity = "pass",
      reads = 0;
    p.on("pageerror", (e) => errors.push(e.message));
    await p.route("**/*", async (r) => {
      const u = new URL(r.request().url());
      if (u.origin !== input.origin || r.request().method() !== "GET") {
        errors.push(u.origin);
        return r.abort();
      }
      if (!u.pathname.endsWith("/outputs/field-candidates.json"))
        return r.continue();
      reads++;
      if (integrity === "fail")
        return r.fulfill({ status: 503, body: "Test outage" });
      if (integrity === "tampered") {
        const response = await r.fetch();
        const text = await response.text();
        return r.fulfill({
          response,
          body: text.replace(
            '"newFieldRecordings": 0',
            '"newFieldRecordings": 99',
          ),
        });
      }
      return r.continue();
    });
    const panel = p.locator("#field-check");
    const stat = panel.locator(".fi-stats strong");
    const toggle = (by) => panel.locator('[data-by="' + by + '"]');
    const open = (lang, hash = "#field-check") =>
      p.goto(new URL("catalog.html?lang=" + lang + hash, input).href);
    const display = async (lang, by) => {
      await p.waitForFunction(
        (label) =>
          document.querySelector("#field-check summary b")?.textContent ===
          label,
        ok[lang],
      );
      assert.equal(await toggle(by).getAttribute("aria-pressed"), "true");
      assert.deepEqual(
        await stat.allTextContents(),
        by === "unique" ? counts : listings,
      );
      assert.equal(
        (await panel.locator(".fi-eq").innerText()).split("\n")[0].trim(),
        by === "unique" ? "544 + 123 − 9 = 658" : "566 + 125 = 691",
      );
      const end = "field-intake" + (lang === "en" ? "" : "." + lang) + ".md";
      assert.ok(
        (
          await panel.locator(".fi-links a").first().getAttribute("href")
        ).endsWith(end),
      );
      assert.equal(
        await panel.locator(".fi-links a").last().getAttribute("href"),
        "outputs/field-candidates.json",
      );
      assert.equal(
        await panel
          .locator(".fi-number")
          .evaluate((e) => parseInt(e.textContent)),
        21,
      );
      assert.equal(
        await panel.evaluate((e) => e.scrollWidth <= e.clientWidth + 1),
        true,
      );
      assert.equal(
        await p.evaluate(
          () => document.documentElement.scrollWidth <= innerWidth + 1,
        ),
        true,
      );
    };
    await open("ko", "");
    await p.locator("#ledgerSummary b").first().waitFor();
    assert.equal(reads, 0);
    const summary = panel.locator("summary");
    await summary.focus();
    await p.keyboard.press("Enter");
    await display("ko", "unique");
    await toggle("listing").click();
    await display("ko", "listing");
    await p.selectOption("#locale", "ja");
    await display("ja", "listing");
    await summary.click();
    assert.equal(await panel.evaluate((e) => e.open), false);
    await p.evaluate(() => (location.hash = "#field-check"));
    await panel.locator(".fi-bar").waitFor();
    assert.equal(reads, 1);
    await display("ja", "listing");
    for (const lang of ["ja", "en", "ko"]) {
      for (const width of [320, 380, 880, 1440]) {
        await p.setViewportSize({ width, height: 840 });
        await p.goto("about:blank");
        await open(lang);
        await display(lang, "unique");
        await toggle("listing").click();
        await display(lang, "listing");
        await p.locator("#theme").click();
        await toggle("unique").click();
        await display(lang, "unique");
        assert.equal(await p.locator(".sourceButton").count(), 40);
      }
    }
    integrity = "tampered";
    await open("en");
    const retry = panel.locator("[data-retry]");
    for (const next of ["fail", "pass"]) {
      await retry.waitFor();
      assert.equal(await stat.count(), 0);
      assert.equal(
        await panel.locator("summary b").textContent(),
        "2 candidate datasets",
      );
      integrity = next;
      await retry.click();
    }
    await display("en", "unique");
    assert.equal(reads, 16);
    assert.deepEqual(errors, []);
    console.log(
      "12 layouts, 2 themes, both counts, keyboard, locale switch, hash links, stale data and retry passed",
    );
  } finally {
    await b.close();
  }
})().catch((e) => {
  console.error(e);
  process.exitCode = 1;
});
