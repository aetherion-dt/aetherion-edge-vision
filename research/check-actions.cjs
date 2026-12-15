// Verify the read-only clip study, switching conditions and reference classes
// against every cell of the published aggregate report.
const { chromium } = require("playwright-core");
const assert = require("node:assert/strict");
const fs = require("node:fs");
const study = require("../outputs/action-study.json");
const base = new URL(process.argv[2] || "http://127.0.0.1:8787/");
assert.equal(base.hostname, "127.0.0.1");
const pct = (n) => (n === null ? "—" : (100 * n).toFixed(1) + "%");
(async () => {
  const b = await chromium.launch({ channel: "chrome" });
  try {
    const p = await b.newPage({
      viewport: { width: 1450, height: 1020 },
      reducedMotion: "reduce",
      locale: "en-US",
      serviceWorkers: "block",
    });
    let tamper = false,
      delayed = true;
    const errors = [];
    p.setDefaultTimeout(7500);
    p.on("pageerror", (e) => errors.push(e.message));
    await p.context().route("**/*", (r) => {
      const u = new URL(r.request().url());
      if (
        u.origin !== base.origin ||
        r.request().method() !== "GET" ||
        /\.(onnx|mp4|wasm)$/.test(u.pathname)
      ) {
        errors.push(u.pathname);
        return r.abort();
      }
      if (delayed && u.pathname.endsWith("/i18n.js")) {
        return new Promise((resolve) => setTimeout(resolve, 350)).then(() =>
          r.continue(),
        );
      }
      if (tamper && u.pathname.endsWith("/outputs/action-study.json")) {
        const d = structuredClone(study);
        d.results.cauca.conditions.odd.methods.trend.matrix[0][0]--;
        return r.fulfill({ json: d });
      }
      return r.continue();
    });
    await p.addInitScript(() => {
      Object.defineProperty(navigator, "clipboard", {
        value: { writeText: async (url) => (window.copied = url) },
      });
      if (navigator.mediaDevices)
        navigator.mediaDevices.getUserMedia = () => {
          throw Error("camera");
        };
    });
    await p.goto(
      new URL(
        "inputs.html?view=actions&dataset=constructor&mask=10&action=__proto__&private=X&lang=en",
        base,
      ).href,
    );
    await p.waitForSelector("#actionDetail");
    await p.waitForFunction(() => !!window.visionText);
    const qs = new URL(p.url()).searchParams;
    assert.equal(qs.get("mask"), "0");
    assert.equal(qs.get("dataset"), "cauca");
    assert.equal(qs.get("action"), "fall");
    assert(!qs.has("private"));
    await p.goto(new URL("inputs.html?view=actions&lang=ja", base).href);
    await p.waitForFunction(() => !!window.visionText);
    assert.equal(await p.getAttribute("html", "lang"), "ja");
    await p.goto(new URL("inputs.html?view=actions", base).href);
    await p.waitForFunction(() => !!window.visionText);
    assert.equal(await p.getAttribute("html", "lang"), "ja");
    delayed = false;
    await p.selectOption("#locale", "en");
    let n = 0,
      entries = 0;
    for (const [dataset, group] of Object.entries(study.results)) {
      await p.click(`[data-switch=dataset][data-value=${dataset}]`);
      for (const [key, rec] of Object.entries(group.conditions)) {
        await p.click(`[data-condition=${key}]`);
        assert.equal(
          await p.locator(".interval").count(),
          dataset === "cauca" && key === "full" ? 1 : 0,
        );
        for (const [method, result] of Object.entries(rec.methods)) {
          await p.locator(`[data-method=${method}]`).press("Enter");
          const out = await p.evaluate(() => {
            const $ = (s) => document.querySelector(s);
            const list = (s) => Array.from(document.querySelectorAll(s));
            const card = $("[data-method][aria-pressed=true]");
            const m = list(".confusion tbody tr").map((tr) =>
              Array.from(tr.querySelectorAll("td"), (x) =>
                Number(x.textContent),
              ),
            );
            const values = list(".confusion button").map((btn) => {
              btn.click();
              return list(".actionMeasure dd").map((dd) =>
                dd.firstChild.textContent.trim(),
              );
            });
            return {
              m,
              values,
              mean: card.querySelector(".methodValue b").textContent,
              counts: Array.from(
                card.querySelectorAll(".methodCounts b"),
                (x) => Number(x.textContent),
              ),
              pairs: list(".pairedCounts dd").map((el) =>
                Number(el.textContent),
              ),
            };
          });
          assert.deepEqual(out.m, result.matrix);
          assert.deepEqual(
            out.values,
            result.metrics.map((x) => [
              pct(x.correct / x.support),
              pct(x.called ? x.correct / x.called : null),
            ]),
          );
          assert.deepEqual(out.counts, [
            result.correct,
            result.wrong,
            result.held,
          ]);
          const pairs = rec.vsInstant.trend;
          assert.deepEqual(out.pairs, [
            pairs.both,
            pairs.gained,
            pairs.lost,
            pairs.neither,
          ]);
          assert.equal(out.mean, pct(result.focusRecall));
          assert.equal(new URL(p.url()).searchParams.get("method"), method);
          n++;
          entries += out.m.flat().length;
        }
      }
    }
    assert.equal(n, 36);
    assert.equal(entries, 648);
    await p.click("[data-switch=dataset][data-value=cauca]");
    assert.equal(new URL(p.url()).searchParams.get("action"), "fall");
    await p.click("[data-switch=mask][data-value='0']");
    await p.click("[data-switch=rate][data-value=full]");
    await p.click("[data-action=kneel]");
    for (const lang of ["ja", "ko", "en"]) {
      await p.selectOption("#locale", lang);
      const url = new URL(p.url());
      assert.equal(url.searchParams.get("lang"), lang);
      assert.equal(url.searchParams.get("action"), "kneel");
      const text = await p.innerText("#inputsLab");
      assert.equal(/[가-힣]/.test(text), lang === "ko");
      assert(!/undefined|NaN|Infinity/.test(text));
      for (const width of [320, 360, 390, 585, 730, 960, 1270, 1490]) {
        await p.setViewportSize({ width, height: 960 });
        const ok = await p.evaluate(
          () =>
            document.body.scrollWidth <= innerWidth + 1 &&
            Array.from(
              document.querySelectorAll(
                ".confusion td,.methodCard,.actionRows button",
              ),
            ).every((e) => e.scrollWidth - e.clientWidth < 2),
        );
        assert(ok, lang + ":" + width);
      }
    }
    await p.click("#copySelection");
    assert.equal(await p.evaluate(() => window.copied), p.url());
    const dl = p.waitForEvent("download");
    await p.click("#exportAction");
    const csv = fs
      .readFileSync(await (await dl).path(), "utf8")
      .trim()
      .split(/\r?\n/);
    assert.equal(csv.length, 649);
    assert(
      !csv.some((line) =>
        /subject|participant|sha256|filename|recording/i.test(line),
      ),
    );
    tamper = true;
    await p.reload();
    await p.waitForSelector("#retryLab");
    assert.equal(await p.locator(".methodCard").count(), 0);
    tamper = false;
    await p.click("#retryLab");
    await p.waitForSelector("#classDetail");
    assert.deepEqual(errors, []);
    console.log(
      "36 tables · 648 cells · both datasets · controls · CSV · 8 widths · 3 locales · failure recovery passed",
    );
  } finally {
    await b.close();
  }
})().catch((e) => {
  console.error(e);
  process.exitCode = 1;
});
