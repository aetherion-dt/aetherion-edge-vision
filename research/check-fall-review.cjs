// Start quickstart.py locally. This test has no model, camera or remote dependency.
const { chromium } = require("playwright-core");
const assert = require("node:assert/strict");
const fs = require("node:fs/promises");
const data = require("../outputs/alert-playback.json");
const study = require("../outputs/paired-alerts.json");
const base = new URL(process.argv[2] || "http://127.0.0.1:8787/");
assert.equal(base.hostname, "127.0.0.1");
const url = (params, file = "fall-review.html") =>
  new URL(file + "?" + new URLSearchParams(params), base).href;
const ready = (p) => p.waitForSelector('#frPlayer[data-ready="yes"]');
async function download(p, target) {
  const [download] = await Promise.all([
    p.waitForEvent("download"),
    p.click(target),
  ]);
  const rows = (await fs.readFile(await download.path(), "utf8"))
    .trim()
    .split("\r\n");
  return rows.map((row) =>
    row.split('","').map((v) => v.replace(/^"|"$/g, "")),
  );
}
async function frames(p) {
  let checked = 0,
    commands = 0;
  for (const [clip, ref] of Object.entries(data.clips)) {
    if (
      !(await p
        .locator('[data-case="' + clip + '"][aria-pressed="true"]')
        .count())
    ) {
      await p.click('[data-case="' + clip + '"]');
      await ready(p);
    }
    for (const preset of data.settings) {
      const current = await p
        .locator("#frPlayer [data-mask]")
        .getAttribute("aria-pressed");
      if ((current === "true") !== !!preset.bottom)
        await p.click("#frPlayer [data-mask]");
      const rate = preset.stride === 1 ? "full" : preset.phase ? "odd" : "even";
      await p.click('#frPlayer [data-rate="' + rate + '"]');
      const result = await p.evaluate(
        ({ ref, preset }) => {
          const root = document.getElementById("frPlayer"),
            get = (s) => root.querySelector(s);
          const slider = get("[data-time]"),
            methods = ["instant", "trend"];
          const sample = ref.conditions[preset.name],
            cards = methods.map((m) => get("[data-read=" + m + "] .fr-result"));
          if (
            slider.valueAsNumber < 0 ||
            +slider.max !== ref.frames - 1 ||
            root.querySelector("video")
          )
            throw Error("Invalid skeleton clock");
          for (let n = 0; n < ref.frames; n++) {
            slider.value = n;
            slider.dispatchEvent(new Event("input", { bubbles: true }));
            // Independent lookup. Use the most recent tick no later than the cursor.
            const index = sample.quality.findLastIndex(
              (_, i) => (i * preset.stride + preset.phase) * 200 <= n * 50,
            );
            const time =
              index < 0
                ? ""
                : String((index * preset.stride + preset.phase) * 200);
            if (
              root.dataset.frame !== String(n) ||
              root.dataset.sample !== time
            )
              throw Error("Clock drift " + n);
            for (const [i, m] of methods.entries()) {
              const decision = sample[m].decisions[index] || "X";
              if (cards[i].dataset.state !== decision)
                throw Error("Decision drift " + n);
            }
            if (!get(".fr-context").textContent.trim())
              throw Error("Missing decision context");
          }
          const bands = Array.from(root.querySelectorAll(".fr-strip")).slice(
            0,
            2,
          );
          return {
            lanes: bands.map((el) => [
              el.querySelectorAll("i:not(.fr-merged)").length,
              el.querySelectorAll(".fr-merged").length,
            ]),
            reference: root.querySelectorAll(".fr-truth").length,
            scores: Array.from(
              root.querySelectorAll(".fr-iou b"),
              (n) => n.textContent,
            ),
            source: get("[data-reference]").disabled,
          };
        },
        { ref, preset },
      );
      assert.equal(result.reference, ref.reference ? 1 : 0);
      assert.equal(result.source, !ref.reference);
      for (const [i, name] of ["instant", "trend"].entries()) {
        const { alerts, decisions } = ref.conditions[preset.name][name];
        assert.deepEqual(result.lanes[i], [decisions.length, alerts.length]);
        const score = ref.reference
          ? Math.max(
              0,
              ...alerts.map(([a, b]) => {
                const [c, d] = ref.reference;
                return (
                  Math.max(0, Math.min(b, d) - Math.max(a, c)) /
                  (Math.max(b, d) - Math.min(a, c))
                );
              }),
            ).toFixed(2)
          : "—";
        assert.equal(result.scores[i], score);
      }
      checked += ref.frames;
      commands += 2 * ref.conditions[preset.name].quality.length;
    }
  }
  return { checked, commands };
}
async function comparisons(p) {
  const rows = await download(p, "[data-study-csv]");
  assert.equal(rows.length, 181);
  const keys = rows.shift();
  const seen = new Set();
  for (const fields of rows) {
    assert.equal(fields.length, keys.length);
    const item = Object.fromEntries(keys.map((k, i) => [k, fields[i]]));
    const key = fields.slice(0, 4).join("/");
    assert(!seen.has(key));
    seen.add(key);
    const source = study.results[item.setting];
    const data =
      source.thresholds[item.tIoU].controls[item.method][item.endRule];
    for (const [k, v] of Object.entries(data))
      assert.equal(item[k], String(v ?? ""));
    for (const [k, v] of Object.entries(source.timing[item.method].first))
      assert.equal(item["first_" + k], String(v));
  }
  for (const preset of data.settings) {
    const btn = p.locator("#analysis [data-mask]");
    if (
      ((await btn.getAttribute("aria-pressed")) === "true") !==
      !!preset.bottom
    )
      await btn.click();
    const rate = preset.stride === 1 ? "full" : preset.phase ? "odd" : "even";
    await p.click('#analysis [data-rate="' + rate + '"]');
    assert.equal(
      await p
        .locator('#frPlayer [data-rate="' + rate + '"]')
        .getAttribute("aria-pressed"),
      "true",
    );
    for (const iou of ["0.1", "0.3", "0.5"]) {
      await p.selectOption("[data-analysis=iou]", iou);
      for (const m of ["instant", "trend"]) {
        await p.selectOption("[data-analysis=method]", m);
        const rows = await p
          .locator("#analysis [data-row]")
          .evaluateAll((nodes) =>
            nodes.map((row) => [
              row.dataset.row,
              ...Array.from(row.querySelectorAll("td"), (td) => td.textContent),
            ]),
          );
        const obj = Object.fromEntries(rows.map(([k, ...v]) => [k, v]));
        const score = study.results[preset.name].thresholds[iou];
        for (const [k, v] of Object.entries(score.controls[m]))
          assert.deepEqual(obj[k].slice(0, 3), [v.tp, v.fp, v.fn].map(String));
        for (const [i, label] of ["falls", "daily"].entries())
          assert.deepEqual(
            obj[i ? "everyday" : "falls"],
            Object.values(score[label]).map(String),
          );
      }
    }
  }
  for (const rule of ["base", "plus200", "plus400", "plus800", "bounded400"]) {
    await p.selectOption("[data-analysis=tail]", rule);
    assert.equal(
      await p.locator("#analysis .fr-selected").getAttribute("data-row"),
      rule,
    );
  }
}

async function media(p) {
  for (const [clip, ref] of Object.entries(data.clips)) {
    await p.goto(url({ lang: "en", clip, frame: 0 }));
    await ready(p);
    for (const frame of [0, 3, 4, Math.floor(ref.frames / 2), ref.frames - 1]) {
      await p.locator("#frPlayer [data-time]").evaluate((el, frame) => {
        el.value = frame;
        el.dispatchEvent(new Event("input", { bubbles: true }));
      }, frame);
      await p.waitForFunction((n) => {
        const v = document.querySelector("#frPlayer video");
        return (
          !v.seeking &&
          v.readyState >= 2 &&
          Math.floor(v.currentTime * 20 + 0.00001) === n
        );
      }, frame);
    }
    await p.click("[data-play]");
    await p.waitForFunction(
      () => +document.getElementById("frPlayer").dataset.frame < 30,
    );
    await p.click("[data-play]");
    await p.click('[data-mode="source"]');
    await ready(p);
    assert(!(await p.isVisible("#frPlayer canvas")));
    assert.equal(await p.locator("#frPlayer video").count(), 1);
    await p.click('[data-mode="pose"]');
    await ready(p);
    assert.equal(await p.locator("#frPlayer video").count(), 0);
    await p.click("[data-play]");
    await p.waitForFunction(
      () => +document.getElementById("frPlayer").dataset.frame >= 30,
    );
    await p.click("[data-play]");
  }
}
async function controls(p) {
  await p.goto(url({ clip: "backward", lang: "ko", frame: 76 }));
  await ready(p);
  const f = async () => Number(await p.getAttribute("#frPlayer", "data-frame"));
  assert.equal(await f(), 76);
  for (const [selector, n] of [
    ["[data-first=instant]", 84],
    ["[data-first=trend]", 76],
    ["[data-reference]", 50],
    ['[data-step="1"]', 51],
    ['[data-step="-1"]', 50],
  ]) {
    await p.click(selector);
    assert.equal(await f(), n);
  }
  await p.locator("[data-time]").press("ArrowRight");
  assert.equal(await f(), 51);
  await p.click("#frPlayer [data-rate=odd]");
  await p.click("#frPlayer [data-mask]");
  await p.click("[data-mode=pose]");
  await ready(p);
  await p.selectOption("#locale", "ja");
  await p.waitForFunction(
    () =>
      document.documentElement.lang === "ja" && document.title.includes("転倒"),
  );
  assert.equal(await f(), 51);
  await p.click(".fr-details summary");
  const csv = await download(p, "[data-save]");
  const sample = data.clips.backward.conditions.lowerOdd;
  assert.equal(csv.length, sample.quality.length + 1);
  for (const [i, v] of csv.slice(1).entries()) {
    assert.deepEqual(v.slice(0, 8), [
      "precomputed",
      "backward",
      data.clips.backward.sha256,
      "lowerOdd",
      String(200 + i * 400),
      sample.quality[i],
      sample.instant.decisions[i],
      sample.trend.decisions[i],
    ]);
  }
  await p.evaluate(() =>
    Object.defineProperty(navigator, "clipboard", {
      value: undefined,
      configurable: true,
    }),
  );
  await p.click("#frShare");
  const link = new URL(await p.inputValue("#frAddress"));
  assert.deepEqual(Object.fromEntries(link.searchParams), {
    lang: "ja",
    clip: "backward",
    frame: "51",
    rate: "odd",
    mask: "35",
    mode: "pose",
    method: "trend",
    iou: "0.3",
    tail: "plus800",
  });
  await p.goto(link.href);
  await ready(p);
  assert.equal(await f(), 51);
  await p.goto(
    url(
      {
        lang: "ko",
        view: "alerts",
        rate: "even",
        mask: 35,
        method: "instant",
        iou: "0.5",
      },
      "inputs.html",
    ),
  );
  await p.click("#alertReplay");
  await ready(p);
  assert.equal(await p.inputValue("[data-analysis=method]"), "instant");
  assert.equal(await p.inputValue("[data-analysis=iou]"), "0.5");
  assert.equal(
    await p.getAttribute("#frPlayer [data-mask]", "aria-pressed"),
    "true",
  );
  assert.equal(
    await p.getAttribute("#frPlayer [data-rate=even]", "aria-pressed"),
    "true",
  );
}
async function layout(p) {
  for (const lang of ["en", "ko", "ja"]) {
    await p.goto(url({ lang, mode: "pose" }));
    await ready(p);
    await p.waitForSelector("[data-study-csv]", { state: "attached" });
    for (const w of [320, 390, 768, 1101, 1280, 1440]) {
      await p.setViewportSize({ width: w, height: 880 });
      await p.click("#theme");
      const dims = await p.evaluate(() => {
        const rect = (name) =>
          document.querySelector(name).getBoundingClientRect();
        return [
          document.documentElement.scrollWidth - innerWidth,
          rect(".fr-graph").bottom,
          rect(".fr-screen").top,
          document.documentElement.lang,
        ];
      });
      assert(dims[0] <= 1, lang + " overflowing at " + w);
      if (w <= 390) assert(dims[1] < 840);
      assert.equal(dims[3], lang);
      const text = await p.locator(".fr-page").innerText();
      if (lang !== "ko") assert(!/[가-힣]/.test(text));
      if (lang !== "ja") assert(!/[ぁ-ゟ゠-ヿ]/.test(text));
      assert(!/undefined|NaN|\{[a-z]+\}/.test(text));
    }
  }
}
async function rejection(p) {
  for (const [name, selector] of [
    ["media/alert-pose-backward.png", "#frPlayer"],
    ["media/backward.mp4", "#frPlayer"],
    ["outputs/alert-playback.json", "#frPlayer"],
    ["outputs/paired-alerts.json", "#analysis"],
    ["outputs/playback-inputs.json", "#analysis"],
  ]) {
    const path = "**/" + name;
    await p.route(path, (route) => route.fulfill({ status: 200, body: "{}" }));
    await p.goto(url({ lang: "en" }));
    await p.waitForSelector(selector + " [data-retry]");
    await p.unroute(path);
    await p.click(selector + " [data-retry]");
    await ready(p);
    await p.waitForSelector("[data-study-csv]", { state: "attached" });
  }
}
(async () => {
  const b = await chromium.launch({ channel: "chrome" });
  try {
    const ctx = await b.newContext({
      viewport: { width: 1440, height: 970 },
      serviceWorkers: "block",
    });
    const errors = [],
      requests = [];
    await ctx.route("**/*", (route) => {
      const req = route.request(),
        u = new URL(req.url());
      if (["blob:", "data:"].includes(u.protocol)) return route.continue();
      if (u.origin !== base.origin || req.method() !== "GET") {
        errors.push([req.method(), u.pathname]);
        return route.abort();
      }
      requests.push(u.pathname);
      return route.continue();
    });
    const p = await ctx.newPage();
    p.setDefaultTimeout(13000);
    p.on("pageerror", (e) => errors.push(e.message));
    await p.goto(
      url({
        lang: "en",
        clip: "../../file",
        frame: "invalid",
        mode: "pose",
        mask: "bad",
        rate: "bad",
        iou: "0",
        method: "geometry",
        tail: "invalid",
        filename: "private",
        token: "bogus",
      }),
    );
    await ready(p);
    await p.waitForSelector("[data-study-csv]", { state: "attached" });
    await p.waitForFunction(() => !location.search.includes("private"));
    assert.equal(await p.getAttribute("#frPlayer", "data-frame"), "76");
    for (const name of ["token", "filename"])
      assert(!new URL(p.url()).searchParams.has(name));
    assert.equal(await p.locator("#frPlayer video").count(), 0);
    await p.click("[data-reset]");
    await ready(p);
    const counted = await frames(p);
    assert.equal(counted.commands, 1608);
    await comparisons(p);
    assert(
      !requests.some(
        (r) =>
          r.endsWith(".mp4") || r.endsWith(".jpg") || r.includes("private"),
      ),
    );
    console.log(
      counted,
      "skeleton-only, six settings and 180 CSV comparisons passed",
    );
    await media(p);
    await controls(p);
    await layout(p);
    await rejection(p);
    assert.deepEqual(errors, []);
    console.log(
      "Six videos, stepping, links, CSV, 18 layouts, 5 integrity failures and retries passed",
    );
  } finally {
    await b.close();
  }
})().catch((e) => {
  console.error(e);
  process.exitCode = 1;
});
