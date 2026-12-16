// Use an offline study server for the three-model replay. All images stay in the tab.
const assert = require("node:assert/strict");
const { chromium } = require("playwright-core");
const { views, crops } = require("../campus-core.js");

async function configure(p) {
  await p.addInitScript(() => {
    const W = window.Worker;
    window.localChecks = {
      devices: 0,
      begun: 0,
      snapshots: [],
      errors: [],
      disposed: 0,
    };
    window.Worker = class extends W {
      constructor(url, options) {
        super(url, options);
        ++localChecks.begun;
        this.addEventListener("message", (e) => {
          const r = e.data;
          if (r?.type === "result") localChecks.snapshots.push(r);
          if (r?.type === "error") localChecks.errors.push(r.phase);
        });
      }
      terminate() {
        ++localChecks.disposed;
        super.terminate();
      }
    };
    for (const k of ["getUserMedia", "enumerateDevices"])
      if (navigator.mediaDevices)
        navigator.mediaDevices[k] = async () => {
          ++localChecks.devices;
          throw Error("No cameras");
        };
  });
}
async function run(p, model, pair) {
  await p.click("#cp-model-" + model);
  await p.selectOption("#cp-pair", pair);
  const before = await p.evaluate(() => window.localChecks.snapshots.length);
  assert(await p.isEnabled("#cp-run"));
  await p.click("#cp-run");
  await p.waitForFunction(
    () =>
      document.querySelector("#cp-board").dataset.type === "actual" ||
      document.querySelector("#cp-runtime").textContent ===
        window.CampusLabels.liveError[
          ["en", "ko", "ja"].indexOf(document.documentElement.lang)
        ],
    null,
    { timeout: 127000 },
  );
  const status = await p.innerText("#cp-runtime");
  const report = await p.evaluate(() => window.localChecks);
  assert.equal(report.devices, 0);
  assert.deepEqual(report.errors, []);
  assert.equal(report.snapshots.length, before + 1, status);
  const m = report.snapshots.at(-1),
    layouts = pair.split("-");
  assert.deepEqual(
    [m.model, m.provider, m.cut, m.calls],
    [model, "WASM", 0.35, 2 * layouts.reduce((s, k) => s + crops(k).length, 0)],
  );
  assert.equal(m.values.length, 2);
  assert.match(status, /WASM/);
  for (const results of m.values) {
    assert.deepEqual(
      results.map((item) => item.layout),
      layouts,
    );
    for (const { boxes, ms } of results) {
      assert(ms > 0 && Number.isFinite(ms));
      for (const [x, y, r, d, score] of boxes)
        assert(
          x >= 0 &&
            x < r &&
            r <= 1 &&
            y >= 0 &&
            y < d &&
            d <= 1 &&
            score >= 0.35 &&
            score <= 1,
        );
    }
  }
  const wanted = m.values.flat().map((v) => v.boxes.length);
  assert.deepEqual(
    await p
      .locator(".cp-read strong")
      .evaluateAll((a) => a.map((e) => +e.textContent)),
    wanted,
  );
  assert.equal(await p.locator("#cp-board canvas").count(), 4);
  assert.equal(await p.locator("#cp-board .cp-layer").count(), 4);
  const proof = await p.evaluate(() => {
    const frames = [...document.querySelectorAll("#cp-board canvas")];
    return frames.map((e) => {
      const px = e
        .getContext("2d", { willReadFrequently: true })
        .getImageData(0, 0, e.width, e.height).data;
      const rgb = e.dataset.mark === "0" ? [141, 199, 255] : [100, 255, 206];
      let n = 0;
      for (let i = 0; i < px.length; i += 4)
        if (px[i] === rgb[0] && px[i + 1] === rgb[1] && px[i + 2] === rgb[2])
          n++;
      return n;
    });
  });
  wanted.forEach((n, i) => {
    if (n > 0) assert(proof[i] > 0, "No overlay pixels for " + i);
  });
  return wanted;
}
async function verify(p, base) {
  await p.goto(new URL("campus.html?lang=ko&t=180", base).href);
  await p.waitForSelector("#cp-view-17-x");
  assert.equal(await p.evaluate(() => window.localChecks.begun), 0);
  assert.equal(
    await p.locator('meta[name="edge-study"][content="rtv4"]').count(),
    1,
  );
  const rows = [];
  for (const model of ["vehicle", "scale", "rtv4"]) {
    let first;
    for (const pair of ["full-squares", "halves-grid", "full-squares"]) {
      const want = await run(p, model, pair);
      if (!first) first = want;
      if (pair === "full-squares") assert.deepEqual(want, first);
      rows.push({ model, pair, want });
      for (const [v, n, c] of [
        ["sideA", 2, 2],
        ["sideB", 2, 2],
        ["original", 2, 0],
        ["side", 4, 4],
      ]) {
        await p.click("#cp-overlay-" + v);
        assert.equal(await p.locator("#cp-board canvas").count(), n);
        assert.equal(await p.locator(".cp-layer").count(), c);
      }
      const hash = async () =>
        p.evaluate(() => {
          return [...document.querySelectorAll("#cp-board canvas")].map((c) => {
            let h = 2166136261;
            for (const v of c
              .getContext("2d")
              .getImageData(0, 0, c.width, c.height).data)
              h = Math.imul(h ^ v, 16777619);
            return h;
          });
        });
      const tiles = await hash();
      assert.equal(tiles.length, 4);
      await p.click("#cp-overlay-curtain");
      await p.focus("#cp-split");
      await p.keyboard.press("Home");
      assert.equal(await p.inputValue("#cp-split"), "0");
      assert.deepEqual(await hash(), [tiles[1], tiles[3]]);
      await p.keyboard.press("End");
      assert.equal(await p.inputValue("#cp-split"), "100");
      assert.deepEqual(await hash(), [tiles[0], tiles[2]]);
      const panel = p.locator("#cp-view-24-2");
      await panel.scrollIntoViewIfNeeded();
      const rect = await panel.boundingBox();
      await p.mouse.move(
        rect.x + rect.width * 0.25,
        rect.y + rect.height * 0.5,
      );
      await p.mouse.down();
      await p.mouse.move(
        rect.x + rect.width * 0.67,
        rect.y + rect.height * 0.5,
        { steps: 7 },
      );
      await p.mouse.up();
      assert.equal(await p.inputValue("#cp-split"), "67");
      assert.equal(await p.textContent("#cp-number"), "67%");
      await p.click("#cp-back");
      assert.equal(await p.getAttribute("#cp-board", "data-type"), "pre");
      assert.equal(await p.locator(".cp-layer").count(), 0);
    }
  }
  assert(rows.some((r) => r.want.some((n) => n > 0)));
  const baseState = await p.evaluate(() => window.localChecks);
  assert.equal(baseState.begun, 3);
  assert.equal(baseState.disposed, 2);
  await p.evaluate(() => {
    document.querySelector("#cp-run").click();
    document.querySelector("#cp-after").click();
  });
  assert.equal(await p.textContent("#cp-stamp"), "03:01");
  assert.equal(await p.getAttribute("#cp-board", "data-type"), "pre");
  assert.equal(await p.evaluate(() => window.localChecks.disposed), 3);
  await p.evaluate(() => {
    document.querySelector("#cp-run").click();
    document.querySelector("#cp-run").click();
  });
  assert.equal(await p.evaluate(() => window.localChecks.disposed), 4);
  assert.equal(await p.getAttribute("#cp-board", "data-type"), "pre");
  await run(p, "vehicle", "full-halves");
  await p.selectOption("#cp-cut", "0.65");
  assert.equal(await p.getAttribute("#cp-board", "data-type"), "pre");
  assert.equal(await p.locator(".cp-layer").count(), 0);
  return rows;
}
async function main() {
  const base = new URL(process.argv[2] || "http://127.0.0.1:8787/");
  assert.equal(base.hostname, "127.0.0.1");
  const b = await chromium.launch({ channel: "chrome" });
  try {
    const p = await b.newPage({
      serviceWorkers: "block",
      reducedMotion: "reduce",
    });
    p.setDefaultTimeout(14000);
    const errors = [];
    p.on("pageerror", (e) => errors.push(e.message));
    p.on("response", (r) => {
      if (r.status() >= 400)
        errors.push([r.status(), new URL(r.url()).pathname]);
    });
    await p.context().route("**/*", (r) => {
      const u = new URL(r.request().url());
      if (
        u.protocol === "blob:" ||
        (r.request().method() === "GET" && u.origin === base.origin)
      )
        return r.continue();
      errors.push([r.request().method(), u.origin]);
      return r.abort();
    });
    await configure(p);
    const rows = await verify(p, base);
    assert.deepEqual(errors, []);
    console.log(
      "Local WASM study, models 3, layouts",
      views.length,
      "verified paired runs",
      rows.length,
      "and cancellation",
    );
  } finally {
    await b.close();
  }
}
module.exports = { configure, run, verify };
if (require.main === module)
  main().catch((e) => {
    console.error(e);
    process.exitCode = 1;
  });
