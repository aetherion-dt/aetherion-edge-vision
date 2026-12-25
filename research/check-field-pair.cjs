// Run against a local public-files server. These checks do not start inference.
const assert = require("node:assert/strict");
const fs = require("node:fs/promises");
const { chromium } = require("playwright-core");
const core = require("../campus-core.js");
const site = require("../outputs/site-trial.json");
const data = require("../outputs/two-view-study.json");
const get = (p, key) => new URL(p.url()).searchParams.get(key);
const fixed = (x) => x.map((v) => String(v ?? "")).join(",");
function rowsCampus() {
  const rows = [
    "model,camera,threshold,subset,a,b,second,pts_error_us,reference,both,onlyA,onlyB,neither,matchedA,matchedB,candidatesA,candidatesB,unverifiedA,unverifiedB,medianUSA,medianUSB",
  ];
  for (const r of data.rows) {
    const masks = [r.a, r.b].map((v) => 1 << data.layouts.indexOf(v));
    const frames = data.frames
      .find((s) => s.model === r.model)
      .samples.filter((s) => s.camera === r.camera);
    for (const [j, f] of frames.entries()) {
      const mark = f.counts[data.thresholds.indexOf(r.threshold)];
      const values = [0, 0, 0, 0],
        totals = [0, 0];
      for (let i = 0; i < mark.small.length; i++) {
        const yes = masks.map((m) => !!(i & m));
        const all = mark.small[i] + mark.other[i];
        if (yes[0]) totals[0] += all;
        if (yes[1]) totals[1] += all;
        values[yes[0] ? (yes[1] ? 0 : 1) : yes[1] ? 2 : 3] +=
          r.subset === "small" ? mark.small[i] : all;
      }
      const [a, b] = [r.a, r.b].map(
        (v) => mark.unverified[data.layouts.indexOf(v)],
      );
      rows.push(
        fixed([
          r.model,
          r.camera,
          r.threshold,
          r.subset,
          r.a,
          r.b,
          f.second,
          data.frameErrorUS[r.camera][j],
          values.reduce((a, b) => a + b),
          ...values,
          values[0] + values[1],
          values[0] + values[2],
          totals[0] + a,
          totals[1] + b,
          a,
          b,
          ...[r.a, r.b].map((layout) => {
            const samples = f.durationUS[data.layouts.indexOf(layout)];
            assert.equal(samples.length, 3);
            return (
              samples.reduce((a, b) => a + b) -
              Math.min(...samples) -
              Math.max(...samples)
            );
          }),
        ]),
      );
    }
  }
  return rows;
}
function rowsSite() {
  const fields = [
    "model",
    "scene",
    "layout",
    "cut",
    "subset",
    "reference",
    ...site.person,
    ...site.signals,
  ];
  const blank = (n) => new Array(n).fill("");
  const out = [fixed(fields)];
  for (const r of site.rows) {
    const gear = ["ppe", "newppe"].includes(r.model);
    site.scenes.forEach((s, i) => {
      const v = r.perScene[i];
      const z = gear
        ? [...blank(site.person.length), ...v]
        : [...v, ...blank(site.signals.length)];
      out.push(
        fixed([
          r.model,
          s.scene,
          r.layout,
          r.cut,
          r.subset,
          s[r.subset === "small" ? "small" : "references"],
          ...z,
        ]),
      );
    });
  }
  return out;
}
async function download(p, which) {
  const campus = which === "campus",
    len = campus ? 4320 : 1440;
  const pending = p.waitForEvent("download");
  await p.click(campus ? "#cp-export" : "#ws-csv");
  const d = await pending;
  assert.equal(
    d.suggestedFilename(),
    campus ? "two-views-4320.csv" : "construction-pairs-1440.csv",
  );
  const text = await fs.readFile(await d.path(), "utf8");
  const got = text.trim().split("\r\n");
  assert.equal(got.length, len + 1);
  const want = campus ? rowsCampus() : rowsSite();
  assert.equal(want.length, len + 1);
  got.forEach((v, i) => assert.equal(v, want[i], "CSV row " + i));
  await d.delete();
}
// Compute the retained totals and all six-of-nine changes independently.
function sixTotals() {
  const keep = [0, 2, 4, 6, 7, 8];
  const masks = Array.from({ length: 512 }, (_, i) => i).filter(
    (i) => i.toString(2).split("1").length === 7,
  );
  assert.equal(masks.length, 84);
  const result = [];
  for (const target of site.rows)
    for (const baseline of ["full", "halves"]) {
      const { model, cut, subset, layout } = target;
      const source = site.rows.find(
        (r) =>
          r.model === model &&
          r.subset === subset &&
          r.cut === cut &&
          r.layout === baseline,
      );
      const values = (r, j) => keep.reduce((a, i) => a + r.perScene[i][j], 0);
      const row = [
        model,
        cut,
        subset,
        baseline,
        layout,
        subset === "small" ? 15 : 22,
      ];
      if ("matched" in target) {
        const diff = masks.map((mask) =>
          site.scenes.reduce(
            (d, x, i) =>
              d +
              ((mask >> i) & 1) *
                (target.perScene[i][0] - source.perScene[i][0]),
            0,
          ),
        );
        row.push(
          values(source, 0),
          values(target, 0),
          Math.min(...diff),
          Math.max(...diff),
        );
        for (const state of [1, 0, -1])
          row.push(diff.filter((v) => Math.sign(v) === state).length);
        row.push(...Array(8).fill(""));
      } else {
        row.push(...Array(7).fill(""));
        for (const s of [source, target])
          for (let j = 0; j < 4; j++) row.push(values(s, j));
      }
      result.push(row);
    }
  return result;
}
async function compareSix(p) {
  const expected = sixTotals();
  const received = p.waitForEvent("download");
  await p.click("#ws-reviewcsv");
  const file = await received;
  assert.equal(file.suggestedFilename(), "construction-sensitivity-320.csv");
  const rows = (await fs.readFile(await file.path(), "utf8"))
    .trimEnd()
    .split(/\r?\n/);
  await file.delete();
  assert.equal(
    rows.shift(),
    "model,cut,subset,baseline,layout,references,matchedBase,matchedView,minChange,maxChange,up,same,down,helmetOnlyBase,noHelmetOnlyBase,bothBase,neitherBase,helmetOnlyView,noHelmetOnlyView,bothView,neitherView",
  );
  assert.deepEqual(rows, expected.map(fixed));
  const samples = await p.evaluate((expected) => {
    const q = (s) => document.querySelector(s),
      all = (s) => [...document.querySelectorAll(s)];
    const changes = (id, v) => {
      const list = q("#ws-" + id);
      if (list.value === String(v)) return;
      list.value = v;
      list.dispatchEvent(new Event("change", { bubbles: true }));
    };
    const check = (ok, name) => {
      if (!ok) throw Error(name + " " + location.href);
    };
    const sign = (n) => (n > 0 ? "+" + n : n < 0 ? "−" + -n : "0");
    check(
      all("[data-alert=true]")
        .map((el) => +el.dataset.sample)
        .join(",") === "2,4,6",
      "review marks",
    );
    check(all("[data-flag=true]").length === 3, "flag count");
    const menus = new Set();
    for (const [
      id,
      cut,
      scope,
      baseline,
      view,
      n,
      a,
      b,
      min,
      max,
      up,
      same,
      down,
      ...signals
    ] of expected) {
      changes("cut", cut);
      changes("scope", scope);
      changes("baseline", baseline);
      if (q("[data-layout][aria-pressed=true]").dataset.layout !== view)
        q('[data-layout="' + view + '"]').click();
      menus.add([cut, scope, baseline, view].join(":"));
      if (a !== "") {
        const key = '[data-scan="' + id + '"]';
        check(
          q(key + " strong").textContent === a + " → " + b,
          "review matches",
        );
        check(
          q(key + " small:last-child b").textContent ===
            sign(min) + " … " + sign(max),
          "range",
        );
        check(
          all(key + " .ws-counts b")
            .map((e) => e.textContent)
            .join() === [up, same, down].join(),
          "signs",
        );
      } else {
        const key = '[data-review="' + id + '"]';
        check(
          all(key + " .ws-keys b")
            .map((e) => e.textContent)
            .join() === signals.join(),
          "equipment",
        );
        check(
          q('[data-summary="' + id + '"]').textContent.endsWith(
            "→ " + (n - signals[7]) + " / " + n,
          ),
          "summary",
        );
      }
    }
    return menus.size;
  }, expected);
  assert.equal(samples, 64);
  await p.click('.ws-flags button[data-explore="6"]');
  assert.equal(get(p, "scene"), "6");
  assert.equal(await p.evaluate(() => document.activeElement.id), "ws-s-6");
}

async function checkSite(p, base, lang) {
  const path = "worksite.html?lang=" + lang;
  await p.goto(new URL(path, base).href);
  await p.waitForSelector("#ws-strip");
  await p.waitForFunction((l) => document.documentElement.lang === l, lang);
  const main = p.locator("#worksite");
  assert.equal(await main.locator("img,video,canvas").count(), 0);
  assert.equal(await main.locator("[data-site-run]").count(), 2);
  for (const m of ["ppe", "newppe"]) {
    const href = await main
      .locator('[data-site-run="' + m + '"]')
      .getAttribute("href");
    const u = new URL(href, base);
    assert.equal(u.pathname, new URL("browser.html", base).pathname);
    assert.deepEqual(Object.fromEntries(u.searchParams), {
      lang,
      model: m,
      clip: "works",
    });
  }
  const tests = await p.evaluate((data) => {
    const q = (sel, from = document) => from.querySelector(sel);
    const all = (sel, from = document) =>
      Array.from(from.querySelectorAll(sel));
    function expect(x, key) {
      if (!x) throw Error(key + " at " + location.search);
    }
    const click = (id) => q("#ws-" + id).click();
    function set(sel, v) {
      const e = q("#ws-" + sel);
      e.value = v;
      e.dispatchEvent(new Event("change", { bubbles: true }));
      expect(document.activeElement.id === "ws-" + sel, "selection lost focus");
    }
    let count = 0;
    for (const baseline of ["full", "halves"])
      for (const scope of ["small", "all"]) {
        set("baseline", baseline);
        set("scope", scope);
        for (const cut of data.thresholds) {
          set("cut", cut);
          for (const view of data.views) {
            click("v-" + view);
            expect(
              q("[data-layout][aria-pressed=true]").dataset.layout === view,
              "layout",
            );
            for (let scene = 0; scene <= 9; scene++) {
              click("s-" + scene);
              const u = new URL(location.href);
              for (const [k, v] of Object.entries({ scene, view, cut, scope }))
                expect(u.searchParams.get(k) === String(v), "location " + k);
              expect(
                (u.searchParams.get("baseline") || "full") === baseline,
                "baseline",
              );
              expect(
                q("[data-sample][aria-pressed=true]").dataset.sample ===
                  String(scene),
                "scene",
              );
              expect(
                document.activeElement.id === "ws-s-" + scene,
                "scene focus",
              );
              const total = scene
                ? data.scenes[scene - 1][
                    scope === "small" ? "small" : "references"
                  ]
                : scope === "small"
                  ? 21
                  : 30;
              expect(
                Number(q("[data-sample][aria-pressed=true] b").textContent) ===
                  total,
                "reference",
              );
              for (const [i, model] of data.models.entries()) {
                const head = i < 3 ? data.person : data.signals;
                const row = (v) =>
                  data.rows.find(
                    (r) =>
                      r.model === model.id &&
                      r.subset === scope &&
                      r.layout === v &&
                      r.cut === cut,
                  );
                const values = (v) =>
                  scene
                    ? row(v).perScene[scene - 1]
                    : head.map((k) => row(v)[k]);
                const wanted = values(view);
                const select = (sel) => q("[" + sel + '="' + model.id + '"]');
                if (i < 3) {
                  const el = select("data-people");
                  const pair = all(".ws-meter b", el).map(
                    (e) => +e.textContent,
                  );
                  expect(
                    wanted[0] === pair[0] && values(baseline)[0] === pair[1],
                    "match bars",
                  );
                  const delta = all(".ws-top strong", el).map(
                    (e) => +e.textContent.replace("−", ""),
                  );
                  const s = baseline === "full" ? 1 : 3;
                  expect(
                    delta[0] === wanted[s] && delta[1] === wanted[s + 1],
                    "change",
                  );
                  const changes = all("td b", select("data-series")).map((n) =>
                    Number(n.textContent.replace("−", "-")),
                  );
                  const ds = row(view).perScene.map(
                    (g, j) => g[0] - row(baseline).perScene[j][0],
                  );
                  expect(
                    changes.length === 9 &&
                      changes.every((n, j) => n === ds[j]),
                    "cross-scene changes",
                  );
                  const totals = ds.map((_, j) =>
                    ds.reduce((s, n, k) => s + (k === j ? 0 : n), 0),
                  );
                  expect(
                    select("data-without")
                      .textContent.replaceAll("−", "-")
                      .split(" … ")
                      .map(Number)
                      .every(
                        (n, j) =>
                          n === [Math.min(...totals), Math.max(...totals)][j],
                      ),
                    "leave-one-out",
                  );
                } else {
                  const el = select("data-gear");
                  expect(all(".ws-dots i", el).length === total, "tile count");
                  head.forEach((k, j) => {
                    expect(
                      +q('[data-state="' + k + '"]', el).textContent ===
                        wanted[j],
                      "signal count",
                    );
                    expect(
                      all(".ws-dots .ws-" + k, el).length === wanted[j],
                      "signal tiles",
                    );
                  });
                }
                const cells = all(
                  '#ws-compare [data-model="' + model.id + '"] td',
                );
                const cost = all('#ws-cost [data-model="' + model.id + '"] td');
                data.views.forEach((v, j) => {
                  expect(
                    cells[j].classList.contains("ws-current") === (v === view),
                    "selected",
                  );
                  expect(
                    cost[j].textContent.trim() ===
                      (row(v).medianUS / 1000).toFixed(1),
                    "timing",
                  );
                  if (i < 3)
                    expect(
                      Number(q("b", cells[j]).textContent) === values(v)[0],
                      "other layout",
                    );
                  else
                    expect(
                      all(".ws-sequence>span", cells[j]).every(
                        (el, k) =>
                          Number(el.lastChild.textContent) === values(v)[k],
                      ),
                      "other signals",
                    );
                });
              }
              count++;
            }
          }
        }
      }
    return count;
  }, site);
  assert.equal(tests, 640);
  const href = p.url();
  await p.reload();
  await p.waitForSelector("#ws-strip");
  assert.equal(p.url(), href);
  assert.equal(
    await main
      .locator("[data-sample][aria-pressed=true]")
      .getAttribute("data-sample"),
    "9",
  );
  assert.equal(await p.inputValue("#ws-baseline"), "halves");
  await p.focus("#ws-s-9");
  for (const [key, scene] of [
    ["Home", 0],
    ["ArrowRight", 1],
    ["End", 9],
    ["ArrowLeft", 8],
  ]) {
    await p.keyboard.press(key);
    assert.equal(get(p, "scene"), String(scene));
    assert.equal(
      await p.evaluate(() => document.activeElement.id),
      "ws-s-" + scene,
    );
  }
  await p.click("[data-explore='4']");
  assert.equal(get(p, "scene"), "4");
  assert.equal(await p.evaluate(() => document.activeElement.id), "ws-s-4");
  await p.click("#ws-column-halves");
  assert.equal(get(p, "view"), "halves");
  assert.equal(
    await p.evaluate(() => document.activeElement.id),
    "ws-v-halves",
  );
  await download(p, "worksite");
  await compareSix(p);
  return p.url();
}

async function downloadHeights(p, bands) {
  const pending = p.waitForEvent("download");
  await p.click("#cp-height-csv");
  const d = await pending;
  assert.equal(d.suggestedFilename(), "scale-strata-36.csv");
  const rows = (await fs.readFile(await d.path(), "utf8"))
    .trim()
    .split(/\r?\n/);
  assert.equal(rows.length, 37);
  assert.equal(
    rows.shift(),
    "heightArithmetic,model,camera,heightExclusive,heightInclusive,reference,full,halves,squares,grid,overlapOnlyVsFull,fullOnlyVsOverlap,overlapOnlyVsHalves,halvesOnlyVsOverlap",
  );
  for (const kind of ["records", "binary64"]) {
    for (const entry of bands[kind]) {
      for (const [i, h] of entry.hist.entries()) {
        const hits = [1, 2, 4, 8].map(
          (v) => new Set(h.flatMap((n, m) => (m & v ? [m] : []))),
        );
        const sum = (set, except = new Set()) =>
          Array.from(set)
            .filter((k) => !except.has(k))
            .reduce((s, k) => s + h[k], 0);
        assert.equal(
          rows.shift(),
          fixed([
            bands.heightArithmetic[kind],
            entry.model,
            entry.camera,
            20 * i,
            20 * i + 20,
            h.reduce((a, b) => a + b),
            ...hits.map((v) => sum(v)),
            sum(hits[2], hits[0]),
            sum(hits[0], hits[2]),
            sum(hits[2], hits[1]),
            sum(hits[1], hits[2]),
          ]),
        );
      }
    }
  }
}
async function checkCampus(p, base, lang) {
  core.validate(data);
  const page = "campus.html?lang=" + lang;
  await p.goto(new URL(page, base).href);
  await p.waitForSelector("#cp-view-17-x");
  await p.waitForFunction((l) => document.documentElement.lang === l, lang);
  assert.equal(await p.locator(".cp-screen canvas").count(), 2);
  const bands = require("../outputs/scale-strata.json");
  const tested = await p.evaluate(
    ([data, bands]) => {
      const q = (sel, from = document) => from.querySelector(sel);
      const a = (sel, from = document) =>
        Array.from(from.querySelectorAll(sel));
      const numbers = (sel, from) =>
        a(sel, from).map((z) => Number(z.textContent));
      function expect(x, key) {
        if (!x) throw Error(key + " at " + location.search);
      }
      function equal(a, b, key) {
        expect(JSON.stringify(a) === JSON.stringify(b), key);
      }
      const click = (id) => q("#cp-" + id).click();
      function set(sel, v) {
        const e = q("#cp-" + sel);
        e.value = v;
        e.dispatchEvent(new Event("change", { bubbles: true }));
        expect(document.activeElement.id === "cp-" + sel, "control focus");
      }
      const sets = Array.from(new Set(data.rows.map((r) => r.a + "-" + r.b)));
      let testCount = 0;
      for (const { id: model } of data.models) {
        click("model-" + model);
        for (const subset of ["small", "all"]) {
          click("scope-" + subset);
          for (const cut of data.thresholds) {
            set("cut", cut);
            for (const pair of sets) {
              set("pair", pair);
              const u = new URL(location.href);
              for (const [k, v] of Object.entries({ model, subset, pair, cut }))
                expect(u.searchParams.get(k) === String(v), "location " + k);
              expect(
                q("[data-cp-model][aria-pressed=true]").dataset.cpModel ===
                  model,
                "model",
              );
              expect(q("#cp-board").dataset.type === "pre", "precomputed");
              const series = (cam) =>
                data.rows.filter(
                  (r) =>
                    r.camera === cam &&
                    r.subset === subset &&
                    r.threshold === cut &&
                    r.a + "-" + r.b === pair,
                );
              const rows = [17, 24].map((cam) =>
                series(cam).find((r) => r.model === model),
              );
              const cells = a(".cp-track [data-time]");
              expect(cells.length === 15, "timeline");
              for (const [j, r] of rows.entries()) {
                const summary = q('[data-total="' + r.camera + '"]');
                equal(
                  numbers("[data-state]", summary),
                  [r.both, r.onlyA, r.onlyB, r.neither],
                  "partitions",
                );
                equal(
                  numbers(".cp-table tbody b", summary),
                  [r.matchedA, r.matchedB],
                  "matches",
                );
                const trs = a(".cp-table tbody tr", summary);
                equal(
                  numbers("td", trs[1]),
                  [r.candidatesA, r.candidatesB],
                  "candidates",
                );
                equal(
                  numbers("td", trs[2]),
                  [r.unverifiedA, r.unverifiedB],
                  "unverified",
                );
                const ms = a("td", trs[3]).map((e) =>
                  parseFloat(e.textContent),
                );
                expect(
                  ms.every(
                    (v, i) =>
                      Math.abs(v - [r.medianUSA, r.medianUSB][i] / 1000) <
                      0.051,
                  ),
                  "CPU time",
                );
                equal(
                  numbers(".cp-trends b", summary),
                  [r.more, r.equal, r.fewer],
                  "seconds",
                );
                for (const x of series(r.camera)) {
                  const row = q("#cp-row-" + x.model);
                  equal(
                    numbers("strong", a(".cp-scores", row)[j]),
                    [x.matchedA, x.matchedB],
                    "model table",
                  );
                }
                const f = data.frames
                  .find((f) => f.model === model)
                  .samples.filter((s) => s.camera === r.camera);
                const truth = f.map((s) => {
                  const z = s.counts[data.thresholds.indexOf(cut)];
                  return [r.a, r.b].map((v) =>
                    z.small.reduce(
                      (n, x, k) =>
                        n +
                        ((1 << data.layouts.indexOf(v)) & k
                          ? x + (subset === "all" ? z.other[k] : 0)
                          : 0),
                      0,
                    ),
                  );
                });
                const got = cells.map((e) =>
                  Number(a("span", e)[j].textContent.replace("−", "-")),
                );
                equal(
                  got,
                  truth.map(([a, b]) => b - a),
                  "per-second deltas",
                );
                const n = 180 + (testCount % 15);
                if (j === 0) click("sec-" + n);
                equal(
                  numbers(
                    ".cp-read strong",
                    q('[data-camera="' + r.camera + '"]'),
                  ),
                  truth[n - 180],
                  "per-second matches",
                );
                const step = n - 180;
                const bins = f[step].counts[data.thresholds.indexOf(cut)];
                const parts = [0, 0, 0, 0];
                const one = 1 << data.layouts.indexOf(r.a),
                  two = 1 << data.layouts.indexOf(r.b);
                for (let mask = 0; mask < 16; mask++)
                  parts[(mask & one ? 0 : 2) + (mask & two ? 0 : 1)] +=
                    bins.small[mask] +
                    (subset === "all" ? bins.other[mask] : 0);
                const heights = bands.records.find(
                  (s) => s.model === model && s.camera === r.camera,
                );
                heights.hist.forEach((h, index) => {
                  const row = q('[data-band="' + r.camera + "-" + index + '"]');
                  const read = (k) =>
                    q('[data-count="' + k + '"]', row).textContent;
                  const hits = [0, 0, 0, 0];
                  h.forEach(
                    (n, mask) =>
                      (hits[(mask & one ? 0 : 2) + (mask & two ? 0 : 1)] += n),
                  );
                  const total = hits.reduce((a, b) => a + b);
                  equal(
                    [read("a"), read("b")],
                    [
                      hits[0] + hits[1] + " / " + total,
                      hits[0] + hits[2] + " / " + total,
                    ],
                    "height totals",
                  );
                  equal(
                    [Number(read("onlyA")), Number(read("onlyB"))],
                    hits.slice(1, 3),
                    "height partition",
                  );
                });
                equal(
                  numbers(
                    "[data-now]",
                    q('.cp-screen[data-camera="' + r.camera + '"]'),
                  ),
                  [parts[0], parts[1], parts[2], parts[3]],
                  "per-frame partitions",
                );
                expect(
                  Number(q("[data-time][aria-pressed=true]").dataset.time) ===
                    n,
                  "selected time",
                );
              }
              testCount++;
            }
          }
        }
      }
      return testCount;
    },
    [data, bands],
  );
  assert.equal(tested, 144);
  await p.click("#cp-height-binary64");
  assert.equal(get(p, "height"), "float");
  assert(
    (await p.textContent('[data-band="24-0"] [data-count="b"]')).endsWith(
      "/ 20",
    ),
  );
  await p.reload();
  await p.waitForSelector("#cp-view-24-x");
  assert.equal(
    await p.getAttribute("#cp-height-binary64", "aria-pressed"),
    "true",
  );
  assert(
    (await p.textContent('[data-band="24-1"] [data-count="b"]')).endsWith(
      "/ 18",
    ),
  );
  await p.click("#cp-height-records");
  assert.equal(get(p, "height"), null);
  for (const i of [0, 1])
    assert(
      (
        await p.textContent('[data-band="24-' + i + '"] [data-count="b"]')
      ).endsWith("/ 19"),
    );
  const href = p.url();
  await p.reload();
  await p.waitForSelector("#cp-view-24-x");
  assert.equal(p.url(), href);
  assert.equal(
    await p
      .locator("[data-cp-model][aria-pressed=true]")
      .getAttribute("data-cp-model"),
    "rtv4",
  );
  assert(
    await p.isDisabled("#cp-run"),
    "RT-DETRv4-S must not fetch a model on a public-files server",
  );
  await p.click("#cp-row-vehicle");
  assert.equal(get(p, "model"), "vehicle");
  assert.equal(
    await p.evaluate(() => document.activeElement.id),
    "cp-model-vehicle",
  );
  await p.focus("[data-time][aria-pressed=true]");
  for (const [key, t] of [
    ["Home", 180],
    ["ArrowRight", 181],
    ["End", 194],
    ["ArrowLeft", 193],
  ]) {
    await p.keyboard.press(key);
    assert.equal(get(p, "t"), String(t));
    assert.equal(
      await p.evaluate(() => document.activeElement.id),
      "cp-sec-" + t,
    );
  }
  const images = await p.evaluate(() => {
    const set = new Set();
    for (let i = 180; i < 195; i++) {
      document.querySelector("#cp-sec-" + i).click();
      for (const frame of document.querySelectorAll(".cp-screen canvas")) {
        const c = frame.getContext("2d"),
          pixels = c.getImageData(0, 0, frame.width, frame.height).data;
        let hash = 31;
        for (let j = 0; j < pixels.length; j += 360)
          hash = (hash * 31 + pixels[j]) | 0;
        set.add(hash);
      }
    }
    return set.size;
  });
  assert.equal(
    images,
    30,
    "views must show the correct number of different frames",
  );
  await p.click("#cp-equal");
  assert.equal(get(p, "pair"), "halves-squares");
  const guides = await p.evaluate(() => {
    return ["clean", "cropA", "cropB", "clean"].map((k) => {
      document.querySelector("#cp-guide-" + k).click();
      const c = document.querySelector("#cp-view-17-x").getContext("2d");
      let sum = 0;
      for (const v of c.getImageData(400, 250, 169, 40).data) sum += v;
      return sum;
    });
  });
  assert.equal(new Set(guides).size, 3);
  assert.equal(guides[0], guides[3]);
  await p.click("#cp-play");
  await p.waitForSelector("#cp-sec-181[aria-pressed=true]", { timeout: 6000 });
  await p.click("#cp-play");
  assert.equal(await p.getAttribute("#cp-play", "aria-pressed"), "false");
  await download(p, "campus");
  await downloadHeights(p, bands);
  return p.url();
}
async function local() {
  const base = new URL(process.argv[2] || "http://127.0.0.1:8787/");
  assert.equal(base.hostname, "127.0.0.1");
  const b = await chromium.launch({ channel: "chrome" });
  try {
    const p = await b.newPage({
      serviceWorkers: "block",
      reducedMotion: "reduce",
    });
    p.setDefaultTimeout(12000);
    const errors = [];
    p.on("pageerror", (e) => errors.push(e.message));
    p.on("worker", () => errors.push("unexpected worker"));
    let broken = "";
    await p.context().route("**/*", async (r) => {
      const u = new URL(r.request().url());
      if (
        u.origin !== base.origin ||
        r.request().method() !== "GET" ||
        /\.(wasm|onnx|mp4|webm)$/i.test(u.pathname)
      ) {
        errors.push(u.pathname);
        return r.abort();
      }
      if (broken && u.pathname.endsWith(broken)) {
        const res = await r.fetch();
        return r.fulfill({
          response: res,
          body: Buffer.concat([await res.body(), Buffer.from("\n")]),
        });
      }
      return r.continue();
    });
    await p.addInitScript(() => {
      Object.defineProperty(navigator, "clipboard", {
        configurable: true,
        value: {
          writeText: async () => {
            throw Error("unavailable");
          },
        },
      });
      window.cameras = 0;
      if (navigator.mediaDevices)
        for (const k of ["enumerateDevices", "getUserMedia"]) {
          navigator.mediaDevices[k] = async () => {
            window.cameras++;
            throw Error("no camera");
          };
        }
    });
    for (const [which, go, link, receipt] of [
      ["worksite", checkSite, "#ws-share", "#ws-output"],
      ["campus", checkCampus, "#cp-copy", "#cp-msg"],
    ]) {
      const saved = await go(p, base, "ko");
      await p.click(link);
      assert.equal(await p.inputValue(receipt + " input"), saved);
      assert.equal(await p.evaluate(() => window.cameras), 0);
      const campus = which === "campus",
        retry = campus ? "#cp-retry" : "#ws-retry";
      broken = campus ? "two-view-study.json" : "site-trial.json";
      await p.goto(
        new URL(
          which + ".html?lang=en&model=broken&cut=99&t=-1&scene=-1&view=nope",
          base,
        ).href,
      );
      await p.waitForSelector(retry);
      assert.equal(await p.locator("canvas,#cp-run,#ws-strip").count(), 0);
      if (campus) {
        broken = "scale-strata.json";
        await p.click(retry);
        await p.waitForSelector(retry);
        assert.equal(await p.locator("#cp-bands,canvas").count(), 0);
      }
      broken = campus ? "campus-24.jpg" : "";
      await p.click(retry);
      if (campus) {
        await p.waitForSelector("#cp-retry-image");
        assert.equal(await p.locator("canvas").count(), 0);
        assert(await p.isDisabled("#cp-run"));
        assert.equal(await p.locator("[data-total]").count(), 2);
        broken = "";
        await p.click("#cp-retry-image");
        await p.waitForSelector("#cp-view-24-x");
        assert.equal(await p.locator("#cp-cut").inputValue(), "0.35");
        assert.equal(await p.locator("#cp-stamp").textContent(), "03:00");
        assert(await p.isEnabled("#cp-run"));
      } else {
        await p.waitForSelector("#ws-strip");
        assert.equal(await p.locator("#ws-cut").inputValue(), "0.35");
        assert.equal(
          await p
            .locator("[data-sample][aria-pressed=true]")
            .getAttribute("data-sample"),
          "0",
        );
      }
      assert.equal(await p.evaluate(() => window.cameras), 0);
    }
    for (const [path, part] of [
      ["campus.html?lang=ja&height=float", "#cp-bands"],
      ["worksite.html?lang=ko&baseline=halves", "#ws-recheck"],
    ]) {
      await p.setViewportSize({ width: 390, height: 920 });
      await p.goto(new URL(path + part, base).href);
      await p.waitForSelector(part);
      if (part === "#cp-bands") await p.waitForSelector("#cp-view-24-x");
      const top = await p
        .locator(part)
        .evaluate((el) => el.getBoundingClientRect().top);
      assert(
        top >= 0 && top <= 160,
        "Expected visible heading for " + part + ", got " + top,
      );
    }
    assert.deepEqual(errors, []);
    console.log(
      "Verified the 144 paired settings, 640 worksite settings, 6,116 CSV rows, keyboard, shared sections, retry and local-only replay",
    );
  } finally {
    await b.close();
  }
}
module.exports = { checkSite, checkCampus, rowsCampus, rowsSite };
if (require.main === module)
  local().catch((e) => {
    console.error(e);
    process.exitCode = 1;
  });
