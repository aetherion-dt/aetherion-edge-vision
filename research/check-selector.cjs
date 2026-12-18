// Browser verification of the learned-versus-motion comparison, shared links and downloads.
"use strict";
const pw = require("playwright-core"),
  assert = require("node:assert/strict"),
  fs = require("node:fs");
const root = new URL(process.argv[2] || "http://127.0.0.1:8787/"),
  live = root.href === "https://aetherion-dt.github.io/aetherion-edge-vision/";
assert(live || /^http:\/\/127\.0\.0\.1:\d+\/$/.test(root.href));
const wk = process.env.ENGINE === "webkit",
  entry = new URL("selector.html?lang=en", root).href;
const ready = "#slStudy[data-ready=yes]",
  record = "/outputs/zoom-proposals.json";
const wait = async (p) => p.waitForSelector(ready);
async function sizes(p) {
  let checks = 0;
  for (const lang of ["ko", "ja", "en"]) {
    await p.selectOption("#demo-menu #locale", lang);
    await p.waitForFunction((k) => document.documentElement.lang === k, lang);
    for (const day of [true, false]) {
      if (
        (await p.evaluate(() =>
          document.documentElement.classList.contains("day"),
        )) !== day
      )
        await p.click("#demo-menu #theme");
      for (const width of live
        ? [320, 390, 844, 1440]
        : [
            320, 340, 360, 375, 389, 390, 414, 480, 520, 545, 600, 680, 715,
            716, 768, 820, 821, 844, 960, 961, 1024, 1100, 1101, 1150, 1270,
            1366, 1490, 1770,
          ]) {
        await p.setViewportSize({ width, height: width === 844 ? 390 : 892 });
        const issues = await p.evaluate(async () => {
          await new Promise((done) =>
            requestAnimationFrame(() => requestAnimationFrame(done)),
          );
          const q = document.getElementById("selector"),
            list = [];
          const text = q.innerText,
            lang = document.documentElement.lang;
          if (document.documentElement.scrollWidth > innerWidth + 1)
            list.push("width");
          if (
            (lang !== "ko" && /[가-힣]/.test(text)) ||
            (lang !== "ja" && /[あ-んア-ン]/.test(text)) ||
            /NaN|undefined|\{\d+\}/.test(text)
          )
            list.push("locale");
          for (const el of q.querySelectorAll(
            "button,select,a,.sl-metrics,.sl-amount,.sl-row,.sl-grid,.sl-detail,.sl-pager,.sl-reason,.sl-detailtable,.sl-settings,.sl-plothead,.sl-context,td,th,.sl-tip,.sl-cell b,.sl-cell,.sl-legend,.sl-fold-btn,.sl-visual",
          )) {
            const r = el.getBoundingClientRect();
            if (!el.getClientRects().length || r.width < 2 || r.height < 2)
              continue;
            if (el.tagName === "SELECT" && r.height < 41)
              list.push(["short select", el.id, Math.floor(r.height)]);
            if (
              r.left < -1 ||
              r.right > innerWidth + 1 ||
              (el.clientWidth && el.scrollWidth > el.clientWidth + 2) ||
              (el.clientHeight && el.scrollHeight > el.clientHeight + 2)
            )
              list.push([
                el.id || el.tagName,
                Math.round(r.width),
                el.scrollWidth - el.clientWidth,
                el.scrollHeight - el.clientHeight,
                el.textContent.slice(0, 19),
              ]);
          }
          return list.slice(0, 3);
        });
        assert.deepEqual(
          issues,
          [],
          JSON.stringify([width, lang, day, issues]),
        );
        checks++;
      }
    }
  }
  return checks;
}
async function totals(page, summary) {
  let checks = 0;
  for (let m = 0; m < 2; m++) {
    await page.selectOption("#slModel", String(m));
    await wait(page);
    for (const f of [0, 1, 2, 3, -1]) {
      await page.selectOption("#slFold", String(f));
      await wait(page);
      const values = await page.evaluate(() => {
        const num = (s) =>
          Number(s.replaceAll(",", "").replace("−", "-").split(" / ")[0]);
        return {
          rows: [...document.querySelectorAll(".sl-table tbody tr")].map(
            (tr) => [
              tr.dataset.key,
              ...[...tr.querySelectorAll("td")].map((td) => num(td.innerText)),
            ],
          ),
          windows: [...document.querySelectorAll(".sl-matrix")].map((a) => [
            a.dataset.method,
            ...Array.from(a.querySelectorAll("b"), (b) => num(b.innerText)),
          ]),
          reasons: [...document.querySelectorAll(".sl-reason b")].map((el) =>
            num(el.innerText),
          ),
          coverage: document.querySelector(".sl-coverage").textContent,
          bands: Array.from(
            document.querySelectorAll(".sl-band-value b"),
            (e) => num(e.textContent),
          ),
          net: num(document.querySelector("#slNet b").textContent),
          extra: num(document.querySelector("#slExtra b").textContent),
        };
      });
      const row = summary.models[m],
        ds = f < 0 ? row.overall : row.scenes[f],
        full = ds.outcomes.full,
        res = ds.outcomes.residual;
      assert(
        values.coverage.includes(
          ((100 * full[0]) / (15 * ds.refs[0])).toFixed(2) + "%",
        ),
      );
      assert(
        values.coverage.includes(
          (ds.refs[0] - full[0] / 15).toLocaleString("en"),
        ),
      );
      const netByHeight = [0, 6, 12].map((k) => (full[k] - res[k]) / 15);
      assert.deepEqual(values.bands, [
        ...netByHeight,
        netByHeight.reduce((x, y) => x + y, 0),
      ]);
      assert.deepEqual(values.reasons, ds.missed.full);
      assert.equal(values.windows.length, 3);
      for (const [k, ...counts] of values.windows) {
        assert.deepEqual(counts, ds.windows[k]);
        checks += counts.length;
      }
      assert.equal(values.net, (full[0] - res[0]) / 15);
      assert(
        Math.abs(
          values.extra -
            (100 * (full[18] + full[19] - res[18] - res[19])) /
              (15 * ds.images),
        ) <= 0.00501,
      );
      for (const [key, ...vals] of values.rows) {
        const item = ds.outcomes[key];
        const ref = [
          item[0] / 15,
          item[6] / 15,
          item[12] / 15,
          (item[18] + item[19]) / 15,
          ds.same[key],
        ];
        for (const [j, v] of vals.entries()) {
          if (ref[j] == null) assert(Number.isNaN(v));
          else assert(Math.abs(ref[j] - v) <= 0.00501);
          checks++;
        }
      }
    }
  }
  return checks;
}
async function liveExamples(p) {
  let cameras = 0,
    points = 0;
  for (let m = 0; m < 2; m++) {
    await p.selectOption("#slModel", String(m));
    await wait(p);
    const keys = await p
      .locator("#slCam option")
      .evaluateAll((o) => o.map((e) => e.value));
    assert.equal(keys.length, 76);
    for (const key of live ? [keys[0], keys.at(-1)] : keys) {
      await p.selectOption("#slCam", key);
      await wait(p);
      assert.equal(await p.inputValue("#slCam"), key);
      const moments = await p
        .locator("#slMoment option")
        .evaluateAll((x) => x.map((v) => v.value));
      assert.equal(moments.length, 15);
      assert.equal(+moments.at(-1) - Number(moments[0]), 14);
      cameras++;
    }
    for (const i of [1, 2, 3, 4, 5, 6, 0]) {
      await p.selectOption("#slFilter", String(i));
      await p.waitForFunction(
        () =>
          document.getElementById("slExample").getAttribute("aria-busy") ===
          "false",
      );
      if (!(await p.isVisible("#slCam"))) {
        assert.equal(await p.locator("#slDiagram").count(), 0);
        continue;
      }
      await wait(p);
      if (i === 6) assert.equal(await p.locator("#slBox").count(), 0);
      else if (i !== 0) assert(await p.isVisible("#slBox"));
    }
    await p.selectOption("#slFilter", "1");
    if (!(await p.isVisible("#slCam"))) await p.selectOption("#slFilter", "0");
    await wait(p);
    await p.click("#slNext");
    await wait(p);
    await p.click("#slPrev");
    await wait(p);
    const selected = await p.evaluate(() => {
      const values = [];
      for (let i = 0; i < 15; i++) {
        document.getElementById("slSlot" + i).click();
        const text = document.querySelector(
          ".sl-detailtable b:nth-last-child(2)",
        ).textContent;
        values.push(text.split(" / ").map(Number));
      }
      return values;
    });
    assert.equal(selected.length, 15);
    for (const [a, b] of selected) assert(0 <= a && a <= b);
    points += selected.length;
    await p.click("#slClear");
  }
  return { cameras, points };
}
async function proveLink(p) {
  await p.evaluate(() =>
    Object.defineProperty(navigator, "clipboard", {
      value: {
        writeText: async (value) => {
          window.testCopy = value;
        },
      },
      configurable: true,
    }),
  );
  await p.click("#slSide1");
  await p.click("#slSlot6");
  if (await p.isVisible("#slLens")) await p.click("#slLens");
  const read = async () =>
    p.evaluate(() =>
      ["#slCam", "#slMoment", "#slBox", "#slFilter"]
        .map((q) => document.querySelector(q)?.value)
        .concat(
          document.querySelector(".sl-detailtable").innerText,
          document.querySelector("#slSide1").getAttribute("aria-pressed"),
          document.querySelector("#slLens")?.getAttribute("aria-pressed"),
        ),
    );
  const before = await read();
  await p.click("#slLink");
  const dest = new URL(await p.evaluate(() => window.testCopy));
  assert.equal(dest.origin, root.origin);
  assert.equal(dest.searchParams.get("render"), "B");
  assert.equal(dest.searchParams.get("region"), "07");
  assert(dest.searchParams.has("moment"));
  await p.goto(entry + "&detector=yolo");
  await wait(p);
  await p.goto(dest.href);
  await wait(p);
  assert.deepEqual(await read(), before);
  assert.equal(await p.getAttribute("#slSlot6", "aria-pressed"), "true");
  const map = new URL(await p.locator("#slLinkMap").evaluate((a) => a.href));
  assert.equal(map.hash, "#zStudy");
  assert(
    map.searchParams
      .get("map")
      .startsWith(dest.searchParams.get("moment") + "-"),
  );
  await p.click("#slLinkMap");
  await p.waitForSelector("#zsMap");
  const [pair, camera, frame, point] = map.searchParams
    .get("map")
    .split("-")
    .map(Number);
  for (const [k, v] of [
    ["mapScene", pair / 2],
    ["cam", camera],
    ["instant", frame - 1],
  ])
    assert.equal(await p.inputValue("#zs" + k), String(v));
  if (point) assert.equal(await p.inputValue("#zspoint"), String(point - 1));
  await p.goBack();
  await wait(p);
  assert.deepEqual(await read(), before);
}
async function failures(browser) {
  for (const file of [record, "/outputs/zoom-selector.json"]) {
    const p = await browser.newPage();
    try {
      const url = "**" + file + "*";
      await p.route(url, (r) =>
        r.fulfill({ status: 200, contentType: "application/json", body: "{}" }),
      );
      await p.goto(entry);
      const action = file === record ? "#slRetry" : "#slReload";
      await p.waitForSelector(action);
      assert.equal(await p.locator("#slDiagram").count(), 0);
      await p.unroute(url);
      await p.click(action);
      await wait(p);
    } finally {
      await p.close();
    }
  }
}
async function main() {
  const browser = await (wk
    ? pw.webkit.launch()
    : pw.chromium.launch({ channel: "chrome" }));
  try {
    const p = await browser.newPage({
      viewport: { width: 1420, height: 876 },
      colorScheme: "light",
    });
    p.setDefaultTimeout(24000);
    const bad = [],
      errs = [];
    p.on("pageerror", (e) => errs.push(e.message));
    p.on("request", (r) => {
      const u = new URL(r.url());
      if (u.protocol === "data:" || u.protocol === "blob:") return;
      if (
        u.origin !== root.origin ||
        r.method() !== "GET" ||
        /\.(mp4|webm|webp|onnx|wasm)$/i.test(u.pathname)
      )
        bad.push(u.pathname);
    });
    const captured = p.waitForResponse((r) =>
      new URL(r.url()).pathname.endsWith("/outputs/zoom-selector.json"),
    );
    await p.goto(entry);
    await wait(p);
    const data = await (await captured).json();
    await p.waitForSelector("#demo-menu #locale");
    const cells = await totals(p, data);
    if (!live) {
      const [csv] = await Promise.all([
        p.waitForEvent("download"),
        p.click("#slDownload"),
      ]);
      const table = fs
        .readFileSync(await csv.path(), "utf8")
        .trim()
        .split("\r\n")
        .map((v) => v.split(","));
      assert.equal(table.length, 8);
      assert.equal(+table.at(-1)[7], data.models[1].overall.outcomes.full[0]);
      assert(table.every((r) => r.length === table[0].length));
      await csv.delete();
    }
    const inspection = await liveExamples(p);
    await proveLink(p);
    const layouts = await sizes(p);
    await p.goto(entry + "&detector=yolo&filter=loss&moment=#slStudy");
    await wait(p);
    assert.equal(await p.locator("#slDiagram").count(), 0);
    await p.click("#slAlternate");
    await wait(p);
    assert.equal(await p.inputValue("#slFilter"), "3");
    assert.equal(await p.inputValue("#slModel"), "1");
    assert(await p.isVisible("#slBox"));
    await p.goto(entry + "&detector=yolo&filter=loss");
    await wait(p);
    await p.click("#slShowAll");
    await wait(p);
    assert.equal(await p.inputValue("#slFilter"), "0");
    assert(await p.isVisible("#slDiagram"));
    if (!live) await failures(browser);
    assert.deepEqual(bad, []);
    assert.deepEqual(errs, []);
    console.log(
      JSON.stringify({
        version: browser.version(),
        layouts,
        cells,
        ...inspection,
        remoteRequests: bad.length,
        roundTrip: true,
      }),
    );
  } finally {
    await browser.close();
  }
}
main().catch((e) => {
  console.error(e.stack?.slice(0, 780));
  process.exitCode = 1;
});
