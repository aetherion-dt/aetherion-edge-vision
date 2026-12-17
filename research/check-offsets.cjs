// Unit checks run without a server. Optional browser checks use only the two
// published excerpts and a loopback server. No camera or personal files.
"use strict";
const root = require("node:path").resolve(__dirname, "..");
const path = require("node:path");
const fs = require("node:fs");
const assert = require("node:assert/strict");
const digest = (f) =>
  require("node:crypto")
    .createHash("sha256")
    .update(fs.readFileSync(path.join(root, f)))
    .digest("hex");
const H = require("../offsets-core.js");
const media = require("../outputs/offsets-media.json");
const report = require("../outputs/offsets.json");
const names = { a: "media/offsets/a.mp4", b: "media/offsets/b.mp4" };
function verify() {
  assert.equal(digest("outputs/offsets-media.json"), H.media);
  assert.equal(digest("outputs/offsets.json"), H.audit);
  assert.equal(digest("browser-models.json"), H.models);
  H.validateMedia(media);
  for (const k of H.cameras)
    assert.equal(digest(names[k]), media.views[k].sha256);
  for (let at = 310; at < 470; at++) {
    for (let shift = -80; shift <= 80; shift++) {
      const p = H.pair(at, shift);
      for (const k of H.cameras) {
        assert.ok(3 * p[k] < media.views[k].frames && p[k] >= 0);
        assert.equal(
          3 * p[k] + media.views[k].start,
          p[k === "a" ? "frameA" : "frameB"],
        );
      }
      const state = H.decodeQuery(
        "?at=" + at / 10 + "&clock=custom&shift=" + shift / 10,
      );
      assert.deepEqual(H.decodeQuery(H.encodeQuery(state, "ko")), state);
    }
  }
  assert.throws(() => H.pair(310, -81));
  assert.throws(() => H.pair(470, 1));
  assert.equal(H.decodeQuery("?at=30&clock=__proto__").shift, 60);
  assert.equal(H.decodeQuery("?at=46.99&shift=-9&clock=custom").at, 360);
  assert.equal(
    H.encodeQuery(
      { ...H.decodeQuery("?view=local"), at: 125, shift: 18 },
      "en",
    ),
    "?lang=en&view=local",
  );
  assert.deepEqual(H.localLimits(16, 32, -20), [20, 159]);
  assert.deepEqual(H.localLimits(16, 32, 200), [0, 119]);
  assert.equal(H.localLimits(1, 1, -10), null);
  assert.throws(() => H.localLimits(Infinity, 1, 1));
  for (const cohort of Object.keys(report.results)) {
    for (const tolerance of [15, 30, 60]) {
      for (const turn of [0, 75, 150, 225]) {
        const s = H.decodeQuery(
          "?view=study&cohort=" +
            cohort +
            "&tolerance=" +
            tolerance +
            "&turn=" +
            turn,
        );
        const { t, c } = H.studyRow(report, s);
        assert.equal(t.pairs, c.wins + c.ties + c.losses);
        assert(t.noInput <= t.empty);
        if (cohort === "zero")
          assert(t.elapsed === t.filename && t.elapsed === t.written);
      }
    }
  }
  const dense = new Float32Array(84 * 8400);
  for (let i = 0; i < 4; i++) {
    for (const [j, v] of [128 + i, 192, 64, 48].entries())
      dense[j * 8400 + i] = v;
    dense[(4 + (i === 2 ? 5 : i === 3 ? 0 : 2)) * 8400 + i] = 0.9 - i * 0.02;
  }
  dense[6 * 8400 + 3] = 0.8;
  const layout = require("../focus-pixels.js").layout([0, 0, 320, 192]);
  const rows = H.detect("vehicle", dense, [1, 84, 8400], layout);
  assert.deepEqual(
    rows.map((r) => r.cls),
    [2, 5],
  );
  assert.deepEqual(rows[0].box, [48, 20, 80, 44]);
  const flat = new Float32Array(1800);
  flat.set([
    96, 168, 160, 216, 0.9, 2, 97, 168, 161, 216, 0.88, 2, 98, 168, 162, 216,
    0.86, 5, 99, 168, 163, 216, 0.82, 0,
  ]);
  assert.deepEqual(H.detect("scale", flat, [1, 300, 6], layout), rows);
  assert.throws(() => H.detect("vehicle", flat, [1, 300, 6], layout));
  console.log(
    "25,760 tick and offset combinations, 36 study settings and both detector layouts",
  );
}
async function trial(url) {
  const base = new URL(url);
  assert(
    base.protocol === "http:" &&
      base.hostname === "127.0.0.1" &&
      base.pathname === "/" &&
      !base.username &&
      !base.password &&
      !base.search &&
      !base.hash,
  );
  const { chromium, webkit } = require("playwright-core");
  const b = await (process.env.ENGINE === "webkit"
    ? webkit.launch()
    : chromium.launch({ channel: "chrome" }));
  const errors = [],
    requests = [];
  try {
    const p = await b.newPage({
      viewport: { width: 390, height: 844 },
      locale: "en-US",
      serviceWorkers: "block",
      reducedMotion: "reduce",
    });
    const g = async (query) =>
      p.goto(new URL("offsets.html" + query, base).href);
    p.setDefaultTimeout(20000);
    p.on("pageerror", (e) => errors.push(e.message));
    p.on("response", (r) => {
      if (r.status() >= 400) errors.push(r.status());
    });
    await p.route("**/*", (route) => {
      const request = route.request(),
        u = new URL(request.url());
      if (u.protocol === "blob:" || u.protocol === "data:")
        return route.continue();
      if (
        u.origin !== base.origin ||
        request.method() !== "GET" ||
        request.postData() !== null
      ) {
        errors.push("Unexpected request");
        return route.abort();
      }
      requests.push(u.pathname);
      return route.continue();
    });
    const expectPair = async (a, d) =>
      p.waitForFunction(
        ([x, y]) => {
          const pair = document.getElementById("oScreens");
          return (
            !document.getElementById("oDesk").hidden &&
            pair.getAttribute("aria-busy") === "false" &&
            pair.dataset.at === String(x) &&
            pair.dataset.shift === String(y)
          );
        },
        [a, d],
      );
    const change = async (name, n) =>
      p.locator("#o" + name).evaluate((node, value) => {
        node.value = value;
        node.dispatchEvent(new Event("input", { bubbles: true }));
      }, n);
    await g("?lang=en&view=study");
    await p.locator("#oBars b").first().waitFor();
    assert(
      !requests.some((n) => /\.(mp4|onnx|wasm)$|worker|offsets-media/.test(n)),
    );
    for (const cohort of ["comparison", "zero", "discovery"]) {
      await p.locator("#oCohort").selectOption(cohort);
      for (const tolerance of [15, 30, 60]) {
        await p.locator("#oTolerance").selectOption(String(tolerance));
        for (const turn of [75, 150, 225, 0]) {
          await p.locator("#oTurn").selectOption(String(turn));
          const { t } = H.studyRow(report, { cohort, tolerance, turn });
          const counts = await p.locator("#oBars b").allTextContents();
          assert.deepEqual(
            counts.map((v) => Number(v.replaceAll(",", ""))),
            [t.filename, t.elapsed, t.written],
          );
          assert.equal(
            await p.locator("#oGrid").isVisible(),
            tolerance === 30 && turn === 0,
          );
        }
      }
    }
    await p.locator("[data-tab=pair]").click();
    await expectPair(360, 60);
    await p.locator("[data-clock=filename]").click();
    await expectPair(360, -60);
    await p.locator("#oCanvasA").press("Enter");
    await p.locator("#oCanvasA").press("ArrowLeft");
    assert.equal(
      await p.locator("#oCanvasA").getAttribute("aria-pressed"),
      "true",
    );
    await p.locator("#oCanvasA").press("Escape");
    assert.equal(
      await p.locator("#oCanvasA").getAttribute("aria-pressed"),
      "false",
    );
    await change("Time", 466);
    await p.locator("#oPlay").click();
    await expectPair(469, -60);
    await p.locator("#oPlay").click();
    await p.waitForFunction(
      () => Number(document.getElementById("oScreens").dataset.at) < 469,
    );
    await p.locator("#oPlay").click();
    await change("Time", 380);
    await expectPair(380, -60);
    await p.locator("#demo-menu").locator("#locale").selectOption("ja");
    await p.locator("[data-tab=local]").click();
    await p.goBack();
    await expectPair(380, -60);
    assert.equal(await p.getAttribute("html", "lang"), "ja");
    await p.goForward();
    await p.locator("#oFileA").waitFor({ state: "attached" });
    const baseline = requests.length;
    await p.setInputFiles("#oFileA", path.join(root, names.a));
    await p.setInputFiles("#oFileB", path.join(root, names.b));
    await expectPair(0, 0);
    await change("Time", 50);
    await change("Shift", 20);
    await expectPair(50, 20);
    await p.locator("#oSwap").click();
    await expectPair(70, -20);
    await change("Shift", 600);
    assert(await p.locator("#oScreens").isHidden());
    await p.locator("#oReset").click();
    await expectPair(0, 0);
    assert.equal(requests.length, baseline);
    assert.equal(new URL(p.url()).search, "?lang=ja&view=local");
    assert(await p.locator("#oShare").isHidden());
    await p.locator("#oClear").click();
    assert(await p.locator("#oDesk").isHidden());
    assert.equal(requests.length, baseline);
    assert(!requests.some((n) => /\.onnx|\.wasm|worker/.test(n)));
    await p.locator("[data-tab=pair]").click();
    await expectPair(360, 60);
    if (process.env.INFER === "1") {
      assert(
        (await p.locator("meta[name=edge-local]").count()) === 1,
        "Use offline.py with the offsets profile",
      );
      await p.locator("#oRun").click();
    }
    await p.locator("#oNext").click();
    await expectPair(361, 60);
    assert(await p.locator("#oResults").isHidden());
    if (process.env.INFER === "1") {
      assert(
        (await p.locator("meta[name=edge-local]").count()) === 1,
        "Use offline.py with the offsets profile",
      );
      await p.locator("#oRun").click();
      await p.locator("#oLayer").waitFor({ timeout: 90000 });
      assert.equal(await p.locator("#oCounts button").count(), 2);
      for (const k of H.detectors) {
        await p.locator('#oLayers [data-key="' + k + '"]').click();
        assert.equal(
          await p
            .locator('#oCounts [data-key="' + k + '"]')
            .getAttribute("aria-pressed"),
          "true",
        );
      }
      await p.locator("#oShift").press("ArrowLeft");
      await expectPair(361, 59);
      assert(await p.locator("#oLayer").isHidden());
      assert(await p.locator("#oResults").isHidden());
      assert.equal(await p.locator("#oCounts button").count(), 0);
      await p.locator("#oRun").click();
      await p.locator("#oLayer").waitFor({ timeout: 90000 });
      await p.locator("#oStop").click();
      assert(await p.locator("#oResults").isHidden());
    }
    assert.deepEqual(errors, []);
    console.log(
      b.browserType().name(),
      b.version(),
      "study, history, controls, privacy and invalidation passed",
    );
  } finally {
    await b.close();
  }
}
verify();
if (process.argv[2])
  trial(process.argv[2]).catch((e) => {
    console.error(e);
    process.exitCode = 1;
  });
