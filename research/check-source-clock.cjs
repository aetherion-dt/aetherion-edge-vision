// Local Chrome QA with public aggregates only. Use a fresh name to save captures.
"use strict";
const { chromium } = require("playwright-core");
const fs = require("node:fs"),
  path = require("node:path"),
  assert = require("node:assert/strict");
const input = new URL(process.argv[2] || "http://127.0.0.1:8787/");
assert(
  input.protocol === "http:" &&
    input.hostname === "127.0.0.1" &&
    input.pathname === "/" &&
    !input.hash &&
    !input.search,
);
const source = JSON.parse(
  fs.readFileSync(path.join(__dirname, "../outputs/source-clock.json"), "utf8"),
);
const folder = process.argv[3];
let dest;
if (folder) {
  assert(/^[a-z][a-z0-9-]{0,39}$/.test(folder));
  const work = path.resolve(__dirname, "../work");
  fs.mkdirSync(work, { recursive: true, mode: 0o700 });
  assert.equal(fs.realpathSync(work), work);
  dest = path.join(work, folder);
  fs.mkdirSync(dest, { mode: 0o700 });
}
const decimal = (s) => {
  const [x, y] = s.split("/").map(Number);
  return x / y;
};
async function run() {
  const b = await chromium.launch({ channel: "chrome", headless: true });
  const errors = [];
  try {
    const p = await b.newPage({
      deviceScaleFactor: dest ? 2 : 1,
      reducedMotion: "reduce",
      serviceWorkers: "block",
      viewport: { width: 1410, height: 1080 },
    });
    p.setDefaultTimeout(9000);
    p.on("pageerror", (e) => errors.push(e.name));
    // Simulate writing a share link. Never read or change the system clipboard.
    await p.addInitScript(() => {
      Object.defineProperty(navigator, "clipboard", {
        value: {
          writeText: async (s) => {
            window.exampleLink = s;
          },
        },
      });
    });
    let corrupt = false,
      reads = 0;
    await p.route("**/*", async (r) => {
      const a = r.request(),
        u = new URL(a.url());
      if (["blob:", "data:"].includes(u.protocol)) return r.continue();
      if (
        u.origin !== input.origin ||
        a.method() !== "GET" ||
        /\.(mp4|webm|onnx)$|\/work\//.test(u.pathname)
      ) {
        errors.push("Network scope");
        return r.abort();
      }
      if (u.pathname === "/outputs/source-clock.json") {
        reads++;
        if (corrupt)
          return r.fulfill({
            status: 200,
            body: '{"schema":1}',
            contentType: "application/json",
          });
      }
      return r.continue();
    });
    const $ = (k) => p.locator("#pc" + k);
    const panel = p.locator("#source-clock");
    function go(lang, params = "") {
      return p.goto(
        new URL("catalog.html?lang=" + lang + params + "#source-clock", input)
          .href,
      );
    }
    async function ready(lang) {
      await $("Range").waitFor();
      await p.waitForFunction((l) => document.documentElement.lang === l, lang);
      await p.evaluate(() => document.fonts.ready);
      await p.waitForFunction(
        () =>
          Math.abs(
            document.querySelector("#source-clock").getBoundingClientRect()
              .top - 84,
          ) < 2,
      );
    }
    async function capture(name, ext, section = panel) {
      if (!dest) return;
      await p.evaluate(() => document.fonts.ready);
      const clip = await section.evaluate((el) => {
        const r = el.getBoundingClientRect();
        return {
          x: r.left + scrollX,
          y: r.top + scrollY,
          width: r.width,
          height: r.height,
        };
      });
      assert(clip.width > 300 && clip.height > 400);
      await p.screenshot({
        path: path.join(dest, name + ext),
        fullPage: true,
        clip,
        type: "jpeg",
        quality: 91,
        animations: "disabled",
      });
    }
    async function check(row, n, method) {
      const a = row.input,
        b = row.result;
      const elapsed =
        a.gaps.slice(0, n).reduce((s, g) => s + g, 0) * decimal(a.base);
      const estimate = n / (method === "fixed" ? 24 : decimal(a[method]));
      const read = await panel.evaluate((e) =>
        Object.fromEntries(
          ["Pts", "Est", "Diff", "Pos", "Current", "Raw"].map((k) => [
            k,
            e.querySelector("#pc" + k).textContent,
          ]),
        ),
      );
      assert.equal(read.Pos, `${n + 1} / ${b.packets}`);
      const near = (v, goal, eps = 0.000501) =>
        assert(Math.abs(parseFloat(v) - goal) <= eps, `${v} versus ${goal}`);
      near(read.Pts, elapsed);
      near(read.Est, estimate);
      near(
        read.Diff.replace("−", "-"),
        (estimate - elapsed) * (read.Diff.endsWith("ms") ? 1000 : 1),
        read.Diff.endsWith("ms") ? 0.0051 : 0.00051,
      );
      if (n) near(read.Current, 1000 * a.gaps[n - 1] * decimal(a.base));
      assert.equal(read.Raw, method === "fixed" ? "24" : a[method]);
    }
    await p.goto(new URL("catalog.html?lang=ko", input).href);
    assert.equal(reads, 0);
    for (const [width, height] of [
      [1440, 940],
      [390, 844],
    ]) {
      const mobile = width < 600;
      await p.setViewportSize({ width, height });
      await p.evaluate(
        (day) =>
          localStorage.setItem(
            new URL("./", location.href).href + "theme",
            day ? "day" : "dark",
          ),
        mobile,
      );
      for (const lang of ["en", "ko", "ja"]) {
        const ext = lang === "en" ? ".jpg" : "." + lang + ".jpg";
        if (!mobile && dest) {
          await p.goto(
            new URL("catalog.html?lang=" + lang + "#field-check", input).href,
          );
          await p.locator("#field-check .fi-eq").waitFor();
          await p.waitForFunction(
            (l) => document.documentElement.lang === l,
            lang,
          );
          await capture("candidates", ext, p.locator("#field-check"));
        }
        await go(lang);
        await ready(lang);
        assert.equal(await $("Source").inputValue(), "walkway");
        assert.equal(await $("Rate").inputValue(), "avg");
        assert.equal(
          await p.evaluate(() =>
            document.documentElement.classList.contains("day"),
          ),
          mobile,
        );
        assert.equal(
          await panel.evaluate((e) => e.scrollWidth <= e.clientWidth + 1),
          true,
        );
        if (!mobile) await capture("airport", ext);
        await p.locator("#source-clock [data-case='1']").click();
        assert((await $("Current").textContent()).startsWith("68.984"));
        if (mobile) await capture("interval", ext);
        const label = await panel.innerText();
        if (lang !== "ko") assert(!/[가-힣]/.test(label));
        if (lang === "en") assert(!/[\u3040-\u30ff\u3400-\u9fff]/.test(label));
        assert(
          (
            await panel.locator(".pc-links a").first().getAttribute("href")
          ).endsWith(
            "source-clock" + (lang === "en" ? "" : "." + lang) + ".md",
          ),
        );
        await p.locator("#source-clock [data-case='2']").click();
        assert.equal(await $("Source").inputValue(), "park");
        await p.locator("#source-clock [data-case='3']").click();
        assert.equal(await $("Diff").innerText(), "0 ms");
      }
    }
    await p.setViewportSize({ width: 1340, height: 960 });
    let comparisons = 0;
    for (const row of source.sources) {
      const n = row.result.packets - 1;
      await $("Source").selectOption(row.result.key);
      for (const [rate, mode] of [
        ["fixed", "from24"],
        ["avg", "fromAverage"],
        ["rate", "fromRate"],
      ]) {
        await $("Rate").selectOption(rate);
        await $("Last").click();
        await check(row, n, rate);
        await $("Range").press("ArrowLeft");
        await check(row, n - 1, rate);
        await $("Range").press("Home");
        await check(row, 0, rate);
        await $("Worst").click();
        const v = row.result[mode];
        await check(row, v.worstUS ? v.ordinal : n, rate);
        await $("Long").click();
        await check(
          row,
          row.input.gaps.indexOf(Math.max(...row.input.gaps)) + 1,
          rate,
        );
        comparisons += 5;
      }
    }
    await $("Source").selectOption("factory4");
    await $("Rate").selectOption("avg");
    await $("Long").click();
    await $("Share").click();
    const share = new URL(await p.evaluate(() => window.exampleLink));
    assert.equal(share.searchParams.get("clock"), "factory4");
    assert.equal(share.searchParams.get("using"), "avg");
    assert.equal(share.hash, "#source-clock");
    assert.equal(share.origin, input.origin);
    await p.goto(share.href);
    await ready("ja");
    assert((await $("Current").textContent()).startsWith("68.984"));
    await p.locator("#demo-menu #locale").selectOption("ko");
    await p.waitForFunction(() => document.documentElement.lang === "ko");
    assert.equal(await $("Source").inputValue(), "factory4");
    await panel.locator(".pc-links a").last().click();
    await p.waitForURL((u) => u.hash === "#field-check");
    await p.goBack();
    await ready("ko");
    await go("en", "&clock=unknown&using=no&packet=9999");
    await ready("en");
    assert.equal(await $("Range").inputValue(), "599");
    await p.goto(new URL("catalog.html?lang=ko", input).href);
    corrupt = true;
    await go("ja");
    await $("Retry").waitFor();
    assert.equal(await $("Range").count(), 0);
    corrupt = false;
    await $("Retry").click();
    await $("Range").waitFor();
    assert.deepEqual(errors, []);
    console.log(
      comparisons,
      "timing checks, six layouts, links, keyboard, language, corruption and recovery passed.",
    );
  } finally {
    await b.close();
  }
}
run().catch((e) => {
  console.error(e);
  process.exitCode = 1;
});
