// Local-only UI checks. The main chart and the presence of all 11 per-still rows
// are checked against the independently rebuildable public aggregate file.
const assert = require("node:assert/strict");
const fs = require("node:fs");
const { chromium } = require("playwright-core");
const data = require("../outputs/aerial-study.json");
const pct = (n) => (n === null ? "—" : (n * 100).toFixed(1) + "%");
const signed = (n) => (n > 0 ? "+" + n : String(n).replace("-", "−"));

function verifyExport(text) {
  const [head, ...rows] = text
    .trimEnd()
    .split(/\r?\n/)
    .map((line) => line.split(","));
  assert.equal(rows.length, 96);
  assert.equal(head.length, 76);
  assert.equal(new Set(head).size, 76);
  for (const [i, row] of rows.entries()) {
    const r = data.rows[i];
    const expected = [
      r.model,
      r.category,
      r.threshold,
      r.view,
      r.calls,
      r.reference,
      r.tp,
      r.fp,
      r.fn,
      r.precision,
      r.recall,
      r.centerReference,
      r.centerTP,
      r.centerRecall,
      r.gained,
      r.lost,
      r.deltaFP,
      r.medianUS,
      ...r.winTieLoss,
      ...r.frameReference,
      ...r.frameTP,
      ...r.frameFP,
      ...r.frameChanges,
      ...r.frameFPChanges,
    ];
    assert.deepEqual(
      row,
      expected.map((x) => String(x ?? "")),
    );
  }
}

async function check(p, input, lang) {
  await p.goto(new URL(`parking.html?lang=${lang}`, input).href);
  await p.waitForFunction(
    (l) => document.documentElement.lang === l && !!window.visionText,
    lang,
  );
  const root = p.locator("#parking");
  await root.locator("#pk-download").waitFor();
  for (const r of data.rows) {
    const state = await root.evaluate((n, x) => {
      const q = (s) => n.querySelector(s),
        all = (s) => [...n.querySelectorAll(s)];
      const attrs = {
        model: x.model,
        target: x.category,
        cut: x.threshold,
        view: x.view,
      };
      for (const [k, v] of Object.entries(attrs)) {
        const b = q(`button[data-${k}="${v}"]`);
        if (b.getAttribute("aria-pressed") !== "true") b.click();
      }
      const picked = q('[data-view][aria-pressed="true"]');
      return {
        url: location.href,
        counts: all(".pk-key b").map((e) => +e.textContent),
        points: Object.fromEntries(
          all(".pk-map svg path").map((e) => [
            e.dataset.state,
            e.getAttribute("d").split("M").length - 1,
          ]),
        ),
        recall: picked.querySelector(".pk-gauge b").textContent,
        fraction: picked.querySelector(".pk-gauge small").textContent,
        metrics: [...picked.querySelectorAll(".pk-metric b")].map(
          (e) => e.textContent,
        ),
        center: q(".pk-edge b").textContent,
        delta: q('#pk-story [data-count="additional"] strong').textContent,
        shots: all("[data-still] strong").map((e) => e.textContent),
        extra: all("[data-still] span").map((e) => e.textContent),
        change: all(".pk-change b").map((e) => e.textContent),
        selected: all('[aria-pressed="true"]').length,
        cost: all(".pk-equal strong").map((e) => e.textContent),
      };
    }, r);
    const url = new URL(state.url);
    assert.equal(url.origin, new URL(input).origin);
    assert.deepEqual(
      ["lang", "model", "target", "cut", "view"].map((k) =>
        url.searchParams.get(k),
      ),
      [lang, r.model, r.category, String(r.threshold), r.view],
    );
    assert.equal(state.selected, 5);
    assert.deepEqual(state.counts, [
      r.tp - r.gained,
      r.gained,
      r.lost,
      r.fn - r.lost,
    ]);
    assert.deepEqual(
      ["both", "gained", "lost", "neither"].map((k) => state.points[k] || 0),
      state.counts,
    );
    assert.equal(state.recall, pct(r.recall));
    assert.equal(state.fraction, r.tp + " / " + r.reference);
    assert.deepEqual(state.metrics, [
      pct(r.precision),
      String(r.fp),
      (r.medianUS / 1000).toFixed(1) + " ms",
    ]);
    assert.equal(state.center, r.centerTP + " / " + r.centerReference);
    assert.equal(state.delta, signed(r.deltaFP));
    assert.deepEqual(state.shots, r.frameChanges.map(signed));
    assert.deepEqual(state.extra, r.frameFPChanges.map(signed));
    assert.deepEqual(
      state.change,
      r.winTieLoss.map((n) => n + " / 11"),
    );
    const entry = (v) =>
      data.rows.find(
        (x) =>
          x.model === r.model &&
          x.category === r.category &&
          x.threshold === r.threshold &&
          x.view === v,
      );
    assert.deepEqual(
      state.cost,
      ["tp", "fp"].map((k) => signed(entry("squares")[k] - entry("halves")[k])),
    );
  }
  const last = data.rows.at(-1);
  for (let i = 0; i < 11; i++) {
    await root.locator(`[data-still="${i + 1}"]`).click();
    const v = await root.locator(".pk-absolute:last-child b").allTextContents();
    assert.deepEqual(
      v,
      [
        last.frameTP[i],
        last.frameFP[i],
        last.frameReference[i] - last.frameTP[i],
      ].map(String),
    );
    assert.equal(new URL(p.url()).searchParams.get("still"), String(i + 1));
  }
  await p.reload();
  await root.locator('[data-still="11"][aria-pressed="true"]').waitFor();
  assert.equal(
    await root.locator('[data-view="grid"][aria-pressed="true"]').count(),
    1,
  );
  for (const { id } of data.models) {
    await root.locator(`[data-main="${id}"]`).click();
    const url = new URL(p.url());
    assert.deepEqual(
      ["model", "target", "cut", "view"].map((k) => url.searchParams.get(k)),
      [id, "person", "0.35", "squares"],
    );
    assert.equal(
      await p.evaluate(() => document.activeElement.className),
      "pk-identity",
    );
  }
  const [file] = await Promise.all([
    p.waitForEvent("download"),
    p.click("#pk-download"),
  ]);
  assert.equal(file.suggestedFilename(), "parking-comparison.csv");
  const text = fs.readFileSync(await file.path(), "utf8");
  verifyExport(text);
  await file.delete();
  return text;
}

async function local() {
  const addr = new URL(process.argv[2] || "http://127.0.0.1:8787/");
  assert.equal(addr.hostname, "127.0.0.1");
  const b = await chromium.launch({ channel: "chrome" });
  try {
    const errors = [],
      p = await b.newPage({ serviceWorkers: "block", reducedMotion: "reduce" });
    p.setDefaultTimeout(10000);
    p.on("worker", () => errors.push("Unexpected worker"));
    p.on("pageerror", (e) => errors.push(e.message));
    let tamper = false;
    await p.route("**/*", async (r) => {
      const u = new URL(r.request().url());
      if (
        u.origin !== addr.origin ||
        r.request().method() !== "GET" ||
        !/(?:\.(?:css|js|html)|\/favicon\.(?:ico|svg))$/.test(u.pathname)
      ) {
        errors.push(u.pathname);
        return r.abort();
      }
      if (tamper && u.pathname.endsWith("parking.html")) {
        const response = await r.fetch();
        const body = (await response.text()).replace(
          /(<script id="parking-data"[^>]*>)([\s\S]*?)(<\/script>)/,
          (_, open, txt, close) => {
            const d = JSON.parse(txt);
            d.rows[0].frameChanges[0] = 999;
            return open + JSON.stringify(d) + close;
          },
        );
        return r.fulfill({ response, body });
      }
      return r.continue();
    });
    for (const lang of ["en", "ko", "ja"]) await check(p, addr, lang);
    await p.setViewportSize({ width: 390, height: 844 });
    for (const lang of ["en", "ko", "ja"]) {
      const target = new URL(
        "parking.html?lang=" +
          lang +
          "&model=vehicle&target=person&cut=0.35&view=grid&still=9#pk-stills",
        addr,
      );
      await p.goto(target.href);
      await p.waitForFunction((l) => {
        const panel = document.querySelector("#pk-stills");
        const top = panel?.getBoundingClientRect().top;
        return (
          document.documentElement.lang === l &&
          top >= 0 &&
          top <= 32 &&
          panel.querySelector('[data-still="9"][aria-pressed=true]')
        );
      }, lang);
      assert.deepEqual(await p.locator(".pk-absolute b").allTextContents(), [
        "0",
        "0",
        "15",
        "12",
        "1",
        "3",
      ]);
      await p.locator('[data-still="10"]').click();
      assert.equal(new URL(p.url()).hash, "#pk-stills");
    }
    await p.goto(
      new URL(
        "parking.html?model=no&target=no&view=unknown&still=-1&cut=NaN",
        addr,
      ).href,
    );
    for (const attr of [
      "model=vehicle",
      "target=person",
      "cut=0.35",
      "view=squares",
      "still=1",
    ]) {
      const [k, v] = attr.split("=");
      await p
        .locator(`button[data-${k}="${v}"][aria-pressed="true"]`)
        .waitFor();
    }
    tamper = true;
    await p.reload();
    await p.locator('#parking a[href="outputs/aerial-study.json"]').waitFor();
    assert.equal(await p.locator("#pk-focus,#pk-download").count(), 0);
    assert.deepEqual(errors, []);
    console.log(
      "288 selections, per-still counts, exports, invalid URLs and a damaged row checked",
    );
  } finally {
    await b.close();
  }
}
module.exports = { check, verifyExport };
if (require.main === module)
  local().catch((e) => {
    console.error(e);
    process.exitCode = 1;
  });
