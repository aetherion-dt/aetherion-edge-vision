// Verify all public examples in two implementations. Optional browser
// assertions use loopback only, with no runtime downloads or camera permission.
"use strict";
const path = require("node:path"),
  assert = require("node:assert/strict"),
  fs = require("node:fs"),
  crypto = require("node:crypto");
const { execFileSync } = require("node:child_process");
const C = require("../ceiling-core.js"),
  F = require("../focus-core.js");
const ref = require("../outputs/ceiling-scenes.json");
const root = path.resolve(__dirname, "..");
function verify() {
  const rows = JSON.parse(
    execFileSync(
      process.env.PYTHON || "python3",
      ["-S", path.join(__dirname, "verify_ceiling.py"), "--table"],
      { encoding: "utf8" },
    ),
  );
  assert.equal(rows.length, 672);
  for (const [key, t, model, view, rule, counts, states, scores] of rows) {
    const q = ref.examples[key][t],
      obs = q.models[model][view],
      r = C.assign(q, rule, obs);
    assert.deepEqual(r.reasons, counts);
    assert.deepEqual(r.states, states);
    assert.deepEqual(
      r.rows.map((s) => s.map((v) => v?.[0] ?? null)),
      scores,
    );
    if (rule === "band")
      assert.deepEqual(
        F.associate(q.slots, obs).evidence.map(F.state),
        r.states,
      );
  }
  const run = (angle, pose, key, signal = "helmet") => {
    const q = C.diagram(angle, pose, signal);
    return C.assign(q, key, q.obs).states[0];
  };
  assert.equal(run(90, "usable", "band"), "absent");
  assert.equal(run(90, "usable", "axis"), "helmet");
  for (let tilt = -100; tilt <= 100; tilt++) {
    for (const reason of ["short", "unclear", "unmatched"])
      for (const key of ["axis", "upright"])
        assert.equal(run(tilt, reason, key), run(tilt, reason, "band"));
    assert.equal(run(tilt, "usable", "axis", "conflict"), "conflict");
    assert.equal(run(tilt, "usable", "axis", "absent"), "absent");
  }
  const p = [1, [0, 0, 40, 100]],
    q = [0.95, [0, 0, 39, 99]];
  assert.deepEqual(C.crosswalk([q, p], [p]), [null, 0]);
  assert.deepEqual(C.crosswalk([p, q], [q, q]), [0, 1]);
  assert.deepEqual(C.crosswalk([p], []), [null]);
  const raw = new Float32Array(8400 * 56),
    w = 8400;
  [100, 150, 100, 200, 0.9].forEach((v, j) => (raw[w * j] = v));
  for (const [j, x, y] of [
    [5, 80, 110],
    [6, 120, 110],
    [11, 75, 180],
    [12, 125, 180],
  ]) {
    const k = 5 + j * 3;
    raw[w * k] = x;
    raw[w * (k + 1)] = y;
    raw[w * (k + 2)] = 0.9;
  }
  const poses = C.orient(raw, {
    region: [0, 0, 640, 640, 0, 640],
    width: 640,
    height: 640,
    x: 0,
    y: 0,
  });
  assert.equal(poses.length, 1);
  assert.deepEqual(poses[0][1], [50, 50, 150, 250]);
  assert.deepEqual(C.regions([[1, poses[0][1]]], poses, 640, 640), [
    ["usable", { axis: [100, 85.5, 35], upright: [100, 85.5, 35] }],
  ]);
  raw[w] = NaN;
  assert.throws(() => C.orient(raw, { region: [] }));
  const study = require("../outputs/ceiling.json");
  const pin = crypto
    .createHash("sha256")
    .update(fs.readFileSync(path.join(root, "outputs/ceiling.json")))
    .digest("hex");
  assert(
    fs.readFileSync(path.join(root, "ceiling-study.js"), "utf8").includes(pin),
  );
  assert.equal(study.plan, C.plan);
  console.log(
    "Verified 672 browser decisions against Python and 201 simulated angles.",
  );
}
async function ui(base) {
  assert(
    base.protocol === "http:" &&
      base.hostname === "127.0.0.1" &&
      base.pathname === "/" &&
      !base.search &&
      !base.hash &&
      !base.username &&
      !base.password,
  );
  const { chromium, webkit } = require("playwright-core"),
    apple = process.env.ENGINE === "webkit";
  const browser = await (apple
    ? webkit.launch({ headless: true })
    : chromium.launch({ channel: "chrome", headless: true }));
  try {
    const page = await browser.newPage({
      viewport: { width: 1440, height: 930 },
      locale: "en-US",
      serviceWorkers: "block",
      acceptDownloads: false,
    });
    page.setDefaultTimeout(25000);
    const unexpected = [],
      errors = [];
    await page.route("**/*", (handler) => {
      const req = handler.request(),
        u = new URL(req.url());
      if (["data:", "blob:"].includes(u.protocol)) return handler.continue();
      if (
        u.origin !== base.origin ||
        req.method() !== "GET" ||
        req.postData() ||
        /(\.onnx|\.wasm|ceiling-worker\.js|ceiling-bridge-04\.png)/.test(
          u.pathname,
        )
      ) {
        unexpected.push(u.pathname);
        return handler.abort();
      }
      return handler.continue();
    });
    page.on("pageerror", (e) => errors.push(e.message));
    page.on("response", (resp) => {
      if (resp.status() >= 400) errors.push(resp.status());
    });
    const q = (id) => page.locator("#c" + id);
    const goto = async (suffix) => {
      await page.goto(new URL("ceiling.html?lang=en&" + suffix, base).href);
      await q("Workspace").waitFor();
    };
    const wait = async (k) =>
      page.waitForFunction(
        (t) =>
          ["cCanvasA", "cCanvasB", "cFull"].every(
            (key) => document.getElementById(key).dataset.tick === String(t),
          ) && !document.getElementById("cCompare").hidden,
        k,
      );
    await goto("view=scene&sample=bridge&at=0");
    await wait(0);
    await page.waitForFunction(
      () => window.visionText && document.documentElement.lang === "en",
    );
    assert.equal(
      await page
        .locator("#demo-menu")
        .locator("#ceiling-link")
        .getAttribute("aria-current"),
      "page",
    );
    for (let j = 1; j < 12; j++) {
      await q("Advance").click();
      await wait(j);
    }
    await q("Play").click();
    await wait(0);
    await q("Play").click();
    await page.evaluate(() => {
      for (const k of [3, 5, 11, 8, 4]) {
        const seek = document.getElementById("cSeek");
        seek.value = k;
        seek.dispatchEvent(new Event("input"));
      }
    });
    await wait(4);
    assert.equal(await q("StateA").innerText(), "Hard hat candidate");
    assert.equal(await q("StateB").innerText(), "Withheld");
    for (let n = 0; n < 4; n++) {
      const states = await Promise.all(
        ["A", "B"].map((k) => q("State" + k).innerText()),
      );
      assert.notEqual(states[0], states[1]);
      await q("Next").click();
      await wait([0, 8, 0, 4][n]);
    }
    await page.locator('[data-slot="1"]').click();
    assert.equal(new URL(page.url()).searchParams.get("slot"), "2");
    await q("Overlay").uncheck();
    await q("Zoom").uncheck();
    const saved = page.url();
    await page.reload();
    await wait(4);
    assert.equal(page.url(), saved);
    await page.locator('[data-tab="lab"]').click();
    await q("Pose").selectOption("unclear");
    assert.equal(await q("StateB").innerText(), "Withheld");
    await q("Reset").click();
    assert.equal(await q("StateB").innerText(), "Hard hat candidate");
    await q("Signal").selectOption("conflict");
    assert.match(await q("StateB").innerText(), /Conflict/);
    await page.goBack();
    await wait(4);
    assert.equal(page.url(), saved);
    await page.locator('[data-tab="study"]').click();
    await q("Primary").waitFor();
    const totals = require("../outputs/ceiling.json").results;
    const links = {
      orientation: [
        ["focus", "band"],
        ["focus", "axis"],
      ],
      direction: [
        ["focus", "upright"],
        ["focus", "axis"],
      ],
      permissive: [
        ["focus", "band"],
        ["focus", "box"],
      ],
      whole: [
        ["full", "band"],
        ["full", "axis"],
      ],
      crop: [
        ["full", "band"],
        ["focus", "band"],
      ],
    };
    const tests = await page.evaluate(() => {
      const pick = (k, v) => {
        const e = document.getElementById("cStudy" + k);
        e.value = v;
        e.dispatchEvent(new Event("change"));
      };
      const texts = (k) =>
        Array.from(document.querySelectorAll("#cAnalysis " + k)).map((e) =>
          Number(e.textContent),
        );
      const rows = [];
      for (const variant of ["native", "half", "roll"]) {
        pick("condition", variant);
        for (const model of ["newppe", "ppe", "rf"]) {
          pick("detector", model);
          for (const label of ["helmet", "noHelmet"]) {
            pick("target", label);
            for (const pair of [
              "orientation",
              "direction",
              "permissive",
              "whole",
              "crop",
            ]) {
              pick("pair", pair);
              rows.push({
                variant,
                model,
                label,
                pair,
                hits: texts(".c-hero strong"),
                bins: texts(".c-bins dd"),
                funnel: texts(".c-f-step strong"),
                blocks: texts(".c-block-table:first-of-type td"),
              });
            }
          }
        }
      }
      return rows;
    });
    assert.equal(tests.length, 90);
    const bins = (v) => ["both", "loss", "gain", "neither"].map((k) => v[k]);
    for (const x of tests) {
      const t = totals[x.variant],
        arms = links[x.pair].map(([v, r]) => t.arms[x.model][v][r][x.label]);
      assert.deepEqual(
        x.hits,
        arms.map((q) => q.hit),
      );
      assert.deepEqual(x.bins, bins(t.paired[x.model][x.pair][x.label]));
      assert.deepEqual(
        x.funnel,
        ["loose", "raw", "accepted", "ranked", "chosen", "hit"].flatMap((k) =>
          arms.map((a) => a[k]),
        ),
      );
      assert.deepEqual(
        x.blocks,
        t.blocks.flatMap((b) => bins(b[x.model][x.pair][x.label])),
      );
    }
    await q("Primary").click();
    await page.locator("#demo-menu").locator("#locale").selectOption("ja");
    await page.waitForFunction(() => document.documentElement.lang === "ja");
    assert.equal(await q("Studycondition").inputValue(), "native");
    await goto("view=local&source=camera");
    assert.equal(await q("Source").inputValue(), "camera");
    assert(await q("Start").isEnabled());
    await goto("view=scene&sample=%3Cscript%3E&at=9999&model=junk");
    await wait(11);
    assert.equal(await q("Model").inputValue(), "ppe");
    await page.setViewportSize({ width: 390, height: 844 });
    await q("Config").click();
    await q("View").selectOption("full");
    await q("Config").click();
    await page.locator("#demo-menu").locator("#locale").selectOption("ko");
    await page.waitForFunction(() => document.documentElement.lang === "ko");
    assert.equal(await q("View").inputValue(), "full");
    assert.deepEqual(errors, []);
    assert.deepEqual(unexpected, []);
    console.log(
      browser.browserType().name(),
      browser.version(),
      "12 timestamps, 4 examples, 90 comparisons, navigation, input isolation and language switching passed.",
    );
  } finally {
    await browser.close();
  }
}
verify();
if (process.argv[2])
  ui(new URL(process.argv[2])).catch((err) => {
    console.error(err);
    process.exitCode = 1;
  });
