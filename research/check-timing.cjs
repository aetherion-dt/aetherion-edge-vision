// Validate controls against per-trial measurements through the public-files-only server.
// This test loads no model, device, recording or local file picker.
const assert = require("node:assert/strict");
const fs = require("node:fs");
const { chromium } = require("playwright-core");
const base = new URL(process.argv[2] || "http://127.0.0.1:8787/");
assert.equal(base.hostname, "127.0.0.1");
const spec = require("./cadence-plan.json");
const report = JSON.parse(fs.readFileSync("outputs/cadence.json"));
const branch = ["round", "pose", "deadline"];
const count = (n) => n.toLocaleString("en");
const single = (p) => p.toFixed(1);
const q = (v) => (v === null ? "—" : single(v * 100) + "%");
const gap = (v) => single(v) + " ms";
(async () => {
  const b = await chromium.launch({ channel: "chrome" });
  try {
    const p = await b.newPage({
      locale: "en-US",
      viewport: { width: 1440, height: 1030 },
      acceptDownloads: true,
      reducedMotion: "reduce",
    });
    p.setDefaultTimeout(8500);
    const errors = [];
    let fail = false,
      failSwap = false;
    p.on("pageerror", (e) => errors.push(e.message));
    await p.addInitScript(() => {
      Object.defineProperty(navigator, "clipboard", {
        value: {
          writeText: async (s) => {
            window.lastLink = s;
          },
        },
      });
      if (navigator.mediaDevices)
        navigator.mediaDevices.getUserMedia = () => {
          throw Error("camera opened");
        };
    });
    await p.route("**/*", (r) => {
      const req = r.request(),
        u = new URL(req.url());
      if (
        u.origin !== base.origin ||
        req.method() !== "GET" ||
        /\.onnx$/.test(u.pathname)
      ) {
        errors.push([req.method(), u.origin, u.pathname]);
        return r.abort();
      }
      if (failSwap && u.pathname.endsWith("/outputs/crossover.json"))
        return r.fulfill({ json: { schema: 1, trials: 0 } });
      if (fail && u.pathname.endsWith("/outputs/cadence.json"))
        return r.fulfill({ status: 503, body: "Unavailable" });
      return r.continue();
    });
    const start = async (params = "lang=en") => {
      await p.goto(new URL("timing.html?" + params, base).href);
      await p.waitForFunction(
        () =>
          window.visionText &&
          document.querySelectorAll("[data-order]").length === 3,
      );
    };
    await start();
    const release = "https://github.com/aetherion-dt/aetherion-edge-vision/";
    const downloads = release + "releases/download/browser-timing-v1/";
    for (const lang of ["en", "ko", "ja"]) {
      if (lang !== "en") await start("lang=" + lang);
      const suffix = lang === "en" ? "" : "." + lang;
      const card = p.locator(".timingRelease");
      assert.match(await card.innerText(), /385,193/);
      assert.deepEqual(
        await card.locator("a").evaluateAll((links) => links.map((a) => a.href)),
        [
          release + "blob/browser-timing-v1/data/browser-timing-v1/README" + suffix + ".md",
          downloads + "all-channels.csv",
          downloads + "minute-totals.csv",
          release + "releases/tag/browser-timing-v1",
          downloads + "aetherion-browser-timing-v1.zip",
        ],
      );
    }
    await start();
    assert.equal(await p.locator(".srcChip").count(), 7);
    assert.deepEqual(
      await p
        .locator("[data-order]")
        .evaluateAll((cards) => cards.map((x) => x.dataset.order)),
      branch,
    );
    const switchTo = (key, value) =>
      p
        .locator('[data-switch="' + key + '"][data-value="' + value + '"]')
        .click();
    const select = (key, value) =>
      p.selectOption("#pick-" + key, String(value));
    const link = (policy) =>
      p.locator('[data-order="' + policy + '"] .runTiming');
    const runs = (block, layout) =>
      report.matrix.filter((r) => r.block === block && r.layout === layout);
    let trials = 0;
    for (const [i, [provider]] of spec.blockOrder.entries()) {
      const repeat = i >= 2 ? 2 : 1;
      await switchTo("provider", provider);
      await select("repeat", repeat);
      for (const layout of ["four", "one", "two", "dual"]) {
        await select("layout", layout);
        const rows = runs(i + 1, layout);
        assert.equal(rows.length, 3);
        for (const focus of layout === "dual" ? [3, 4] : [4]) {
          if (layout === "dual") await switchTo("focus", focus);
          for (const r of rows) {
            assert.equal(r.validProvider, true);
            const c = r.channels.find((c) => c.channel === focus);
            const card = p.locator('[data-order="' + r.policy + '"]');
            assert.equal(
              await card.locator(".mainStat strong").innerText(),
              q(c.motion.visiblePerEligible),
            );
            assert(
              (await card.locator(".mainStat span").innerText()).startsWith(
                count(c.motion.visible) + " / " + count(c.motion.eligible),
              ),
            );
            assert.deepEqual(await card.locator("dd").allInnerTexts(), [
              gap(c.gapMS.p95),
              c.motion.freshHz.toFixed(2),
              count(c.motion.fresh) + " / " + count(c.motion.reused),
              count(c.over550),
            ]);
            const target = new URL(
              await link(r.policy).getAttribute("href"),
              base,
            );
            assert.deepEqual(
              ["clip", "provider", "layout", "policy"].map((k) =>
                target.searchParams.get(k),
              ),
              ["cadence", provider, layout, r.policy],
            );
            if (focus === 4) trials++;
          }
        }
      }
      for (const ms of [250, 500, 1000, 1500, 2000]) {
        await switchTo("duration", ms);
        for (const hits of [1, 2]) {
          await switchTo("hits", hits);
          const expected = [];
          for (let ch = 1; ch <= 3; ++ch)
            for (const policy of branch) {
              const window = runs(i + 1, "four")
                .find((r) => r.policy === policy)
                .channels.find((c) => c.channel === ch)
                .opportunity.find((w) => w.ms === ms);
              expected.push(
                q(hits === 1 ? window.atLeastOne : window.atLeastTwo),
              );
            }
          assert.deepEqual(
            await p.locator(".sampleLine b").allTextContents(),
            expected,
          );
        }
      }
    }
    assert.equal(trials, 48);
    await start(
      "lang=en&provider=WebGPU&layout=dual&focus=3&repeat=1&cursor=1500",
    );
    assert.equal(await p.inputValue("#traceClock"), "1500");
    await p.locator("#traceClock").press("ArrowRight");
    assert.equal(await p.inputValue("#traceClock"), "1550");
    await p.click("#tracePlay");
    await p.waitForFunction(
      () => Number(document.getElementById("traceClock").value) > 1680,
    );
    await p.click("#tracePlay");
    const at = Number(await p.inputValue("#traceClock"));
    assert(at > 1680 && at < 8000);
    await p.waitForTimeout(110);
    assert.equal(at, Number(await p.inputValue("#traceClock")));
    const last = branch.map((policy) =>
      runs(2, "dual")
        .find((r) => r.policy === policy)
        .channels.find((c) => c.channel === 3)
        .preview.findLast((v) => v[0] <= at),
    );
    const actual = await p.locator(".tracePoint").allTextContents();
    last.forEach((row, i) =>
      assert(actual[i].startsWith((row[0] / 1000).toFixed(2) + " s")),
    );
    await p.click("#copyRun");
    const copied = new URL(await p.evaluate(() => window.lastLink));
    assert.equal(copied.searchParams.get("cursor"), String(at));
    assert.equal(copied.searchParams.get("focus"), "3");
    await p.click("#compareBody summary");
    const [file] = await Promise.all([
      p.waitForEvent("download"),
      p.click("#saveTab"),
    ]);
    const lines = fs
      .readFileSync(await file.path(), "utf8")
      .trim()
      .split("\r\n");
    assert.equal(lines.length, 13);
    assert.equal(lines[1].split(",")[0], "WebGPU");
    assert(!lines.some((l) => l.split(",").some((s) => /^[=@+\-]/.test(s))));
    await file.delete();
    for (const layout of ["dual", "two", "one", "four"]) {
      await select("layout", layout);
      await link("deadline").click();
      await p.waitForSelector("#screens .src");
      assert.equal(await p.inputValue("#policy"), "deadline");
      assert(
        (await p.isChecked("#gpu")) &&
          (await p.isChecked("#metadata")) &&
          (await p.isChecked("#normal")) &&
          (await p.isChecked("#gap")),
      );
      const inputs = await p
        .locator("#screens .src")
        .evaluateAll((nodes) => nodes.map((n) => n.value));
      assert.deepEqual(
        inputs,
        spec.inputs[layout].map((v) => v || "off"),
      );
      assert.equal(
        await p
          .locator("video")
          .evaluateAll((nodes) => nodes.every((n) => n.paused && !n.srcObject)),
        true,
      );
      assert(await p.isVisible("#returnTiming"));
      assert.equal(
        await p.getAttribute("#returnTiming", "href"),
        await p.getAttribute("#compareTiming", "href"),
      );
      await p.locator("#health summary").click();
      await p.click("#compareTiming");
      await p.waitForSelector("[data-order]");
      assert.equal(await p.inputValue("#pick-layout"), layout);
      assert.equal(new URL(p.url()).searchParams.get("provider"), "WebGPU");
    }
    for (const r of report.soak) {
      await p.click('[data-block="' + r.block + '"]');
      assert.equal(
        await p
          .locator("#longRuns button[aria-pressed=true]")
          .getAttribute("data-block"),
        String(r.block),
      );
      assert.equal(
        (await p.locator(".goal[data-level=miss]").count()) === 0,
        r.gate.passed,
      );
      const c = r.channels[3];
      assert.deepEqual(await p.locator(".goal strong").allInnerTexts(), [
        gap(c.gapMS.p95),
        q(c.motion.visible / c.motion.eligible),
        c.motion.freshHz.toFixed(2),
        gap(Math.max(...r.channels.slice(0, 3).map((c) => c.gapMS.p95))),
      ]);
      await p.locator("#minuteInput").press("End");
      assert.equal(await p.inputValue("#minuteInput"), "30");
      assert.equal(await p.locator("#longData tbody tr").count(), 30);
      for (const [i, key] of [
        "gap",
        "coverage",
        "rate",
        "maxOther",
      ].entries()) {
        await select("metric", key);
        const lastNumber = await p
          .locator("#longData tbody tr")
          .last()
          .locator("td")
          .nth(i)
          .textContent();
        assert(
          (await p.locator("#minuteOutput").textContent()).endsWith(lastNumber),
        );
        assert(
          !/NaN|undefined/.test(
            await p.locator(".trendLine").getAttribute("d"),
          ),
        );
      }
    }
    await start(
      "lang=ko&provider=__proto__&focus=3&layout=constructor&metric=a&minute=31&hits=0&duration=0&cursor=-50",
    );
    assert.equal(await p.inputValue("#pick-layout"), "four");
    assert.equal(await p.inputValue("#traceClock"), "8000");
    for (const lang of ["en", "ja", "ko"]) {
      await p.selectOption("#locale", lang);
      await p.waitForFunction((l) => document.documentElement.lang === l, lang);
      const text = await p.locator("main").innerText();
      assert.equal(/[가-힣]/.test(text), lang === "ko");
      assert(!/NaN|undefined|\bnull\b/.test(text));
      for (const w of [1440, 1110, 972, 768, 390, 320]) {
        await p.setViewportSize({ width: w, height: 890 });
        assert(
          await p.evaluate(
            () => document.documentElement.scrollWidth <= innerWidth + 1,
          ),
        );
        assert(
          await p.evaluate(
            () =>
              document.querySelector(".recordStamp").getBoundingClientRect()
                .bottom <=
              document.querySelector("h1").getBoundingClientRect().top,
          ),
        );
      }
    }
    const supplement = require("../outputs/crossover.json");
    await p.selectOption("#locale", "en");
    await p.waitForSelector("[data-swap]");
    assert.equal(await p.locator("[data-swap]").count(), 8);
    for (const r of supplement.crossover) {
      const row = p.locator('[data-swap="' + r.trial + '"]');
      const pair = ["forward", "backward"].map((clip) =>
        r.channels.find((c) => c.clip === clip),
      );
      assert.equal(r.validProvider, true);
      const v = pair.map((c) => c.motion.visible / c.motion.eligible);
      const delta = (v[0] - v[1]) * 100;
      assert.equal(
        await row.locator(".swapGap").innerText(),
        (delta > 0 ? "+" : "") + single(delta) + " pp",
      );
      await row.locator("summary").press("Enter");
      for (const [i, c] of pair.entries()) {
        assert.equal(
          await row.locator(".swapLane b").nth(i).innerText(),
          q(c.motion.visiblePerEligible),
        );
        const cells = await row
          .locator("tbody tr td:nth-child(" + (i + 2) + ")")
          .allTextContents();
        assert(
          await row
            .locator(".scrollTable")
            .evaluate((v) => v.scrollWidth <= v.clientWidth + 1),
        );
        assert.deepEqual(cells, [
          count(c.motion.visible) + " / " + count(c.motion.eligible),
          gap(c.gapMS.p95),
          c.motion.freshHz.toFixed(2),
          count(c.loops),
          count(c.cycles.complete),
          count(c.cycles.withoutFresh),
          c.cycles.firstNewMS.p50 === null ? "—" : gap(c.cycles.firstNewMS.p50),
        ]);
      }
      const runLink = row.locator(".runTiming");
      const target = new URL(await runLink.getAttribute("href"), base);
      for (const [k, value] of Object.entries({
        clip: "cadence",
        layout: r.layout,
        swapTrial: String(r.trial),
        policy: "deadline",
        provider: r.provider,
        lang: "en",
      }))
        assert.equal(target.searchParams.get(k), value);
      await runLink.click();
      await p.waitForSelector("#screens .src");
      assert.deepEqual(
        await p
          .locator("#screens .src")
          .evaluateAll((selects) => selects.map((s) => s.value)),
        r.channels.map((c) => c.clip),
      );
      assert.equal(await p.isChecked("#gpu"), r.provider === "WebGPU");
      assert.equal(await p.inputValue("#policy"), "deadline");
      assert(await p.isChecked("#gap"));
      assert(
        await p
          .locator("video")
          .evaluateAll((nodes) => nodes.every((v) => v.paused && !v.srcObject)),
      );
      await p.click("#returnTiming");
      await p.waitForSelector("#swap-" + r.trial + "[open]");
      assert.equal(new URL(p.url()).hash, "#swap-" + r.trial);
      assert(
        await row.evaluate((n) => n.getBoundingClientRect().top < innerHeight),
      );
      await row.locator("summary").press("Enter");
    }
    const getting = p.waitForEvent("download");
    await p.click("#downloadSwap");
    const swaps = fs
      .readFileSync(await (await getting).path(), "utf8")
      .trim()
      .split(/\r?\n/);
    assert.equal(swaps.length, 17);
    failSwap = true;
    await p.reload();
    await p.waitForSelector("#retrySwap");
    assert.equal(await p.locator("[data-order]").count(), 3);
    failSwap = false;
    await p.click("#retrySwap");
    await p.waitForSelector("[data-swap]");
    fail = true;
    await p.reload();
    await p.waitForSelector("#retry");
    fail = false;
    await p.click("#retry");
    await p.waitForSelector("[data-order]");
    assert.deepEqual(errors, []);
    console.log(
      trials +
        " trials, duration and minimum controls, CSV, scrubber, local monitor handoff, " +
        report.soak.length +
        " sustained runs, 8 crossover runs, language and retry passed",
    );
  } finally {
    await b.close();
  }
})().catch((error) => {
  console.error(error);
  process.exitCode = 1;
});
