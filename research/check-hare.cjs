// Validate the public HARE study from aggregate counts. Never request model or media assets.
"use strict";
const assert = require("node:assert/strict");
const fs = require("node:fs");
const pw = require("playwright-core");
const H = require("../hare-core.js");
const data = H.validate(require("../outputs/hare-results.json"));
const root = new URL(process.argv[2] || "http://127.0.0.1:8787/");
const live =
  root.href === "https://aetherion-dt.github.io/aetherion-edge-vision/";
assert(live || /^http:\/\/127\.0\.0\.1:\d+\/$/.test(root.href));
const kit = process.env.ENGINE === "webkit";
const url = (q) => new URL("fall-transfer.html?" + q, root).href;
const opened = async (p) =>
  p.waitForSelector("#hLoaded:not([hidden]) #hGrid button");
async function checkTables(p) {
  const result = await p.evaluate(() => {
    const $ = (id) => document.getElementById("h" + id);
    const change = (id, key) => {
      const selector = $(id);
      selector.value = String(key);
      if (selector.value !== String(key)) throw Error(id);
      selector.dispatchEvent(new Event("change", { bubbles: true }));
    };
    let checked = 0,
      visits = 0;
    const tables = [];
    for (const model of ["fall", "multi"])
      for (const step of [1, 2])
        for (const input of ["intact", "blackout", "censor"]) {
          change("Model", model);
          change("Step", step);
          change("Input", input);
          for (const group of ["all", "DAY", "NIGHT", "complete"]) {
            change("Group", group);
            for (const activity of Array.from(
              $("Activity").options,
              (o) => o.value,
            )) {
              change("Activity", activity);
              const values = Array.from(
                $("Grid").querySelectorAll("button b"),
                (e) => +e.textContent,
              );
              const left = Array.from(
                $("Flow").querySelectorAll(".hRail:first-child strong"),
                (e) => +e.textContent,
              );
              const right = Array.from(
                $("Flow").querySelectorAll(".hRail:last-child strong"),
                (e) => +e.textContent,
              );
              const count = $("Flow").querySelectorAll("path").length;
              const select = $("Grid").querySelector('[aria-pressed="true"]');
              if (!select || select.textContent.includes("NaN"))
                throw Error("missing selection");
              if ($("Methods").querySelectorAll("article").length !== 3)
                throw Error("missing model panel");
              const measures = Array.from(
                $("Methods").querySelectorAll("em"),
                (el) => el.textContent,
              );
              tables.push([
                model,
                step,
                input,
                group,
                activity,
                values,
                left,
                right,
                count,
                measures,
              ]);
              checked += values.length;
              visits++;
            }
          }
        }
    return { tables, checked, visits };
  });
  let total = 0;
  for (const [
    model,
    step,
    input,
    group,
    tag,
    actual,
    from,
    to,
    count,
    measures,
  ] of result.tables) {
    const block = data.panels.find(
      (p) => p.model === model && p.step === step && p.input === input,
    ).groups[group];
    // Raw cells, without using the web aggregation code.
    const want =
      tag === "daily" && group !== "complete"
        ? [...Array(9)].map((_, i) =>
            ["NGD", "NGU", "SIT", "WALK"].reduce(
              (a, t) => a + block.paired[t][i],
              0,
            ),
          )
        : block.paired[tag];
    assert.deepEqual(actual, want);
    assert.deepEqual(
      from,
      [0, 3, 6].map((i) => want[i] + want[i + 1] + want[i + 2]),
    );
    assert.deepEqual(
      to,
      [0, 1, 2].map((i) => want[i] + want[i + 3] + want[i + 6]),
    );
    assert.equal(count, want.filter((n) => n > 0).length);
    assert.equal(measures.length, 12);
    for (const [i, v] of measures.entries()) {
      const info = block.metrics[H.methods[Math.floor(i / 4)]];
      const rate =
        info[["recall", "falseFlagRate", "holdRate", "precision"][i % 4]];
      if (rate == null) assert.equal(v, "—");
      else assert(Math.abs(parseFloat(v) / 100 - rate) <= 0.00050001);
      total++;
    }
  }
  return { filters: result.visits, cells: result.checked, rates: total };
}
async function layouts(p) {
  let count = 0;
  await p.goto(url("lang=en&model=multi&input=censor&step=2&activity=NGU"));
  await opened(p);
  await p.locator("#hFine summary").click();
  for (const lang of ["en", "ko", "ja"]) {
    await p.locator("#demo-menu #locale").selectOption(lang);
    await p.waitForFunction((w) => document.documentElement.lang === w, lang);
    for (const width of [
      320, 360, 390, 430, 640, 768, 850, 900, 1030, 1101, 1190, 1440, 1728,
    ]) {
      await p.setViewportSize({ width, height: width < 480 ? 840 : 920 });
      for (const dark of [false, true]) {
        await p.emulateMedia({ colorScheme: dark ? "dark" : "light" });
        await p.waitForFunction(
          (d) => document.documentElement.classList.contains("day") !== d,
          dark,
        );
        const narrow = width <= 650,
          button = p.locator("#hToggle");
        assert.equal(await button.isVisible(), narrow);
        const passes = narrow ? [false, true] : [true];
        for (const expanded of passes) {
          if (
            narrow &&
            (await button.getAttribute("aria-expanded")) !== String(expanded)
          )
            await button.click();
          assert.equal(await p.locator("#hGroup").isVisible(), expanded);
          const issue = await p.evaluate(() => {
            const failures = [];
            const body = document.getElementById("ht");
            if (document.documentElement.scrollWidth > innerWidth + 1)
              failures.push("body");
            if (/NaN|undefined|\[object Object\]/.test(body.innerText))
              failures.push("value");
            if (
              document.documentElement.lang !== "ko" &&
              /[가-힣]/.test(body.innerText)
            )
              failures.push("mixed");
            for (const el of body.querySelectorAll("*")) {
              if (
                !el.getClientRects().length ||
                el.classList.contains("hSr") ||
                !el.clientWidth ||
                el.closest("svg") ||
                el.matches("table,select")
              )
                continue;
              if (el.scrollWidth > el.clientWidth + 2)
                failures.push([
                  el.tagName,
                  el.id,
                  el.className,
                  el.scrollWidth - el.clientWidth,
                ]);
            }
            const ctx = document.createElement("canvas").getContext("2d");
            for (const s of body.querySelectorAll("select")) {
              if (!s.getClientRects().length) continue;
              const css = getComputedStyle(s);
              ctx.font = [css.fontWeight, css.fontSize, css.fontFamily].join(
                " ",
              );
              const size =
                s.clientWidth -
                parseFloat(css.paddingLeft) -
                parseFloat(css.paddingRight);
              for (const o of s.options)
                if (ctx.measureText(o.textContent).width > size + 2)
                  failures.push([
                    "label",
                    s.id,
                    o.textContent,
                    Math.ceil(ctx.measureText(o.textContent).width - size),
                  ]);
            }
            return failures.slice(0, 5);
          });
          assert.deepEqual(
            issue,
            [],
            JSON.stringify([lang, width, dark, issue]),
          );
          count++;
        }
      }
    }
  }
  return count;
}
async function run() {
  const browser = kit
    ? await pw.webkit.launch()
    : await pw.chromium.launch({ channel: "chrome" });
  try {
    const p = await browser.newPage({
      viewport: { width: 1360, height: 930 },
      colorScheme: "light",
      acceptDownloads: true,
    });
    const bad = [];
    p.on("pageerror", (e) => bad.push(e.message));
    p.on("request", (req) => {
      const u = new URL(req.url());
      if (u.protocol === "blob:" || u.protocol === "data:") return;
      if (
        u.origin !== root.origin ||
        /\.(mp4|mov|jpe?g|png|webp|onnx|wasm|webm)$/i.test(u.pathname)
      )
        bad.push(u.pathname);
    });
    await p.goto(
      url("lang=en&cohort=bad&model=vs&activity=xyz&cell=-2&unwanted=1"),
    );
    await opened(p);
    assert.equal(await p.locator("#hGroup").inputValue(), "all");
    assert.equal(await p.locator("#hActivity").inputValue(), "daily");
    const fixed = data.panels[0].groups.all.metrics;
    const badge = async (name) =>
      (await p.locator("#hQuick [data-show=" + name + "] strong").innerText())
        .trim()
        .replace(/\s+/g, " ");
    for (const [key, value] of [
      ["daily", (x) => x.fp],
      ["Fall", (x) => x.tp],
      ["hold", (x) => x.holdPos + x.holdNeg],
    ]) {
      assert.equal(
        await badge(key),
        value(fixed.instant) + " → " + value(fixed.temporal),
      );
      await p.locator("#hQuick [data-show=" + key + "]").click();
      if (key !== "hold")
        assert.equal(await p.locator("#hActivity").inputValue(), key);
      else
        assert(await p.evaluate(() => document.activeElement.id === "hRecord"));
    }
    const info = await checkTables(p);
    assert.equal(info.filters, 240);
    await p.locator("#hReset").click();
    await p.locator("#hInput").selectOption("blackout");
    await p.locator("#hGroup").selectOption("NIGHT");
    await p.locator("#hActivity").selectOption("SIT");
    await p.locator('#hGrid [data-route="1"]').click();
    await p.keyboard.press("ArrowDown");
    await p.waitForFunction(
      () => new URL(location.href).searchParams.get("cell") === "4",
    );
    assert(!p.url().includes("unwanted"));
    const original = await p.locator("#hSentence").textContent();
    await p.reload();
    await opened(p);
    assert.equal(await p.locator("#hActivity").inputValue(), "SIT");
    assert.equal(await p.locator("#hInput").inputValue(), "blackout");
    assert.equal(await p.locator("#hSentence").textContent(), original);
    const when = p.waitForEvent("download");
    await p.locator("#hDownload").click();
    const dl = await when;
    const file = fs.readFileSync(await dl.path(), "utf8");
    assert.equal(file, H.csv(data));
    assert.equal(file.trim().split("\n").length, 1 + 12 * 17 * 9);
    await dl.delete();
    const count = await layouts(p);
    await p.evaluate(() =>
      window.scrollTo(0, document.documentElement.scrollHeight),
    );
    await p.waitForFunction(
      () =>
        document.querySelector("#hExplore").getBoundingClientRect().bottom <=
        innerHeight + 1,
    );
    // Resolve the fragment first, then release the aggregate request.
    await p.setViewportSize({ width: 390, height: 844 });
    let release;
    const barrier = new Promise((done) => {
      release = done;
    });
    await p.route("**/outputs/hare-results.json", async (request) => {
      await barrier;
      await request.fallback();
    });
    await p.goto(url("lang=ko&input=censor#hLayers"));
    assert(!(await p.locator("#hLayers").isVisible()));
    release();
    await opened(p);
    await p.waitForFunction(() => {
      const top = document
        .querySelector("#hLayers")
        .getBoundingClientRect().top;
      return top >= 0 && top <= 40;
    });
    assert.equal(await p.locator("#hInput").inputValue(), "censor");
    await p.evaluate(() => window.scrollTo(0, 0));
    await p.locator("#demo-menu #locale").selectOption("ja");
    await p.waitForFunction(() => document.documentElement.lang === "ja");
    assert(await p.evaluate(() => window.scrollY < 1));
    assert.deepEqual(bad, []);
    const broken = await browser.newPage();
    await broken.route("**/outputs/hare-results.json", (route) =>
      route.fulfill({ json: { ...data, forwards: data.forwards + 1 } }),
    );
    await broken.goto(url("lang=ko"));
    await broken.waitForFunction(() =>
      document.querySelector("#hAlert").textContent.includes("검증하지"),
    );
    assert(!(await broken.locator("#hLoaded").isVisible()));
    console.log(
      JSON.stringify({
        engine: kit ? "WebKit" : "Chrome",
        ...info,
        layouts: count,
        downloads: 1,
        alteredRejected: true,
        external: 0,
        media: 0,
      }),
    );
  } finally {
    await browser.close();
  }
}
run().catch((e) => {
  console.error(e);
  process.exitCode = 1;
});
