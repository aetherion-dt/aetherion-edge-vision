// Verify both the camera study and the single-image UI. Models are opt-in.
// Start an offline server with the zoom profile before setting TRANSFER_AI=1.
"use strict";
const assert = require("node:assert/strict");
const pw = require("playwright-core");
const root = new URL(process.argv[2] || "http://127.0.0.1:8787/");
const live = root.href === "https://vision.atrn.ai/";
assert(live || /^http:\/\/127\.0\.0\.1:\d+\/$/.test(root.href));
const url = (query) => new URL("transfer.html?lang=en" + query, root).href;
const engine = process.env.ENGINE === "webkit" ? "webkit" : "chromium";
const ai = process.env.TRANSFER_AI === "1";
assert(!live || !ai);
const wait = (p) => p.waitForSelector("#tfWorkspace[data-ready=yes]");
const loaded = (p) => p.waitForSelector("#tfRun:enabled");
const bundles = [
  "zoom-transfer",
  "zoom-transfer-seconds",
  "zoom-transfer-examples",
];
async function audit(p) {
  return p.evaluate(async () => {
    const $ = (key) => document.querySelector("#tf" + key);
    const select = (key, k) => {
      const el = $(key);
      el.value = String(k);
      el.dispatchEvent(new Event("change", { bubbles: true }));
    };
    const num = (x) => Number(x.replaceAll("−", "-").replaceAll(",", ""));
    const text = (sel) =>
      Array.from(document.querySelectorAll(sel), (n) => num(n.textContent));
    const check = (test, what) => {
      if (!test) throw Error(what);
    };
    const rep = await (await fetch("outputs/zoom-transfer.json")).json();
    const data = await (
      await fetch("outputs/zoom-transfer-seconds.json")
    ).json();
    let variants = 0,
      observations = 0;
    for (let m = 0; m < 2; m++) {
      select("StudyModel", m);
      for (let q = 0; q < 3; q++) {
        select("Iou", q);
        const tab = rep.tables[m][q];
        for (let c = -1; c < 3; c++) {
          select("Scope", c);
          const ds = c < 0 ? tab.overall : tab.cameras[c];
          for (let i = 0; i < 2; i++) {
            select("Against", i);
            const ref = ds.values[i === 0 ? "residual" : "position"],
              other = ds.values.full;
            const values = text("#tfScorecard .tf-stat b");
            const levels = [
              ref[0] / 15,
              other[0] / 15,
              (other[0] - ref[0]) / 15,
            ];
            const gain = other[4 + i * 2] / 15,
              loss = other[5 + i * 2] / 15;
            const extra = (100 * (other[8] - ref[8])) / (ds.images * 15);
            const expected = [
              ...levels,
              ds.refs[0] ? (100 * levels[2]) / ds.refs[0] : null,
              extra,
              gain,
              loss,
              levels[1] - gain,
              ds.refs[0] - levels[0] - gain,
            ];
            check(
              values.length === 9 &&
                expected.every((v, j) =>
                  v == null
                    ? Number.isNaN(values[j])
                    : Math.abs(values[j] - v) < 0.005001,
                ),
              "Mismatch in scorecard",
            );
            const parts = expected.slice(5);
            const assertParts = (matched) => {
              const subset = matched && !$("Subset").disabled;
              const counts = parts.map((n, index) =>
                subset && index === 3 ? 0 : n,
              );
              const bar = $("Shares");
              check(
                +bar.dataset.total === counts.reduce((a, b) => a + b, 0),
                "Wrong share scale",
              );
              check(
                bar.children.length === 4 &&
                  [...bar.children].every(
                    (x, k) =>
                      +x.dataset.count === counts[k] &&
                      +x.style.flexGrow === counts[k],
                  ),
                "Incorrect share",
              );
            };
            assertParts(false);
            $("Subset").click();
            assertParts(true);
            $("Subset").click();
            assertParts(false);
            const rows = Array.from(
              document.querySelectorAll("#tfBench tbody tr"),
            );
            check(rows.length === 11, "Methods");
            const maps = [
              ...document.querySelectorAll("#tfMaps .tf-distribution"),
            ];
            check(maps.length === 2, "Distribution maps");
            const key = i ? "position" : "residual";
            for (const [index, method] of [key, "full"].entries()) {
              const map = maps[index];
              const cells = [...map.querySelectorAll(".tf-frequency b")].map(
                (v) => num(v.textContent),
              );
              check(
                map.dataset.method === method &&
                  cells.length === 15 &&
                  cells.every((v, k) => v === ds.picks[method][k]) &&
                  cells.reduce((a, b) => a + b, 0) === ds.images,
                "Wrong selection distribution",
              );
            }
            const agree = data.seconds.filter(
              (row) =>
                (c < 0 || row[0] === c) &&
                row[m + 3][0][2 + i] === row[m + 3][0][6],
            ).length;
            check(
              document
                .querySelector(".tf-explain")
                .innerText.includes("in " + agree + " frames."),
              "Agreement",
            );
            for (const r of rows) {
              const v = ds.values[r.dataset.method];
              const expected = [0, 1, 2, 3, 8, 9]
                .map((k) => v[k] / 15)
                .concat(ds.moves[r.dataset.method]);
              const vals = Array.from(r.querySelectorAll("td"), (v) =>
                num(v.textContent),
              );
              check(
                vals.length === 7 &&
                  expected.every((v, j) =>
                    v == null
                      ? Number.isNaN(vals[j])
                      : Math.abs(vals[j] - v) < 0.005001,
                  ),
                "Table " + r.dataset.method,
              );
            }
            for (let k = 0; k < 3; k++) {
              const vals = text("#tfCam" + k + " .tf-block b");
              check(vals.length === 5, "Minute cells");
              tab.blocks[k].forEach((block, j) => {
                const diff =
                  (block.values.full[0] -
                    block.values[i === 0 ? "residual" : "position"][0]) /
                  15;
                check(
                  block.refs[0] ? vals[j] === diff : Number.isNaN(vals[j]),
                  "Minute count",
                );
              });
              const omit = tab.omitted[k];
              const lost =
                (omit.values.full[0] -
                  omit.values[i === 0 ? "residual" : "position"][0]) /
                15;
              const pair = $("Cam" + k)
                .querySelector(".tf-omit b")
                .textContent.split(" / ")
                .map(num);
              check(pair[0] === lost && pair[1] === omit.refs[0], "Omit");
            }
            if (c >= 0 && q === 0) {
              const range = $("Tick");
              const steps = { Gain: [], Loss: [], Change: [] };
              for (let sec = 1; sec <= 299; sec++) {
                range.value = sec;
                range.dispatchEvent(new Event("input"));
                const row = data.seconds[299 * c + sec - 1];
                const pick = row[3 + m][0],
                  matrix = row[3 + m][1];
                const found = matrix[pick[6] + 1],
                  old = matrix[pick[2 + i] + 1];
                if (found[4 + i * 2]) steps.Gain.push(sec);
                if (found[5 + i * 2]) steps.Loss.push(sec);
                if (pick[6] !== pick[2 + i]) steps.Change.push(sec);
                const o = document.querySelector(".tf-moment");
                check(
                  o.children[1].textContent.endsWith(
                    row[2][0] ? old[0] + " / " + row[2][0] : "—",
                  ) &&
                    o.children[2].textContent.endsWith(
                      row[2][0] ? found[0] + " / " + row[2][0] : "—",
                    ),
                  "Trace count",
                );
                check(
                  o.children[3].textContent.endsWith(" " + found[4 + i * 2]) &&
                    o.children[4].textContent.endsWith(" " + found[5 + i * 2]),
                  "Trace change",
                );
                observations++;
              }
              const sample = [10, 113, 207][c];
              const dest = new URL($("SamplePhoto").href);
              check(
                dest.origin === location.origin &&
                  dest.pathname === location.pathname &&
                  dest.searchParams.get("camera") ===
                    ["G340", "G424", "G423"][c] &&
                  dest.searchParams.get("choice") ===
                    (i ? "position" : "residual") &&
                  Number(dest.searchParams.get("sec")) === sample &&
                  dest.searchParams.has("detector") === Boolean(m) &&
                  !dest.searchParams.has("study"),
                "Not the selected public still",
              );
              $("Sample").click();
              check(
                +range.value === sample && $("Sample").disabled,
                "Wrong example time",
              );
              for (const [key, seconds] of Object.entries(steps)) {
                const jump = $(key);
                check(
                  jump.disabled === (seconds.length === 0),
                  "time jump availability",
                );
                range.value = "299";
                range.dispatchEvent(new Event("input"));
                for (let z = 0; z < Math.min(3, seconds.length); z++) {
                  jump.click();
                  check(+range.value === seconds[z], "time jump");
                }
              }
            }
            variants++;
          }
        }
      }
    }
    return { variants, observations };
  });
}

async function layouts(p) {
  let n = 0,
    panels = 0;
  for (const lang of ["ko", "ja", "en"]) {
    await p.selectOption("#demo-menu #locale", lang);
    await p.waitForFunction((k) => document.documentElement.lang === k, lang);
    assert(
      (await p.getAttribute("#tfHow", "href")).endsWith(
        lang === "en" ? "transfer.md" : "transfer." + lang + ".md",
      ),
    );
    for (const day of [false, true]) {
      if (
        (await p.evaluate(() =>
          document.documentElement.classList.contains("day"),
        )) !== day
      )
        await p.click("#demo-menu #theme");
      for (const width of live
        ? [320, 390, 844, 1440]
        : [
            320, 355, 360, 375, 390, 414, 480, 495, 496, 500, 520, 595, 620,
            640, 667, 700, 720, 721, 768, 820, 844, 850, 851, 930, 1024, 1040,
            1041, 1100, 1101, 1180, 1280, 1440, 1680,
          ]) {
        await p.setViewportSize({
          width,
          height: [667, 844].includes(width) ? 390 : 890,
        });
        const modal = [320, 390, 844, 1440].includes(width);
        const issues = await p.evaluate(async (modal) => {
          if (modal) document.getElementById("tfInspect").click();
          await new Promise((done) =>
            requestAnimationFrame(() => requestAnimationFrame(done)),
          );
          const host = document.getElementById("transfer");
          const issues = [],
            lang = document.documentElement.lang;
          if (document.documentElement.scrollWidth > innerWidth + 1)
            issues.push("horizontal page scroll");
          if (
            (lang !== "ko" && /[가-힣]/.test(host.innerText)) ||
            (lang !== "ja" && /[ぁ-んァ-ン]/.test(host.innerText)) ||
            /NaN|undefined|\{\d+\}/.test(host.innerText)
          )
            issues.push("language");
          const table = getComputedStyle(
            document.querySelector(".tf-table tbody tr td"),
            "::before",
          );
          if (innerWidth <= 850 && !table.content.includes("47"))
            issues.push("missing mobile table headings");
          for (const e of host.querySelectorAll(
            "h1,h2,h3,p,button,select,a,.tf-legend,section,.tf-frame-info,.tf-intro,.tf-stat,.tf-changegrid,.tf-transition,.tf-lens-step,.tf-moment,.tf-timebar,.tf-block,.tf-paircount,.tf-axis,.tf-choices,td,th,figcaption,dialog,#tfCounts,#tfCams,#tfMethods,#tfGrid,.tf-bottom,.tf-sample,.tf-breakdown,.tf-map,.tf-base",
          )) {
            if (
              !e.clientWidth ||
              !e.clientHeight ||
              (e.closest("thead") && innerWidth <= 850)
            )
              continue;
            const dx = e.scrollWidth - e.clientWidth,
              dy = e.scrollHeight - e.clientHeight;
            if (dx > 2 || (dy > 2 && e.tagName !== "DIALOG"))
              issues.push([
                e.id || e.className || e.tagName,
                dx,
                dy,
                e.textContent.slice(0, 25),
              ]);
          }
          const below = document.getElementById("tfInspectBelow");
          if (!!below.clientWidth !== innerWidth <= 720)
            issues.push("duplicate zoom button");
          if (modal) {
            const lens = document.getElementById("tfLens"),
              last = lens.querySelector(".tf-lens-details p:last-child");
            const rect = lens.getBoundingClientRect();
            lens.scrollTop = lens.scrollHeight;
            if (
              !lens.open ||
              rect.top < -1 ||
              rect.bottom > innerHeight + 1 ||
              last.getBoundingClientRect().bottom > rect.bottom + 1
            )
              issues.push("dialog bottom");
            const close = document.getElementById("tfDismiss");
            if (
              close.getBoundingClientRect().top < rect.top - 1 ||
              close.getBoundingClientRect().bottom > rect.bottom + 1
            )
              issues.push("dialog close button");
            close.click();
          }
          return issues.slice(0, 5);
        }, modal);
        assert.deepEqual(
          issues,
          [],
          JSON.stringify({ lang, day, width, issues }),
        );
        n++;
        if (modal) panels++;
      }
    }
  }
  return { n, panels };
}
async function photoChecks(p) {
  let trials = 0;
  for (let cam = 0; cam < 3; cam++) {
    await p.click("#tfCamTab" + cam);
    await loaded(p);
    assert.equal(
      await p.getAttribute("#tfCamTab" + cam, "aria-pressed"),
      "true",
    );
    for (let m = 0; m < 2; m++) {
      await p.selectOption("#tfModel", String(m));
      const report = await p.evaluate(
        async ({ cam, m }) => {
          const $ = (key) => document.getElementById("tf" + key);
          const bytes = await (
            await fetch("outputs/zoom-transfer-examples.json")
          ).json();
          const item = bytes.examples[cam],
            stat = item.methods[m];
          const choices = (
            await (await fetch("outputs/zoom-transfer-seconds.json")).json()
          ).seconds[cam * 299 + item.second - 1][m + 3][0];
          const sel = [6, 2, 3].map((k) => choices[k]);
          const expect = (n, msg) => {
            if (!n) throw Error(msg);
          };
          const actions = [
            "Choicefull",
            "Choiceresidual",
            "Choiceposition",
            ...ZoomCore.ids.map((i) => "Tile" + i),
          ];
          for (const [ix, action] of actions.entries()) {
            $(action).click();
            const pos = ix < 3 ? sel[ix] : ix - 3;
            const count = ZoomCore.run(
              item.references,
              stat.slots.map((boxes) => ({ boxes })),
              pos,
              m,
            );
            const shown = Array.from(
              $("Counts").querySelectorAll("b"),
              (b) => b.innerText,
            );
            expect(
              $("Tile" + pos).getAttribute("aria-pressed") === "true",
              JSON.stringify([
                action,
                pos,
                cam,
                m,
                $("Grid").querySelector("[aria-pressed=true]")?.id,
                $("Methods").querySelector("[aria-pressed=true]")?.id,
              ]),
            );
            expect(
              $("Grid").querySelectorAll("[aria-pressed=true]").length === 1,
              "grid",
            );
            expect(
              $("Methods").querySelectorAll("[aria-pressed=true]").length === 1,
              "methods",
            );
            expect(!$("Origin").hasAttribute("data-live"), "saved");
            const denom = " / " + item.references.length;
            const truth = [
              count.before + denom,
              "+" + (count.after - count.before),
              count.after + denom,
              String(count.unmatched),
            ];
            expect(
              JSON.stringify(shown) === JSON.stringify(truth),
              "example counts",
            );
          }
          return actions.length;
        },
        { cam, m },
      );
      trials += report;
    }
    await p.click("#tfInspect");
    await p.keyboard.press("ArrowRight");
    assert.equal(await p.getAttribute("#tfLensTile0", "aria-pressed"), "true");
    await p.keyboard.press("ArrowUp");
    assert.equal(await p.getAttribute("#tfLensTile10", "aria-pressed"), "true");
    await p.click("#tfRaw");
    assert.equal(await p.getAttribute("#tfPlain", "aria-pressed"), "true");
    assert(await p.isDisabled("#tfRefs"));
    await p.keyboard.press("Escape");
    await p.waitForSelector("#tfLens", { state: "hidden" });
    await p.click("#tfHeat");
    assert(await p.isEnabled("#tfRefs"));
    await p.click("#tfHeat");
    await p.click("#tfFull", { position: { x: 9, y: 10 } });
    assert.equal(await p.getAttribute("#tfTile0", "aria-pressed"), "true");
    await p.click("#tfRefs");
  }
  return trials;
}
async function proveLink(p) {
  await p.evaluate(() =>
    Object.defineProperty(navigator, "clipboard", {
      value: { writeText: async (text) => (window.copied = text) },
      configurable: true,
    }),
  );
  await p.click("#tfTile3");
  await p.click("#tfLink");
  const link = new URL(await p.evaluate(() => window.copied));
  assert.deepEqual(
    ["camera", "detector", "choice", "region", "labels"].map((k) =>
      link.searchParams.get(k),
    ),
    ["G423", "rf", "tap", "04", "0"],
  );
  assert.equal(link.hash, "#tfTop");
  await p.goto(link.href);
  await wait(p);
  await loaded(p);
  assert.equal(await p.getAttribute("#tfTile3", "aria-pressed"), "true");
  assert.equal(await p.getAttribute("#tfCamTab2", "aria-pressed"), "true");
  assert.equal(await p.getAttribute("#tfRefs", "aria-pressed"), "false");
  assert.equal(await p.inputValue("#tfModel"), "1");
  await p.click("#tfHere");
  await p.waitForURL("**#tfStudy");
  await p.click("#tfReturn");
  await p.waitForURL("**#tfTop");
}

async function compareChecks(p) {
  await p.click("#tfOpenPair");
  await p.waitForSelector("#tfPair:not([hidden])");
  let pairs = 0;
  for (const cam of [1, 2, 0]) {
    await p.click("#tfCamTab" + cam);
    await loaded(p);
    const steps = await p.evaluate(async (cam) => {
      const photo = (
        await (await fetch("outputs/zoom-transfer-examples.json")).json()
      ).examples[cam];
      const $ = (key) => document.getElementById("tf" + key);
      for (const x of ZoomCore.ids) {
        $("Tile" + x).click();
        const rows = photo.methods.map((d, m) =>
          ZoomCore.run(
            photo.references,
            d.slots.map((boxes) => ({ boxes })),
            x,
            m,
          ),
        );
        const expected = [0, 0, 0, 0];
        const a = rows[0].hits,
          b = rows[1].hits;
        a.forEach(
          (v, j) => expected[v < 0 ? (b[j] < 0 ? 3 : 2) : b[j] < 0 ? 1 : 0]++,
        );
        const shown = Array.from($("PairCounts").querySelectorAll("b"), (v) =>
          Number(v.innerText),
        );
        if (
          $("PairOrigin").hasAttribute("data-live") ||
          JSON.stringify(shown) !== JSON.stringify(expected)
        )
          throw Error("Two-model counts");
        if (
          !$("PairTitle").innerText.includes(photo.camera) ||
          !$("PairTitle").innerText.includes(String(x + 1).padStart(2, "0"))
        )
          throw Error("Pair title");
      }
      return 15;
    }, cam);
    pairs += steps;
    await p.click("#tfPairNext");
    assert.equal(await p.getAttribute("#tfTile0", "aria-pressed"), "true");
    await p.click("#tfPairPrev");
    assert.equal(await p.getAttribute("#tfTile14", "aria-pressed"), "true");
  }
  await p.click("#tfPairPlain");
  assert.equal(await p.getAttribute("#tfPlain", "aria-pressed"), "true");
  assert(
    await p.evaluate(() => {
      const data = [0, 1].map(
        (i) =>
          document
            .getElementById("tfPair" + i)
            .getContext("2d")
            .getImageData(0, 0, 960, 960).data,
      );
      return (
        data[0].some((v) => v > 0) && data[0].every((v, i) => v === data[1][i])
      );
    }),
  );
  await p.click("#tfPairPlain");
  await p.evaluate(() =>
    Object.defineProperty(navigator, "clipboard", {
      value: { writeText: async (text) => (window.copied = text) },
      configurable: true,
    }),
  );
  await p.click("#tfLinkPair");
  const link = new URL(await p.evaluate(() => window.copied));
  assert.equal(link.searchParams.get("region"), "15");
  assert.equal(link.searchParams.get("pair"), "1");
  assert.equal(link.hash, "#tfPair");
  await p.click("#tfClosePair");
  assert(!(await p.isVisible("#tfPair")));
  await p.goto(link.href);
  await wait(p);
  await loaded(p);
  await p.waitForFunction(() => {
    const box = document.getElementById("tfPair").getBoundingClientRect();
    return box.top >= 0 && box.top < innerHeight * 0.4;
  });
  assert.equal(await p.getAttribute("#tfTile14", "aria-pressed"), "true");
  assert(
    !new URL(await p.getAttribute("#tfStandalone", "href")).searchParams.has(
      "pair",
    ),
  );
  return pairs;
}

async function failureChecks(browser) {
  for (const file of [
    ...bundles.map((k) => "outputs/" + k + ".json"),
    "outputs/zoom-weights.json",
    "media/tiles/g424.png",
  ]) {
    const p = await browser.newPage();
    try {
      p.setDefaultTimeout(12000);
      await p.route("**/" + file, (r) =>
        r.fulfill({
          body: "incomplete",
          contentType: "application/octet-stream",
        }),
      );
      await p.goto(url(""));
      if (file.endsWith(".png")) {
        await wait(p);
        await loaded(p);
        await p.click("#tfCamTab1");
        await p.waitForSelector("#tfPhoto[aria-busy=false]");
        assert(
          (await p.isDisabled("#tfRun")) &&
            (await p.isDisabled("#tfInspect")) &&
            (await p.isVisible("#tfLoading")),
        );
        await p.click("#tfCamTab2");
        await loaded(p);
      } else {
        await p.waitForFunction(
          () =>
            document.getElementById("tfStatus").textContent ===
            TransferText("blocked"),
        );
        assert(!(await p.isVisible("#tfWorkspace")));
        assert(await p.isDisabled("#tfLink"));
      }
    } finally {
      await p.close();
    }
  }
}
async function twoPass(p) {
  const jobs = [];
  await p.selectOption("#tfDevice", "wasm");
  for (let model = 0; model < 2; model++) {
    await p.selectOption("#tfModel", String(model));
    for (let k = 0; k < 3; k++) {
      await p.click("#tfCamTab" + k);
      await loaded(p);
      for (const choice of [
        "Choicefull",
        "Choiceresidual",
        "Choiceposition",
        "Tile9",
      ]) {
        await p.click("#tf" + choice);
        const read = () =>
          p.evaluate(() => [
            document.querySelector("#tfGrid [aria-pressed=true]").id,
            ...Array.from(
              document.querySelectorAll("#tfCounts b"),
              (e) => e.innerText,
            ),
          ]);
        const before = await read();
        await p.click("#tfRun");
        await p.waitForSelector("#tfDevice:enabled", { timeout: 185000 });
        const backend = await p.innerText("#tfBackend");
        assert(
          (await p.isVisible("#tfOrigin[data-live]")) &&
            backend.startsWith("WASM"),
          "model " + model + " / " + k + " / " + choice + " / " + backend,
        );
        const after = await read();
        jobs.push({
          model,
          k,
          choice,
          match: JSON.stringify(before) === JSON.stringify(after),
        });
        await p.click("#tfReset");
        assert.deepEqual(await read(), before);
        assert(!(await p.isVisible("#tfOrigin[data-live]")));
      }
    }
  }
  await p.evaluate(() => {
    const run = document.getElementById("tfRun");
    run.click();
    run.click();
  });
  assert(await p.isEnabled("#tfDevice"));
  assert(!(await p.isVisible("#tfOrigin[data-live]")));

  const pairs = [];
  for (let k = 0; k < 3; k++) {
    await p.click("#tfCamTab" + k);
    await loaded(p);
    await p.click("#tfTile" + [0, 2, 7][k]);
    const saved = await p.innerText("#tfPairCounts");
    await p.click("#tfRunPair");
    await p.waitForSelector("#tfDevice:enabled", { timeout: 368000 });
    const live = await p.isVisible("#tfPairOrigin[data-live]");
    assert(live, await p.innerText("#tfPairStatus"));
    for (let i = 0; i < 2; i++)
      assert.equal(await p.innerText("#tfExec" + i), "WASM");
    assert(await p.isVisible("#tfOrigin[data-live]"));
    pairs.push({
      camera: k,
      match: (await p.innerText("#tfPairCounts")) === saved,
    });
    await p.click("#tfPairReset");
    assert(!(await p.isVisible("#tfPairOrigin[data-live]")));
    assert.equal(await p.innerText("#tfPairCounts"), saved);
  }
  await p.evaluate(() => {
    const run = document.getElementById("tfRunPair");
    run.click();
    run.click();
  });
  assert(await p.isEnabled("#tfDevice"));
  assert(!(await p.isVisible("#tfPairOrigin[data-live]")));
  return {
    paired: pairs,
    runs: jobs.length,
    changes: jobs.filter((v) => !v.match),
  };
}
async function main() {
  const browser = await (engine === "webkit"
    ? pw.webkit.launch()
    : pw.chromium.launch({ channel: "chrome" }));
  try {
    const p = await browser.newPage({
      viewport: { width: 1400, height: 900 },
      colorScheme: "light",
    });
    p.setDefaultTimeout(30000);
    const errors = [],
      bad = [];
    let counts = true,
      models = false;
    p.on("pageerror", (e) => errors.push(e.message));
    p.on("request", (r) => {
      const u = new URL(r.url());
      if (u.protocol === "blob:" || u.protocol === "data:") return;
      if (
        u.origin !== root.origin ||
        r.method() !== "GET" ||
        /\.(mp4|webm|webp|jpe?g)$/i.test(u.pathname) ||
        (!models && /\.(onnx|wasm)$/i.test(u.pathname)) ||
        (counts && /examples\.json|weights\.json|\.png$/.test(u.pathname))
      )
        bad.push(u.pathname);
    });
    await p.goto(url("&study=1#tfStudy"));
    await wait(p);
    assert((await p.isVisible("#tfStudy")) && !(await p.isVisible("#tfStage")));
    const values = await audit(p);
    assert.deepEqual(values, { variants: 48, observations: 3588 });
    await p.selectOption("#tfSeries", "0");
    assert.equal(await p.inputValue("#tfScope"), "0");
    await p.selectOption("#tfScope", "-1");
    await p.selectOption("#tfSeries", "2");
    assert.equal(await p.inputValue("#tfScope"), "-1");
    await p.focus("#tfTick");
    await p.keyboard.press("End");
    assert(await p.isDisabled("#tfNext"));
    await p.click("#tfPrev");
    assert.equal(await p.inputValue("#tfTick"), "298");
    const share = new URL(await p.getAttribute("#tfStandalone", "href"));
    assert.equal(share.searchParams.get("sec"), "298");
    assert.equal(share.searchParams.get("trace"), "G423");
    assert.equal(share.searchParams.get("study"), "1");
    await p.evaluate(() =>
      Object.defineProperty(navigator, "clipboard", {
        value: { writeText: async (text) => (window.copied = text) },
        configurable: true,
      }),
    );
    await p.click("#tfLinkTime");
    const link = new URL(await p.evaluate(() => window.copied));
    assert.equal(link.hash, "#tfLine");
    assert.equal(link.searchParams.get("sec"), "298");
    await p.goto(link.href);
    await wait(p);
    await p.waitForFunction(() => {
      const box = document.getElementById("tfLine").getBoundingClientRect();
      return box.top >= 0 && box.top < innerHeight * 0.4;
    });
    assert.equal(await p.inputValue("#tfTick"), "298");
    assert.equal(await p.inputValue("#tfSeries"), "2");
    await p.evaluate(() =>
      Object.defineProperty(navigator, "clipboard", {
        value: { writeText: async (text) => (window.copied = text) },
        configurable: true,
      }),
    );
    await p.click("#tfLinkStudy");
    const comparison = new URL(await p.evaluate(() => window.copied));
    assert.equal(comparison.hash, "#tfStudy");
    assert.equal(comparison.searchParams.get("study"), "1");
    assert.equal(comparison.searchParams.get("studyModel"), "rf");
    counts = false;
    await p.goto(url(""));
    await wait(p);
    await loaded(p);
    const examples = await photoChecks(p);
    await proveLink(p);
    const pairs = await compareChecks(p);
    const measures = await layouts(p);
    if (!live) await failureChecks(browser);
    let worker;
    if (ai) {
      models = true;
      worker = await twoPass(p);
    }
    assert.deepEqual(bad, []);
    assert.deepEqual(errors, []);
    console.log(
      JSON.stringify({
        version: browser.version(),
        ...values,
        examples,
        pairs,
        ...measures,
        worker,
        errors,
        bad,
      }),
    );
  } finally {
    await browser.close();
  }
}
main().catch((e) => {
  console.error(e);
  process.exitCode = 1;
});
