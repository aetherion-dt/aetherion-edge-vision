// Verify the interactive calculator against saved numerators and denominators.
const { chromium } = require("playwright-core");
const assert = require("node:assert/strict");
const fs = require("node:fs");
const expected = require("../outputs/site-scale.json");
const base = new URL(process.argv[2] || "http://127.0.0.1:8787/");
assert.equal(base.hostname, "127.0.0.1");
(async () => {
  const b = await chromium.launch({ channel: "chrome" });
  try {
    const p = await b.newPage({
      locale: "ko-KR",
      viewport: { width: 1460, height: 1080 },
      reducedMotion: "reduce",
    });
    const errors = [];
    p.setDefaultTimeout(8000);
    let tamper = false;
    p.on("pageerror", (e) => errors.push(e.message));
    await p.route("**/*", (r) => {
      const u = new URL(r.request().url());
      if (
        u.origin !== base.origin ||
        !["GET", "HEAD"].includes(r.request().method())
      ) {
        errors.push(u.origin);
        return r.abort();
      }
      if (tamper && u.pathname.endsWith("/site-scale.json")) {
        const data = structuredClone(expected);
        data.scales.helmet.below[3][1]--;
        return r.fulfill({ json: data });
      }
      return r.continue();
    });
    await p.addInitScript(() =>
      Object.defineProperty(navigator, "clipboard", {
        value: {
          writeText: async (s) => {
            window.shared = s;
          },
        },
      }),
    );
    const open = (qs) =>
      p.goto(new URL("inputs.html?view=scale&" + qs, base).href);
    await open(
      "lang=ko&width=1&limit=invalid&member=12&object=__proto__&private=discard",
    );
    await p.waitForSelector("#projection");
    assert.equal(await p.innerText("#belowCount strong"), "50.9%");
    assert((await p.innerText(".scaleSummary")).includes("7.67"));
    assert.equal(await p.locator(".fileCounts button").count(), 10);
    assert.deepEqual(await p.locator("#fileWeighting dd").allTextContents(), [
      "50.9%",
      "52.6%",
      "37.7% – 71.0%",
    ]);
    await p.check("#endpoint");
    assert.equal(await p.innerText("#belowCount strong"), "46.2%");
    await p.uncheck("#endpoint");
    for (const [idx, w] of expected.widths.entries()) {
      const el = p.locator('[data-width="' + w + '"]');
      await el.press("Enter");
      assert.equal(await el.getAttribute("aria-pressed"), "true");
      assert.equal(
        await p.innerText("#pixelDims"),
        w + " × " + (w * 9) / 16 + " px",
      );
      const d = expected.scales.helmet;
      assert(
        (await p.innerText("#belowBase")).includes(
          d.below[idx][1].toLocaleString("ko"),
        ),
      );
    }
    await p.click('[data-switch="object"][data-value="person"]');
    await p.selectOption("#limit", "32");
    await p.click('[data-width="640"]');
    assert((await p.innerText("#belowBase")).includes("560,158"));
    await p.locator('[data-member="7"]').click();
    assert.equal(await p.inputValue("#member"), "7");
    await p.click("#copySelection");
    const u = new URL(await p.evaluate(() => window.shared));
    assert.deepEqual(Object.fromEntries(u.searchParams), {
      view: "scale",
      lang: "ko",
      width: "640",
      limit: "32",
      member: "7",
      object: "person",
      endpoint: "0",
    });
    await p.goto(u.href);
    await p.waitForSelector('[data-member="7"][aria-pressed="true"]');
    assert(
      (await p.innerText("#belowBase")).includes(
        expected.members[6].scales.person.below[3][5].toLocaleString("ko"),
      ),
    );
    const event = p.waitForEvent("download");
    await p.click("#saveCounts");
    const download = await event;
    const data = fs
      .readFileSync(await download.path(), "utf8")
      .trim()
      .split(/\r?\n/);
    assert.equal(data.length, 81);
    assert(data[4].includes('"560158"'));
    for (const lang of ["ja", "en", "ko"]) {
      await p.selectOption("#locale", lang);
      assert.equal(await p.inputValue("#member"), "7");
      assert.equal(await p.inputValue("#limit"), "32");
      if (lang !== "ko")
        assert(!/[가-힣]/.test(await p.innerText("#inputsLab")));
      const menu = await p.locator("#demo-menu nav [aria-current]").innerText();
      assert(menu.trim() && !menu.includes("undefined"));
      for (const width of [1440, 1024, 820, 768, 420, 390, 320]) {
        await p.setViewportSize({ width, height: 870 });
        const over = await p.evaluate(
          () => document.documentElement.scrollWidth - innerWidth,
        );
        assert(over <= 1, lang + " at " + width + "px");
      }
    }
    await p.click("#resetLab");
    assert.equal(await p.innerText("#belowCount strong"), "50.9%");
    tamper = true;
    await open("lang=en");
    await p.waitForSelector("#retryLab");
    assert.equal(await p.locator("#projection").count(), 0);
    tamper = false;
    await p.click("#retryLab");
    await p.waitForSelector("#projection");
    assert.deepEqual(errors, []);
    console.log(
      "8 widths, 9 files, strict boundaries, both endpoint conventions, CSV, clean links, 3 locales, retry on corrupt count passed",
    );
  } finally {
    await b.close();
  }
})().catch((e) => {
  console.error(e);
  process.exitCode = 1;
});
