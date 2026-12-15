// Public replay only. Exercise every method, threshold and sampling condition.
const assert = require("node:assert/strict"),
  fs = require("node:fs");
const { chromium } = require("playwright-core");
const report = require("../outputs/alert-study.json");
const base = new URL(process.argv[2] || "http://127.0.0.1:8787/");
assert.equal(base.hostname, "127.0.0.1");
const pct = (n, d) => ((100 * n) / d).toFixed(1) + "%";
const sec = (v) =>
  v === null ? "—" : (v / 1000).toFixed(3).replace(/0$/, "") + " s";
(async () => {
  const b = await chromium.launch({ channel: "chrome" });
  try {
    const p = await b.newPage({
      locale: "en-US",
      serviceWorkers: "block",
      reducedMotion: "reduce",
    });
    const errors = [];
    let bad = false;
    p.setDefaultTimeout(7000);
    p.on("pageerror", (e) => errors.push(e.message));
    await p.route("**/*", (r) => {
      const url = new URL(r.request().url());
      if (
        url.origin !== base.origin ||
        r.request().method() !== "GET" ||
        /\.(onnx|mp4|wasm)$/.test(url.pathname)
      ) {
        errors.push(url.pathname);
        return r.abort();
      }
      if (bad && url.pathname.endsWith("/outputs/alert-study.json")) {
        const v = structuredClone(report);
        v.results.lowerOdd["0.5"].geometry.tp += 1;
        return r.fulfill({ json: v });
      }
      return r.continue();
    });
    await p.addInitScript(() =>
      Object.defineProperty(navigator, "clipboard", {
        value: { writeText: async (url) => (window.shared = url) },
      }),
    );
    await p.goto(
      new URL(
        "inputs.html?view=alerts&method=__proto__&lang=ko&mask=-5&rate=bad&iou=3&private=secret",
        base,
      ).href,
    );
    await p.waitForFunction(
      () => window.visionText && document.querySelector("#alertDetail"),
    );
    const options = () => Object.fromEntries(new URL(p.url()).searchParams);
    assert.deepEqual(options(), {
      view: "alerts",
      lang: "ko",
      method: "trend",
      mask: "0",
      rate: "full",
      iou: "0.3",
    });
    let tested = 0;
    for (const lang of ["ko", "en", "ja"]) {
      await p.selectOption("#locale", lang);
      const combinations = await p.evaluate(() => {
        const all = [];
        const click = (key, v) =>
          document
            .querySelector(`[data-switch="${key}"][data-value="${v}"]`)
            .click();
        for (const mask of [0, 35])
          for (const rate of ["full", "even", "odd"])
            for (const t of [0.1, 0.3, 0.5]) {
              click("mask", mask);
              click("rate", rate);
              click("iou", t);
              for (const m of ["instant", "trend", "geometry", "tcn16"]) {
                click("method", m);
                const el = document.querySelector(
                  '.alCards [aria-pressed="true"]',
                );
                const count = (sel) => document.querySelectorAll(sel).length;
                all.push({
                  m,
                  mask,
                  rate,
                  t,
                  url: location.search,
                  tiles: [0, 1, 2].map((i) => count(".alTiles .kind" + i)),
                  tilesTotal: count(".alTiles span"),
                  cards: Array.from(
                    el.querySelectorAll("b"),
                    (b) => b.textContent,
                  ),
                  bar: document.querySelector(".alBound b").textContent,
                  delay: count(
                    "#alertDetail .alGrid:nth-of-type(2) section:first-child dd",
                  ),
                  bad: /NaN|undefined|Infinity/.test(
                    document.querySelector("#inputsLab").textContent,
                  ),
                });
              }
            }
        return all;
      });
      for (const {
        m,
        mask,
        rate,
        t,
        url,
        tiles,
        tilesTotal,
        cards,
        bar,
        delay,
        bad,
      } of combinations) {
        const c = (
          mask ? ["lower", "lowerEven", "lowerOdd"] : ["full", "even", "odd"]
        )[["full", "even", "odd"].indexOf(rate)];
        const a = report.results[c][t][m],
          d = report.retrospective.duration[c][m];
        assert.equal(bad, false);
        assert.deepEqual(Object.fromEntries(new URLSearchParams(url)), {
          view: "alerts",
          lang,
          method: m,
          rate,
          mask: String(mask),
          iou: String(t),
        });
        assert.equal(tilesTotal, 61);
        assert.deepEqual(tiles, [a.tp, a.lowOverlap, a.noAlarm]);
        assert.equal(delay, a.tp ? 5 : 0);
        assert.equal(bar, d.shorterThanThirtyPercent + " / " + d.inPositive);
        assert.deepEqual(cards, [
          String(a.tp),
          pct(a.tp, 61),
          pct(a.tp, a.predictions),
          String(a.fp),
          sec(a.delayMS.median),
          pct(a.held, a.sampled),
        ]);
        tested++;
      }
      for (const width of [320, 390, 740, 1024, 1150, 1490]) {
        await p.setViewportSize({ width, height: 900 });
        assert(
          await p.evaluate(
            () => document.documentElement.scrollWidth <= innerWidth + 1,
          ),
        );
      }
      await p.click("#theme");
    }
    await p.click("#copySelection");
    const shared = await p.evaluate(() => window.shared);
    assert.equal(shared, p.url());
    await p.reload();
    await p.waitForSelector("#alertDetail");
    assert.equal(
      await p.getAttribute('.alCards [aria-pressed="true"]', "data-value"),
      "tcn16",
    );
    const [download] = await Promise.all([
      p.waitForEvent("download"),
      p.click("#saveAlerts"),
    ]);
    const csv = fs
      .readFileSync(await download.path(), "utf8")
      .trim()
      .split(/\r?\n/);
    assert.equal(csv.length, 73);
    assert(
      csv.every((line) => line.split(",").length === csv[0].split(",").length),
    );
    assert(!/Subject|private|participant|https?:|undefined/.test(csv.join("")));
    bad = true;
    await p.reload();
    await p.waitForSelector("#retryLab");
    assert.equal(await p.locator(".alCards").count(), 0);
    bad = false;
    await p.click("#retryLab");
    await p.waitForSelector("#alertDetail");
    assert.deepEqual(errors, []);
    assert.equal(tested, 216);
    console.log(
      "Fall alert replay",
      tested,
      "comparisons, 18 language and width checks, CSV, deep links and invalid data recovery passed",
    );
  } finally {
    await b.close();
  }
})().catch((e) => {
  console.error(e);
  process.exitCode = 1;
});
