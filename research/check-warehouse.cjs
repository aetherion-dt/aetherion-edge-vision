// The default path exercises the saved results and the in-browser re-count.
// Set WAREHOUSE_AI=1 to run each available graph on all six pairs explicitly.
"use strict";
const assert = require("node:assert/strict");
const pw = require("playwright-core");
const H = require("../warehouse-core.js");
const root = new URL(process.argv[2] || "http://127.0.0.1:8787/");
const remote =
  root.href === "https://vision.atrn.ai/";
assert(remote || /^http:\/\/127\.0\.0\.1:\d+\/$/.test(root.href));
const useKit = process.env.ENGINE === "webkit",
  computers = process.env.WAREHOUSE_AI === "1";
const sizes = [
  320, 350, 375, 390, 480, 576, 640, 768, 815, 816, 856, 935, 1024, 1100, 1101,
  1159, 1180, 1280, 1366, 1440, 1712,
];
const pageURL = new URL("warehouse.html?lang=en", root);
const waitForFrame = (p) =>
  p.waitForFunction(
    () =>
      document.querySelector("#whCounts")?.children.length === 4 &&
      document.getElementById("whCover").hidden &&
      !document.getElementById("whMessage").textContent,
  );
const values = (p) =>
  p
    .locator("#whCounts b")
    .allTextContents()
    .then((a) => a.map(Number));
async function scenes(p, report) {
  for (const [camera, frame] of report.examples.map((r) => r.slice(0, 2))) {
    await p.click('[data-cam="' + camera + '"]');
    await waitForFrame(p);
    await p.click('[data-frame="' + frame + '"]');
    await waitForFrame(p);
    const expected = report.examples.find(
      (r) => r[0] === camera && r[1] === frame,
    );
    for (let m = 0; m < 4; m++) {
      await p.selectOption("#whModel", String(m));
      const info = H.single(expected, m);
      assert.deepEqual(await values(p), info.totals.slice(0, 4));
      assert.equal(
        await p.locator("#whTarget option").count(),
        expected[2].length,
      );
      await p.selectOption("#whTarget", "0");
      await p.click("#whPrev");
      assert.equal(
        await p.inputValue("#whTarget"),
        String(expected[2].length - 1),
      );
      await p.click("#whNext");
      assert.equal(await p.inputValue("#whTarget"), "0");
      if (!(await p.isDisabled("#whChanged"))) {
        await p.click("#whChanged");
        assert(
          [1, 2].includes(info.states[Number(await p.inputValue("#whTarget"))]),
        );
      }
      assert.equal(await p.innerText("#whSource"), "Precomputed");
    }
  }
}
async function layouts(p) {
  let n = 0;
  for (const lang of ["en", "ko", "ja"]) {
    await p.selectOption("#demo-menu #locale", lang);
    await p.waitForFunction((l) => document.documentElement.lang === l, lang);
    for (const day of [0, 1]) {
      for (const width of sizes) {
        await p.setViewportSize({ width, height: 813 });
        const issues = await p.evaluate(() => {
          const checked = document.querySelectorAll(
            "#warehouse :is(button,p,span,h1,h2,h3,option,b,strong,a,select,canvas,div)",
          );
          const bad = [];
          if (document.documentElement.scrollWidth > innerWidth + 1)
            bad.push("document");
          for (const el of checked) {
            const r = el.getBoundingClientRect();
            if (!r.width || !r.height) continue;
            if (
              r.left < -1 ||
              r.right > innerWidth + 1 ||
              // The 2 px divider carries a wider circular handle.
              (el.id !== "whWipe" &&
                el.clientWidth &&
                el.scrollWidth > el.clientWidth + 3 &&
                !["SELECT", "CANVAS"].includes(el.tagName) &&
                !el.classList.contains("wh-screen"))
            )
              bad.push([
                el.tagName,
                el.id || el.className,
                Math.round(r.left),
                Math.round(r.right),
                el.scrollWidth,
                el.clientWidth,
                el.textContent.slice(0, 28),
              ]);
          }
          if (
            document.documentElement.lang !== "ko" &&
            /[가-힣]/.test(document.querySelector("main").innerText)
          )
            bad.push("unexpected Korean body copy");
          return bad;
        });
        assert.deepEqual(
          issues,
          [],
          lang + "/" + width + " " + JSON.stringify(issues.slice(0, 3)),
        );
        n++;
      }
      await p.click("#demo-menu #theme");
    }
  }
  await p.selectOption("#demo-menu #locale", "en");
  await p.setViewportSize({ width: 1380, height: 916 });
  return n;
}
async function gestures(p) {
  const read = () =>
    p.evaluate(() => document.getElementById("whSlider").value);
  await p.focus("#whSlider");
  await p.keyboard.press("End");
  assert.equal(await read(), "100");
  await p.keyboard.press("Home");
  assert.equal(await read(), "0");
  const b = await p.locator("#whScreen").boundingBox();
  await p.mouse.move(b.x + 5, b.y + b.height * 0.33);
  await p.mouse.down();
  await p.mouse.move(b.x + b.width * 0.7, b.y + b.height * 0.35, { steps: 8 });
  await p.mouse.up();
  assert(Math.abs(Number(await read()) - 70) <= 1);
  for (const layer of ["clean", "ref", "change", "hits"]) {
    await p.click('[data-layer="' + layer + '"]');
    await p.waitForFunction(
      (l) => new URL(location.href).searchParams.get("layer") === l,
      layer,
    );
  }
  const place = () =>
    p.evaluate(() =>
      ["whCounts", "whFrame", "whStudy"].map((id) =>
        Math.round(
          document.getElementById(id).getBoundingClientRect().top + scrollY,
        ),
      ),
    );
  const before = await place();
  await p.click("#whPlay");
  await p.waitForFunction(
    () => document.getElementById("whFilm").currentTime > 0.35,
  );
  assert.deepEqual(await place(), before);
  assert(await p.evaluate(() => document.getElementById("whCounts").inert));
  assert(await p.isDisabled("#whRun"));
  await p.click('[data-cam="3"]');
  await waitForFrame(p);
  assert(await p.evaluate(() => document.getElementById("whFilm").paused));
  await p.click("#whPlay");
  await p.waitForFunction(
    () => document.getElementById("whFilm").currentTime > 0.2,
  );
  await p.click("#whPlay");
  await waitForFrame(p);
  assert(!(await p.evaluate(() => document.getElementById("whCounts").inert)));
}
async function cutoffs(p, report) {
  const example = report.examples.find((x) => x[0] === 16 && x[1] === 225);
  assert.match(await p.innerText("#whProb0"), /0\.206.+0\.864/);
  assert.match(await p.innerText("#whProb1"), /0\.500.+0\.847/);
  for (const value of [15, 25, 35, 51, 65, 0]) {
    await p.selectOption("#whCut", String(value));
    for (let m = 0; m < 4; m++) {
      const target = H.single(
        example,
        m,
        value ? { score: value * 10000 } : {},
      );
      const [a, l, r] = target.totals;
      const button = p.locator("#whRows button").nth(m);
      const actual = await button.evaluate((el) =>
        Array.from(el.children, (x) => x.textContent)
          .slice(1, 4)
          .map(Number),
      );
      assert.deepEqual(actual, [a + l, a + r, a]);
      await button.click();
      assert.equal(await p.inputValue("#whModel"), String(m));
      assert.deepEqual(await values(p), target.totals.slice(0, 4));
    }
  }
  await p.selectOption("#whModel", "0");
  assert.equal(await p.innerText("#whStatus0"), "Below cutoff");
  await p.selectOption("#whCut", "15");
  assert.equal(await p.innerText("#whStatus0"), "Matched");
  await p.selectOption("#whCut", "0");
  await p.evaluate(() => {
    const slider = document.getElementById("whSlider");
    for (let i = 0; i < 150; i++) {
      slider.value = i % 100;
      slider.dispatchEvent(new Event("input"));
    }
  });
  await p.waitForFunction(
    () => new URL(location.href).searchParams.get("split") === "49",
  );
}
async function chart(p, report) {
  for (const name of Object.keys(report.filters)) {
    await p.selectOption("#wsTest", name);
    for (let m = 0; m < 4; m++) {
      await p.locator("#wsLines button").nth(m).click();
      const actual = await p.locator("#wsBreakdown b").allTextContents();
      const ref = report.summary[name][m];
      assert.deepEqual(
        actual.map((v) => Number(v.replaceAll(",", ""))),
        ref.all.slice(0, 4),
      );
      assert(
        (await p.innerText("#wsEqual")).includes(
          ref.equal.changed + " / " + ref.equal.positive,
        ),
      );
    }
  }
  await p.selectOption("#wsTest", "native");
  await p.locator("#wsLines button").nth(2).click();
  for (const subset of ["low", "mid", "high", "interior"]) {
    await p.selectOption("#wsGroup", subset);
    const cards = await p
      .locator("#wsCells button")
      .evaluateAll((list) => list.map((v) => v.lastChild.textContent));
    const i = ["low", "mid", "high", "interior"].indexOf(subset);
    const ref = report.summary.native[2].subsets;
    assert.deepEqual(
      cards.map((v) => v.replaceAll(",", "")),
      ref.map((row) => row[i][0] + " / " + row[i].reduce((x, y) => x + y, 0)),
    );
  }
  await p.selectOption("#wsGroup", "low");
  assert((await p.innerText("#wsAB")).includes("<0.1%"));
  await p.locator("#wsCells button").nth(1).click();
  assert.equal(await p.inputValue("#wsPoint"), "C01");
  await p.waitForFunction(
    () => new URL(location.href).searchParams.get("viewpoint") === "C01",
  );
  await p.reload();
  await waitForFrame(p);
  assert.equal(await p.inputValue("#wsGroup"), "low");
  assert.equal(await p.inputValue("#wsPoint"), "C01");
  await p.click("#wsAll");
  assert.equal(await p.inputValue("#wsPoint"), "all");
  await p.click("#wsVerify");
  await p.waitForFunction(() => !document.getElementById("wsVerify").disabled);
  assert.match(await p.innerText("#wsStatus"), /All 44 results agree/);
}

async function infer(p, report) {
  const withRT = await p.locator("meta[name=edge-study]").count();
  const runs = remote ? [[16, 225]] : report.examples.map((r) => r.slice(0, 2));
  let forwards = 0;
  const deltas = [];
  for (const [c, f] of runs) {
    await p.click('[data-cam="' + c + '"]');
    await waitForFrame(p);
    await p.click('[data-frame="' + f + '"]');
    await waitForFrame(p);
    const row = report.examples.find((r) => r[0] === c && r[1] === f);
    for (const device of !useKit && c === 16 && f === 225
      ? ["cpu", "gpu"]
      : ["cpu"]) {
      await p.selectOption("#whDevice", device);
      for (let m = 0; m < (withRT ? 4 : 3); m++) {
        await p.selectOption("#whModel", String(m));
        await p.click("#whRun");
        await p.waitForFunction(
          () => document.getElementById("whRun").textContent !== "Cancel",
          null,
          { timeout: 160000 },
        );
        assert.equal(
          await p.innerText("#whSource"),
          "In this browser",
          await p.innerText("#whProgress"),
        );
        const actual = await values(p),
          expected = H.single(row, m).totals.slice(0, 4);
        if (actual.join() !== expected.join())
          deltas.push({ c, f, m, device, actual, expected });
        assert.match(await p.innerText("#whDetails"), /WASM/);
        forwards += 2;
        await p.click("#whReset");
        assert.deepEqual(await values(p), expected);
      }
    }
  }
  await p.selectOption("#whModel", "0");
  await p.click("#whRun");
  await p.click('[data-cam="3"]');
  await waitForFrame(p);
  assert.equal(await p.innerText("#whSource"), "Precomputed");
  assert(await p.isHidden("#whDetails"));
  return { forwards, deltas };
}
async function test() {
  const browser = await (useKit
    ? pw.webkit.launch()
    : pw.chromium.launch({ channel: "chrome" }));
  const errors = [],
    outside = [],
    sources = new Set();
  try {
    const p = await browser.newPage({ viewport: { width: 1408, height: 940 } });
    p.setDefaultTimeout(22000);
    p.on("request", (r) => {
      const u = new URL(r.url());
      if (["blob:", "data:"].includes(u.protocol)) return;
      if (
        r.method() !== "GET" ||
        (![
          root.origin,
          "https://huggingface.co",
          "https://cdn.jsdelivr.net",
        ].includes(u.origin) &&
          !u.hostname.endsWith(".hf.co") &&
          !u.hostname.endsWith(".huggingface.co"))
      )
        outside.push(u.origin);
      sources.add(u.pathname);
    });
    p.on("pageerror", (e) => errors.push(e.message));
    await p.addInitScript(() => {
      if (navigator.mediaDevices)
        Object.defineProperty(navigator.mediaDevices, "getUserMedia", {
          value: async () => {
            window.badMedia = true;
            throw Error("Unexpected request");
          },
        });
    });
    const response = p
      .waitForResponse((r) =>
        new URL(r.url()).pathname.endsWith("/outputs/warehouse-study.json"),
      )
      .catch(() => null);
    await p.goto(pageURL.href);
    await waitForFrame(p);
    const delivered = await response;
    assert(delivered?.ok());
    const report = await delivered.json();
    assert.equal(report.plan, H.plan);
    assert.deepEqual(await values(p), [2, 1, 1, 6]);
    assert.equal(
      await p
        .locator("#demo-menu #warehouse-link")
        .getAttribute("aria-current"),
      "page",
    );
    const tested = remote ? 1 : await layouts(p);
    if (!remote) {
      await cutoffs(p, report);
      await gestures(p);
      await scenes(p, report);
    }
    await chart(p, report);
    assert(![...sources].some((file) => /\.(onnx|wasm)$/.test(file)));
    const engine = computers ? await infer(p, report) : {};
    assert(!(await p.evaluate(() => window.badMedia)));
    assert.deepEqual(outside, []);
    assert.deepEqual(errors, []);
    console.log(
      JSON.stringify({
        browser: browser.version(),
        layouts: tested,
        chart: 44,
        ...engine,
      }),
    );
  } finally {
    await browser.close();
  }
}
test().catch((err) => {
  console.error(err.message.slice(0, 1100));
  process.exitCode = 1;
});
