// Mobile and desktop lab checks. Only the bundled study may be used in bulk.
"use strict";
const assert = require("node:assert/strict");
const pw = require("playwright-core");
const data = require("../outputs/indoor-windows.json");
const site = new URL(process.argv[2] || "http://127.0.0.1:8787/");
const local = /^http:\/\/127\.0\.0\.1:\d+\/$/.test(site.href);
assert(
  local ||
    site.href === "https://aetherion-dt.github.io/aetherion-edge-vision/",
);
const wk = process.env.ENGINE === "webkit";
const url = (arg = "") =>
  new URL("plume.html?view=indoor&lang=ko" + arg, site).href;
const tally = { conditions: 0, rows: 0, panels: 0, layouts: 0, workers: 0 };
const errors = [];
const inspect = async (p) => {
  const bad = await p.evaluate(() => {
    const nodes = document.querySelectorAll(
      "#inWindow :is(.iwLine,.iwTrack,.iwNumbers,.iwPairRow,button,select,a,summary,svg,.iwScale,section,span,small,h3,h2,label),#inLab .inNav a",
    );
    const bad = [];
    if (document.documentElement.scrollWidth > innerWidth + 1)
      bad.push("document");
    for (const el of nodes) {
      const b = el.getBoundingClientRect();
      if (!(b.width && b.height)) continue;
      if (el.classList.contains("iwTrack")) {
        const target = b;
        const number = el.nextElementSibling.getBoundingClientRect();
        for (const t of el.querySelectorAll("em,u")) {
          const m = t.getBoundingClientRect();
          if (
            m.left < target.left ||
            m.right > target.right ||
            m.top < target.top ||
            m.bottom > target.bottom ||
            (m.right > number.left && m.top < number.bottom)
          )
            bad.push(["marker outside row or on score", m.x, m.y]);
        }
      }
      if (
        b.left < -1 ||
        b.right > innerWidth + 1 ||
        (el.clientWidth &&
          el.scrollWidth > el.clientWidth + 2 &&
          el.nodeName !== "SELECT") ||
        (el.clientHeight && el.scrollHeight > el.clientHeight + 2)
      )
        bad.push([
          el.id || el.nodeName,
          String(el.className).slice(0, 34),
          b.left,
          b.right,
          el.clientWidth,
          el.scrollWidth,
          el.scrollHeight,
          el.clientHeight,
        ]);
    }
    return bad.slice(0, 5);
  });
  assert.deepEqual(
    bad,
    [],
    JSON.stringify(p.viewportSize()) + " " + JSON.stringify(bad),
  );
  tally.layouts++;
};
async function open(p, arg = "", ok = true) {
  await p.goto(url(arg), { waitUntil: "domcontentloaded" });
  await p.waitForSelector("#inWindow[data-ready]", { state: "attached" });
  assert.equal(await p.getAttribute("#inWindow", "data-ready"), String(ok));
  await p.waitForSelector("#inPlay:not(:disabled)");
  await p.evaluate(() => document.fonts.ready);
}
const el = (p, id) => p.locator("#iw" + id);
async function states(p) {
  const counts = await p.evaluate(() => {
    const id = (k) => document.getElementById("iw" + k);
    const set = (k, v) => {
      id(k).value = v;
      id(k).dispatchEvent(new Event("change", { bubbles: true }));
    };
    const tap = (k, v) =>
      id(k)
        .querySelector('button[data-v="' + v + '"]')
        .click();
    const values = [];
    for (const omit of [false, true]) {
      if (id("Omit").checked !== omit) id("Omit").click();
      for (const pos of ["first", "middle", "last"]) {
        for (const len of ["12", "24", "35", "whole"]) {
          if (len === "whole" && pos !== "first") continue;
          tap("Lengths", len);
          if (len !== "whole") tap("Anchors", pos);
          if (
            [...id("Anchors").children].some(
              (e) => e.disabled !== (len === "whole"),
            )
          )
            throw Error("Invalid position toggle");
          for (const precision of ["exact", "hundredth", "cut"]) {
            set("Precision", precision);
            const key = (len === "whole" ? len : pos + len) + "." + precision;
            const measures = [];
            for (const e of id("Plot").querySelectorAll("button")) {
              e.click();
              const rows = [
                ...id("PairTable").querySelectorAll('[role="img"]'),
              ];
              const tallies = rows.map((r) =>
                [...r.querySelectorAll("span")].map((v) =>
                  Number(v.textContent),
                ),
              );
              const text = e.querySelector("strong").textContent;
              measures.push({ mode: e.dataset.mode, tallies, text });
              if (e.getAttribute("aria-pressed") !== "true")
                throw Error("Unmarked input");
            }
            values.push({ key, omit, measures });
          }
        }
      }
    }
    return values;
  });
  assert.equal(counts.length, 60);
  for (const { key, omit, measures } of counts) {
    const expected = data.conditions[key];
    assert.equal(measures.length, 4);
    for (const { mode, tallies, text } of measures) {
      const days = expected.ranks[mode][omit ? "omitBlank" : "all"].days;
      assert.deepEqual(tallies, days);
      const mean = days.reduce(
        (v, [win, tie, loss]) => v + (win + 0.5 * tie) / (win + tie + loss) / 2,
        0,
      );
      assert.equal(text, (100 * mean).toFixed(1) + "%");
      tally.rows++;
    }
    tally.conditions++;
  }
  await el(p, "Reset").click();
  assert.equal(await el(p, "From").textContent(), "68.3%");
  assert.equal(await el(p, "To").textContent(), "88.3%");
  assert.equal(await el(p, "Trace").inputValue(), "R22");
  await el(p, "Trace").selectOption("R28");
  assert.equal(await el(p, "Flame").textContent(), "0.0095");
  await el(p, "Weak").click();
  assert.equal(await el(p, "From").textContent(), "75.0%");
  assert.equal(await el(p, "Smoke").textContent(), "0.0000");
  assert.equal(await el(p, "Flame").textContent(), "0.0000");
  assert.match(await el(p, "Why").textContent(), /30쌍/);
  assert.deepEqual(
    await p
      .locator('#iwPairTable [role="img"]')
      .last()
      .locator("span")
      .allTextContents(),
    ["0", "30", "0"],
  );
  await el(p, "Weak").click();
  assert.equal(await el(p, "Flame").textContent(), "0.0095");
  await el(p, "Trace").selectOption("R23");
  await p.locator('#iwAnchors button[data-v="middle"]').click();
  await p.locator('#iwLengths button[data-v="12"]').click();
  await el(p, "Precision").selectOption("hundredth");
  await p.locator('#iwPlot [data-mode="C"]').click();
  await el(p, "Omit").check();
  await p.waitForTimeout(450);
  const u = new URL(p.url());
  for (const [k, v] of Object.entries({
    window: "middle12",
    precision: "hundredth",
    rank: "C",
    sample: "R23",
    empty: "0",
  }))
    assert.equal(u.searchParams.get(k), v);
  assert(!u.searchParams.has("unrelated"));
  await p.reload({ waitUntil: "domcontentloaded" });
  await p.waitForSelector('#inWindow[data-ready="true"]');
  assert.equal(await el(p, "Trace").inputValue(), "R23");
  assert.equal(await el(p, "Precision").inputValue(), "hundredth");
  assert(await el(p, "Omit").isChecked());
  assert.equal(
    await p.getAttribute('#iwPlot [aria-pressed="true"]', "data-mode"),
    "C",
  );
  await el(p, "Source").click();
  await p.waitForFunction(() => location.hash === "#inLog");
  assert.equal(
    await p.inputValue("#inSlot"),
    String(data.bounds.middle12[22][0]),
  );
  assert.match(await p.innerText("#inRecordTitle"), /R23/);
  await el(p, "Reset").click();
}
async function labels(p) {
  await p.locator("#iwControls summary").click();
  await p.locator("#iwControls[open]").waitFor();
  // Cancel synchronously. A racing worker may never overwrite a later run.
  await p.evaluate(() => {
    const b = document.getElementById("iwRun");
    b.click();
    b.click();
  });
  assert.equal(await el(p, "State").textContent(), "");
  for (const span of ["whole", "first35"]) {
    await p.locator('#iwGroups [data-v="' + span + '"]').click();
    for (const metric of Object.keys(data.diagnostic[span])) {
      await el(p, "Test").selectOption(metric);
      const text = await el(p, "Tail").innerText();
      assert.equal(
        text
          .replaceAll(",", "")
          .match(/\d+/g)
          .map(Number)
          .filter((v) => v !== 2310).length,
        data.diagnostic[span][metric].atLeast === 2310 ? 0 : 1,
      );
      assert(
        text.includes(
          data.diagnostic[span][metric].atLeast.toLocaleString("ko"),
        ),
      );
      tally.panels++;
    }
    await el(p, "Run").click();
    await p.waitForFunction(
      () =>
        document.getElementById("iwState").textContent.includes("일치합니다"),
      null,
      { timeout: 24000 },
    );
    tally.workers++;
  }
  await el(p, "Test").selectOption("delta");
  assert.match(await el(p, "Tail").textContent(), /275/);
}
async function screens(p) {
  for (const lang of ["ko", "en", "ja"]) {
    await p.setViewportSize({ width: 1280, height: 850 });
    await p.selectOption("#demo-menu #locale", lang);
    await p.waitForFunction((l) => document.documentElement.lang === l, lang);
    await p.waitForTimeout(135);
    assert.match(
      await p.getAttribute("#iwGuide", "href"),
      new RegExp(
        "indoor-windows" + (lang === "en" ? "" : "\\." + lang) + "\\.md$",
      ),
    );
    if (lang !== "ko") assert(!/[가-힣]/.test(await p.innerText("#inWindow")));
    for (const d of [0, 1]) {
      if (d || lang !== "ko") await p.click("#demo-menu #theme");
      for (const [width, height] of [
        [320, 568],
        [360, 760],
        [390, 844],
        [667, 375],
        [844, 390],
        [768, 1024],
        [815, 920],
        [1024, 690],
        [1121, 840],
        [1280, 800],
        [1600, 900],
      ]) {
        await p.setViewportSize({ width, height });
        await p.waitForTimeout(85);
        await inspect(p);
      }
    }
  }
  await p.setViewportSize({ width: 360, height: 790 });
  await el(p, "Quick").click();
  await p.waitForFunction(() => location.hash === "#iwChart");
  await p.waitForTimeout(480);
  let rect = await el(p, "Chart").boundingBox();
  assert(rect.y >= 0 && rect.y < 172, JSON.stringify(rect));
  await el(p, "Return").click();
  await p.waitForFunction(() => location.hash === "#inWindow");
  await p.setViewportSize({ width: 1420, height: 910 });
}
async function denial(p) {
  const damage = (route) =>
    route.fulfill({ body: "{}", contentType: "application/json" });
  await p.route("**/outputs/indoor-windows.json", damage);
  await open(p, "#inWindow", false);
  assert(!(await el(p, "Run").count()));
  await p.waitForSelector("#inQuickRun:not(:disabled)");
  await p.unroute("**/outputs/indoor-windows.json", damage);
  await open(
    p,
    "&sample=outside&window=last99&precision=wrong&rank=__proto__&test=oops&shuffle=1#iwControls",
  );
  assert.equal(await el(p, "Trace").inputValue(), "R22");
  assert.equal(await el(p, "Precision").inputValue(), "exact");
  assert.equal(await el(p, "Test").inputValue(), "delta");
  assert.equal(
    await p.getAttribute('#iwLengths [aria-pressed="true"]', "data-v"),
    "35",
  );
  assert.equal(
    await p.getAttribute('#iwPlot [aria-pressed="true"]', "data-mode"),
    "C+S",
  );
  await p.route("**/indoor-window-worker.js", (route) =>
    route.fulfill({
      body: "self.onmessage=()=>self.postMessage({hist:{}})",
      contentType: "text/javascript",
    }),
  );
  await el(p, "Run").click();
  await p.waitForFunction(() =>
    document.getElementById("iwState").textContent.includes("검증할 수"),
  );
  assert.match(await el(p, "Saved").textContent(), /분포/);
}
(async () => {
  const b = wk
    ? await pw.webkit.launch()
    : await pw.chromium.launch({ channel: "chrome" });
  try {
    const p = await b.newPage({
      viewport: { width: 1400, height: 900 },
      colorScheme: "light",
      reducedMotion: "reduce",
      serviceWorkers: "block",
    });
    p.on("pageerror", (e) => errors.push(e.message));
    p.on("request", (r) => {
      const u = new URL(r.url());
      if (
        !["blob:", "data:"].includes(u.protocol) &&
        (u.origin !== site.origin || r.method() !== "GET")
      )
        errors.push("Unexpected request " + u.host);
    });
    p.setDefaultTimeout(11000);
    await open(p, "&unrelated=1#inWindow");
    await inspect(p);
    if (local) await states(p);
    await labels(p);
    if (local) {
      await screens(p);
      await denial(p);
    }
    assert.deepEqual(errors, []);
    console.log(b.version(), JSON.stringify(tally));
  } finally {
    await b.close();
  }
})().catch((e) => {
  console.error(e);
  process.exitCode = 1;
});
