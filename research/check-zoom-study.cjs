// Inspect the public counts, filter combinations, phone layout and on-demand recount.
// No file selection, camera permission, runtime or weights are needed.
"use strict";
const assert = require("node:assert/strict");
const pw = require("playwright-core");
const fs = require("node:fs");
const { createHash } = require("node:crypto");
const root = new URL(process.argv[2] || "http://127.0.0.1:8787/");
const live =
  root.href === "https://aetherion-dt.github.io/aetherion-edge-vision/";
const kit = process.env.ENGINE === "webkit";
assert(live || /^http:\/\/127\.0\.0\.1:\d+\/$/.test(root.href));
const addr = (tail) => new URL("zoom.html?lang=en" + tail, root).href;
const reportPath = "/outputs/zoom-results.json",
  dataPath = "/outputs/zoom-proposals.json";
const sha = (bytes) => createHash("sha256").update(bytes).digest("hex");
const current = async (p, tail = "#zStudy") => {
  const loaded = p.waitForResponse(
    (r) => new URL(r.url()).pathname.endsWith(reportPath) && r.status() === 200,
  );
  await p.goto(addr(tail));
  const reply = await loaded,
    body = await reply.body();
  await p.waitForSelector("#zStudy[data-ready=yes]");
  return JSON.parse(body);
};
async function controls(page) {
  return page.evaluate(async () => {
    const $ = (k) => document.getElementById("zs" + k);
    const change = (name, v) => {
      const node = $(name);
      node.value = String(v);
      if (node.value !== String(v))
        throw Error("Missing option " + name + "=" + v);
      node.dispatchEvent(new Event("change", { bubbles: true }));
    };
    const info = await (await fetch("outputs/zoom-results.json")).json();
    let seen = 0;
    const out = (n, d) =>
      n == null
        ? "—"
        : (n > 0 ? "+" : n < 0 ? "−" : "") +
          Math.abs(n).toLocaleString("en", {
            minimumFractionDigits: d,
            maximumFractionDigits: d,
          });
    const signed = (n) => out(n, n && Math.abs(n) < 0.005 ? 4 : 2);
    const rate = (n) =>
      n === null
        ? "—"
        : n.toLocaleString("en", {
            minimumFractionDigits: 2,
            maximumFractionDigits: 2,
          }) + "%";
    for (let m = 0; m < 2; m++) {
      change("m", m);
      for (const rule of Object.keys(info.tables)) {
        change("rule", rule);
        const entry = info.tables[rule][m];
        for (let scene = -1; scene < 4; scene++) {
          change("scope", scene);
          const rows = scene < 0 ? entry.overall : entry.scenes[scene];
          const frames =
            2 * (scene < 0 ? info.population : info.byScene[scene]).pairs;
          for (let g = 0; g < 5; g++) {
            change("g", g);
            const sum = (r, k) =>
              g < 4 ? r[6 * g + k] : r[k] + r[6 + k] + r[12 + k];
            const total = [0, 1, 2, 3].reduce((n, k) => n + sum(rows[4], k), 0);
            const split = Array.from(
              document.querySelectorAll(".zs-visible b"),
              (node) => node.textContent,
            );
            if (
              split.length !== 4 ||
              split.some(
                (value, k) =>
                  value !== (sum(rows[4], k) / 15).toLocaleString("en"),
              )
            )
              throw Error("Reference split " + [m, rule, scene, g, split]);
            rows.forEach((r, j) => {
              const expected = rate(total ? (100 * sum(r, 0)) / total : null);
              const text = $("b" + j).querySelector(".zs-score").textContent;
              if (text !== expected)
                throw Error("Rate " + [m, rule, scene, g, j, text, expected]);
              seen++;
            });
            const j = [0, 1, 2, 3, 5, 6, 7][(seen / 8) % 7];
            $("b" + j).click();
            const a = rows[4],
              b = rows[j],
              extra = a[26] + a[27] - b[26] - b[27];
            const gain = sum(b, 4) - sum(b, 5);
            if (gain !== sum(a, 0) - sum(b, 0))
              throw Error("Reference difference");
            const expected = total ? signed((100 * gain) / total) + " pp" : "—";
            const found = document.querySelector(
              ".zs-metric .zs-change",
            ).textContent;
            if (expected !== found || String(j) !== $("bench").value)
              throw Error("Delta " + [expected, found, j]);
            const more = document.querySelector(
              ".zs-metric:last-child .zs-lede",
            ).textContent;
            if (more !== signed((100 * extra) / (15 * frames)))
              throw Error("Extras " + [more, extra, frames]);
            if (!document.querySelector(".zs-score"))
              throw Error("Empty chart");
          }
        }
        await new Promise((resolve) => requestAnimationFrame(resolve));
      }
    }
    $("Reset").click();
    if (
      $("m").value !== "0" ||
      $("bench").value !== "2" ||
      $("g").value !== "0" ||
      $("scope").value !== "-1" ||
      $("rule").value !== "native"
    )
      throw Error("Reset");
    return seen;
  });
}
async function sweep(page) {
  let layouts = 0;
  for (const lang of ["en", "ko", "ja"]) {
    await page.selectOption("#demo-menu #locale", lang);
    await page.waitForFunction(
      (k) => document.documentElement.lang === k,
      lang,
    );
    for (const day of [true, false]) {
      if (
        (await page.evaluate(() =>
          document.documentElement.classList.contains("day"),
        )) !== day
      )
        await page.click("#demo-menu #theme");
      for (const w of live
        ? [320, 390, 1101, 1440]
        : [
            320, 340, 375, 390, 414, 480, 560, 635, 700, 768, 844, 900, 990,
            1024, 1100, 1101, 1170, 1260, 1350, 1440, 1600,
          ]) {
        await page.setViewportSize({ width: w, height: w === 844 ? 390 : 864 });
        const issues = await page.evaluate(async () => {
          const result = [];
          const lang = document.documentElement.lang;
          const root = document.getElementById("zStudy");
          for (let i = 0; i < 4; i++) {
            document.getElementById("zstab" + i).click();
            if (i === 3) {
              for (let j = 0; j < 120 && !root.querySelector("#zsMap"); j++)
                await new Promise((r) => setTimeout(r, 20));
            }
            await new Promise((r) => requestAnimationFrame(r));
            const extra = document.documentElement.scrollWidth - innerWidth;
            const text = root.innerText;
            if (extra > 1) result.push(["width", i, extra]);
            if (lang !== "ko" && /[가-힣]/.test(text)) result.push(["ko", i]);
            if (lang !== "ja" && /[ぁ-んァ-ン]/.test(text))
              result.push(["ja", i]);
            if (!root.querySelector("#zstab" + i + "[aria-pressed=true]"))
              result.push(["tab", i]);
            if (i === 3 && !root.querySelector("#zsMap"))
              result.push(["map", i]);
            for (const el of root.querySelectorAll(
              "button,select,.zs-name,.zs-lede,.zs-info,.zs-note,table,td,th,canvas, .zs-mini, .zs-cell, .zs-sum, .zs-key, .zs-time, .zs-stage, .zs-main,.zs-field,.zs-tick,.zs-row",
            )) {
              if (!el.getClientRects().length) continue;
              const box = el.getBoundingClientRect();
              if (
                !box.width ||
                !box.height ||
                box.left < -1 ||
                box.right > innerWidth + 1 ||
                (el.clientWidth && el.scrollWidth > el.clientWidth + 2) ||
                (el.clientHeight && el.scrollHeight > el.clientHeight + 2)
              )
                result.push([
                  i,
                  el.id || el.className || el.tagName,
                  Math.round(box.width),
                  el.scrollWidth - el.clientWidth,
                  el.scrollHeight - el.clientHeight,
                  el.textContent.slice(0, 40),
                ]);
            }
          }
          return result.slice(0, 4);
        });
        assert.deepEqual(issues, [], JSON.stringify([lang, day, w, issues]));
        layouts += 4;
      }
    }
  }
  return layouts;
}

async function examine(page, report) {
  const received = page.waitForResponse((r) =>
    new URL(r.url()).pathname.endsWith(dataPath),
  );
  await page.click("#zstab3");
  await page.click("#zsAudit button");
  const reply = await received;
  const bytes = await reply.body();
  assert.equal(sha(bytes), report.dataSHA256);
  const raw = JSON.parse(bytes);
  await page.waitForSelector("#zsMap");
  assert.match(await page.innerText("#zsAudit .zs-ok"), /80 of 80/);
  assert.equal(raw.rows.length, 1140);
  let views = 0;
  for (let j = 0; j < 4; j++) {
    await page.selectOption("#zsmapScene", String(j));
    const cameras = Array.from(
      new Set(raw.rows.filter((row) => row[0] === j).map((row) => row[1])),
    );
    await page.waitForFunction(
      (n) => document.querySelector("#zscam")?.options.length === n,
      cameras.length,
    );
    const seq = live ? [cameras[0], cameras.at(-1)] : cameras;
    for (const camera of seq) {
      await page.selectOption("#zscam", String(camera));
      await page.waitForSelector("#zsMap");
      const ref = raw.rows.filter((row) => row[0] === j && row[1] === camera);
      const results = await page.evaluate(() =>
        [...document.querySelectorAll(".zs-tick small")].map((v) =>
          v.textContent.split("/").map(Number),
        ),
      );
      assert.equal(results.length, 15);
      assert.deepEqual(
        results.map((r) => r[1]),
        ref.map((row) => row[3].filter((b) => b[3] - b[1] < 48).length),
      );
      for (const [n, d] of results) assert(n >= 0 && n <= d);
      views++;
    }
  }
  await page.click("#zstime14");
  assert.equal(await page.inputValue("#zsinstant"), "14");
  await page.selectOption("#zsg", "4");
  await page.waitForSelector("#zsMap");
  await page.click("#zstime0");
  if (await page.locator("#zspoint option").count()) {
    await page.locator("#zsMap").click({ position: { x: 15, y: 24 } });
    assert(await page.isVisible(".zs-point"));
  }
  return views;
}
async function mapLink(page, loads) {
  // Do not write to (or read from) the system clipboard during testing.
  await page.evaluate(() => {
    Object.defineProperty(navigator, "clipboard", {
      value: {
        writeText: async (text) => {
          window.testLink = text;
        },
      },
      configurable: true,
    });
  });
  await page.click("#zstime14");
  const ids = await page
    .locator("#zspoint option")
    .evaluateAll((o) => o.map((n) => n.value));
  if (ids.length) await page.selectOption("#zspoint", ids.at(-1));
  const focused = ids.length ? Number(ids.at(-1)) + 1 : 0;
  const code = "006-19-15-" + String(focused).padStart(2, "0");
  await page.click("#zsCopyMap");
  const saved = new URL(await page.evaluate(() => window.testLink));
  assert.equal(saved.origin, root.origin);
  assert.equal(saved.searchParams.get("map"), code);
  assert.equal(saved.searchParams.get("band"), "all");
  assert.equal(saved.searchParams.get("detail"), "verify");
  assert.equal(saved.hash, "#zStudy");
  await page.waitForFunction(
    (v) => new URL(location.href).searchParams.get("map") === v,
    code,
  );
  await page.click("#zLink");
  const demo = new URL(await page.evaluate(() => window.testLink));
  assert.equal(demo.hash, "");
  for (const k of ["map", "detail", "band", "view", "input"])
    assert(!demo.searchParams.has(k));
  const received = () => loads.filter((s) => s.endsWith(dataPath)).length;
  const before = received();
  // Changing the query up front ensures a fresh page even with an unchanged fragment.
  assert.equal(saved.searchParams.get("study"), "1");
  const start = loads.length;
  saved.searchParams.set("lang", "ja");
  await page.goto(saved.href);
  await page.waitForSelector("#zsMap");
  await page.waitForFunction(
    () =>
      Math.abs(document.getElementById("zsAudit").getBoundingClientRect().top) <
      90,
  );
  assert.equal(received(), before + 1);
  assert(await page.isHidden("#zStage"));
  assert(await page.isVisible("#zStudy h1"));
  assert(
    !loads
      .slice(start)
      .some(
        (s) =>
          s.includes("/media/") ||
          s.endsWith("zoom-examples.json") ||
          s.endsWith("zoom-weights.json"),
      ),
  );
  for (const [k, v] of [
    ["instant", "14"],
    ["cam", "19"],
    ["mapScene", "3"],
    ["g", "4"],
  ])
    assert.equal(await page.inputValue("#zs" + k), v);
  if (focused)
    assert.equal(Number(await page.inputValue("#zspoint")) + 1, focused);
  else assert.equal(await page.locator("#zspoint").count(), 0);
  await page.click("#zstab0");
  await page.waitForFunction(
    () => !new URL(location.href).searchParams.has("map"),
  );
  for (const wrong of live
    ? ["006-08-15-01"]
    : [
        "000-18-15-01",
        "004-06-15-01",
        "006-11-15-01",
        "006-08-15-01",
        "002-09-16-01",
        "002-03-00-01",
        "001-08-15-01",
        "006-19-15-31",
        "006-19-15-01&map=006-19-15-01",
      ]) {
    await current(page, "&detail=verify&map=" + wrong + "#zStudy");
    await page.waitForSelector("#zsAudit button.zs-primary");
    assert.equal(await page.locator("#zsMap").count(), 0);
  }
  await page.goto(
    addr("&view=local&input=file&detail=verify&map=" + code + "#zStudy"),
  );
  assert(await page.isHidden("#zStudy"));
  await page.waitForFunction(
    () => !new URL(location.href).searchParams.has("map"),
  );
  assert.equal(received(), before + 1);
}
async function failureCheck(browser) {
  const page = await browser.newPage();
  try {
    await page.route("**/outputs/zoom-proposals.json*", (route) =>
      route.fulfill({
        status: 200,
        contentType: "application/json",
        body: '{"rows":[]}',
      }),
    );
    await current(page);
    await page.click("#zstab3");
    await page.click("#zsAudit button");
    await page.waitForFunction(() =>
      document
        .querySelector("#zsAudit .zs-ok")
        ?.textContent.includes("Could not verify"),
    );
    assert.equal(await page.locator("#zsMap").count(), 0);
    await page.unroute("**/outputs/zoom-proposals.json*");
    await page.click("#zsAudit button");
    await page.waitForSelector("#zsMap");
  } finally {
    await page.close();
  }
}
async function main() {
  const browser = kit
    ? await pw.webkit.launch()
    : await pw.chromium.launch({ channel: "chrome" });
  const page = await browser.newPage({
    viewport: { width: 1360, height: 932 },
    colorScheme: "light",
  });
  const errors = [],
    unexpected = [],
    loads = [];
  page.setDefaultTimeout(65000);
  page.on("pageerror", (e) => errors.push(e.message));
  page.on("request", (r) => {
    const u = new URL(r.url());
    if (["data:", "blob:"].includes(u.protocol)) return;
    if (
      r.method() !== "GET" ||
      u.origin !== root.origin ||
      /\.(onnx|wasm|mp4)$/i.test(u.pathname)
    )
      unexpected.push(u.pathname);
    loads.push(u.pathname);
  });
  try {
    const info = await current(page);
    assert.equal(await page.locator(".zs-bars button").count(), 8);
    assert(!loads.some((s) => s.endsWith(dataPath)));
    const checked = live ? 0 : await controls(page);
    assert(!loads.some((s) => s.endsWith(dataPath)));
    if (!live) {
      const [file] = await Promise.all([
        page.waitForEvent("download"),
        page.click("#zsCsv"),
      ]);
      const table = fs
        .readFileSync(await file.path(), "utf8")
        .trim()
        .split("\r\n");
      assert.equal(table.length, 9);
      assert.equal(table[1].split(",")[7], "15");
      assert.equal(
        +table[5].split(",")[8],
        info.tables.native[0].overall[4][0],
      );
      await file.delete();
    }
    const views = await examine(page, info);
    const layouts = await sweep(page);
    assert.equal(loads.filter((s) => s.endsWith(dataPath)).length, 1);
    await mapLink(page, loads);
    await page.click('[data-input="file"]');
    assert(await page.isHidden("#zStudy"));
    assert(await page.isHidden("#zResults"));
    await page.click('[data-input="sample"]');
    await page.waitForSelector("#zStudy[data-ready=yes]");
    assert(await page.isVisible("#zResults"));
    await page.goto(addr("&view=local&input=camera"));
    assert(await page.isHidden("#zResults"));
    const report = await current(
      page,
      "&detector=rf&band=inside&rule=iou70&against=center&set=002&detail=maps#zStudy",
    );
    assert.equal(report.plan, info.plan);
    for (const [k, v] of [
      ["m", 1],
      ["g", 3],
      ["scope", 1],
      ["rule", "iou70"],
      ["bench", 1],
    ])
      assert.equal(await page.inputValue("#zs" + k), String(v));
    assert(await page.isVisible(".zs-gridmap"));
    await page.waitForFunction(
      () =>
        Math.abs(
          document.getElementById("zStudy").getBoundingClientRect().top,
        ) < 100,
    );
    await page.click("#zsReset");
    await page.click("#zStudy .zs-tools a");
    await page.waitForFunction(() => scrollY < 150);
    if (!live) await failureCheck(browser);
    assert.deepEqual(errors, []);
    assert.deepEqual(unexpected, []);
    console.log(
      JSON.stringify({
        browser: browser.version(),
        checked,
        layouts,
        views,
        verified: 80,
      }),
    );
  } finally {
    await browser.close();
  }
}
main().catch((e) => {
  console.error((e.stack || e.message).slice(0, 900));
  process.exitCode = 1;
});
