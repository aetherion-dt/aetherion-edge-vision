// Re-count the published pilot and verify the teaching view in a disposable browser.
"use strict";
const assert = require("node:assert/strict"),
  path = require("node:path"),
  fs = require("node:fs");
const { execFileSync } = require("node:child_process");
const root = path.resolve(__dirname, "..");
const C = require("../plume-core.js"),
  assets = require("../outputs/plume-assets.json"),
  study = require("../outputs/plume.json"),
  scenes = require("../outputs/plume-scenes.json");
const base = new URL(process.argv[2] || "http://127.0.0.1:8787/");
assert(
  base.protocol === "http:" &&
    base.hostname === "127.0.0.1" &&
    base.pathname === "/" &&
    !base.search &&
    !base.hash &&
    !base.username &&
    !base.password,
);
function pure() {
  const table = JSON.parse(
    execFileSync(
      process.env.PYTHON || "python3",
      [path.join(__dirname, "verify_plume.py"), "--table"],
      { encoding: "utf8" },
    ),
  );
  assert.equal(table.length, 360);
  let rows = 0,
    cross = 0;
  const keys = ["P", "N", "TP", "FP", "TN", "FN", "heldP", "heldN"];
  for (const task of C.tasks) {
    const part = assets.tasks[task],
      pub = study.summary[task];
    for (const cut of C.thresholds)
      for (const step of [1, 5])
        for (let offset = 0; offset < step; offset++) {
          const results = {};
          for (const rule of C.rules)
            for (const model of part.methods) {
              const opt = { cut, rule, step, offset };
              const a = C.evaluate(study.clips, task, model, opt);
              assert.deepEqual(
                {
                  task,
                  model,
                  rule,
                  hz: 5 / step,
                  phase: offset,
                  threshold: cut,
                  ...a.totals,
                },
                table[rows],
              );
              assert.deepEqual(
                Object.keys(a.totals).sort(),
                keys.slice().sort(),
              );
              if (step === 1 && cut === 2500)
                assert.deepEqual(a.totals, pub.results[model][rule]);
              results[model + rule] = a;
              rows++;
            }
          for (const a of Object.values(results))
            for (const b of Object.values(results)) {
              const x = C.compare(a.rows, b.rows),
                y = C.compare(b.rows, a.rows);
              for (const truth of ["pos", "neg"]) {
                assert.equal(
                  Object.values(x[truth]).reduce((u, v) => u + v, 0),
                  a.totals[truth === "pos" ? "P" : "N"],
                );
                assert.equal(x[truth].loss, y[truth].gain);
                assert.equal(x[truth].held, y[truth].held);
              }
              cross++;
            }
          if (step === 1 && cut === 2500) {
            for (const key of ["primaryPair", "sizeControl"]) {
              const [a, b] = part[key];
              assert.deepEqual(
                C.compare(
                  results[a + "confirm"].rows,
                  results[b + "confirm"].rows,
                ),
                pub[key],
              );
            }
            for (const m of part.methods)
              assert.deepEqual(
                C.compare(
                  results[m + "single"].rows,
                  results[m + "confirm"].rows,
                ),
                pub.persistence[m],
              );
          }
        }
  }
  assert.equal(rows, 360);
  assert.equal(cross, 3600);
  assert.throws(() => C.observe([-2], "2500", "single"));
  assert.equal(C.observe([2500, -1, 2500], 2500, "confirm").verdict, 1);
  assert.equal(C.observe([2500, -1, -1, 2500], 2500, "confirm").verdict, -1);
  assert.equal(C.observe([2500, 0, -1, 2500], 2500, "confirm").verdict, 0);
  assert.throws(() => C.layout(0, 3, 640));
  const g = C.layout(960, 540, 640);
  assert.deepEqual([g.width, g.height, g.x, g.y], [640, 360, 0, 140]);
  const two = { anchors: 3, size: 640, outputs: ["smoke", "flame"] };
  const cols = new Float32Array([
    260, 320, 0, 210, 240, 30, 40, 120, 50, 40, 100, 10, 0.25, 0.16, 1, 0.25,
    0.51, 0,
  ]);
  const test = { dims: [1, 6, 3], data: cols };
  const out = C.decode(test, g, two);
  assert.deepEqual(out.smoke, [2500, 360, 75, 420, 135]);
  assert.deepEqual(out.flame, [5099, 390, 75, 570, 225]);
  cols[2] = Infinity;
  assert.throws(() => C.decode(test, g, two));
  console.log(rows, "conditions agree with Python,", cross, "paired checks");
}
async function pageCheck(browser) {
  const p = await browser.newPage({
    locale: "ko-KR",
    reducedMotion: "reduce",
    viewport: { width: 1410, height: 960 },
  });
  p.setDefaultTimeout(17000);
  const faults = [],
    seen = [],
    get = (id) => p.locator("#pl" + id);
  let bad = "";
  await p.route("**/*", async (route) => {
    const u = new URL(route.request().url());
    if (["data:", "blob:"].includes(u.protocol)) return route.continue();
    if (
      route.request().method() !== "GET" ||
      u.origin !== base.origin ||
      !u.pathname.startsWith(base.pathname) ||
      /(\.onnx|\.wasm|\.pt)$/.test(u.pathname)
    ) {
      faults.push(u.pathname);
      return route.abort();
    }
    seen.push(u.pathname.slice(base.pathname.length));
    if (bad && u.pathname.endsWith(bad))
      return route.fulfill({
        status: 200,
        contentType: "application/json",
        body: "{}",
      });
    return route.continue();
  });
  p.on("pageerror", (e) => faults.push(e.message));
  const go = (q) => p.goto(new URL("plume.html?lang=en&" + q, base).href);
  await go("view=study&task=flame");
  await get("Probe").waitFor();
  assert(
    !seen.some((f) => f.endsWith(".mp4") || f.endsWith("plume-worker.js")),
  );
  const read = async () =>
    p.evaluate(() =>
      ["A", "B"].map((k) =>
        Array.from(
          document.querySelectorAll("#pl" + k + "Stats .pl-rate b"),
          (n) => n.textContent.replaceAll(" ", ""),
        ),
      ),
    );
  assert.deepEqual(await read(), [
    ["11/11", "15/16"],
    ["11/11", "2/16"],
  ]);
  let matched = 0;
  for (const task of C.tasks) {
    await p.locator('[data-task="' + task + '"]').click();
    const [m1, m2] = assets.tasks[task].primaryPair;
    for (const cut of C.thresholds)
      for (const rule of C.rules) {
        await get("Cut").selectOption((cut / 10000).toFixed(2));
        await get("StRule").selectOption(rule);
        for (const step of [1, 5]) {
          await get("Rate").selectOption(String(step));
          for (let offset = 0; offset < step; offset++) {
            if (step === 5) await get("Phase").selectOption(String(offset));
            const q = { cut, rule, offset, step };
            const ref = [m1, m2].map((model) => {
              const v = C.evaluate(study.clips, task, model, q).totals;
              return [v.TP + "/" + v.P, v.FP + "/" + v.N];
            });
            assert.deepEqual(await read(), ref);
            matched++;
          }
        }
      }
  }
  await p.locator("[data-preset=primary]").click();
  await get("Filter").selectOption("gaps");
  assert.equal(await get("TraceList").locator("button").count(), 1);
  assert.equal(
    await get("TraceList").locator("button").getAttribute("data-row"),
    "S+02",
  );
  await get("Probe").fill("0");
  await get("Filter").selectOption("neg");
  await p.locator('[data-row="S-09"]').click();
  assert.match(await get("ProbePanel").innerText(), /748/);
  await get("Shift2").click();
  await p.waitForFunction(() => {
    const q = new URL(location.href).searchParams;
    return q.get("phase") === "2" && q.get("row") === "S-09";
  });
  await p.reload();
  await get("Probe").waitFor();
  assert.equal(await get("Phase").inputValue(), "2");
  assert.equal(
    await p.locator('[data-row="S-09"]').getAttribute("aria-pressed"),
    "true",
  );
  await p.locator("[data-preset=rule]").click();
  assert.equal(
    await get("ASelect").inputValue(),
    await get("BSelect").inputValue(),
  );
  assert.deepEqual(await get("ASub").innerText(), "One hit");
  assert.deepEqual(await get("BSub").innerText(), "Two of three");
  await p.locator("[data-preset=size]").click();
  assert.equal(await get("ASelect").inputValue(), "viewer640");
  await p.locator("[data-tab=scene]").click();
  const wait = async (key, n) =>
    p.waitForFunction(
      ({ key, n }) =>
        plAShade.hidden &&
        plScene.value === key &&
        plFrame.textContent.includes("frame " + n * 4 + " "),
      { key, n },
    );
  await wait("windsor", 15);
  await p.locator("[data-preset=primary]").click();
  let ticks = 0;
  for (const name of assets.scenes) {
    await p.locator('[data-clip="' + name + '"]').click();
    await wait(name, 15);
    const shots = scenes.clips[name];
    for (const n of [0, 4, shots.frames / 4 - 1]) {
      await get("Seek").fill(String(n));
      await wait(name, n);
      for (const [i, m] of ["smoke", "viewer"].entries()) {
        const expected = (shots.scores[m].smoke[n][0] / 10000).toFixed(4);
        assert.equal(
          await get((i ? "B" : "A") + "Result")
            .locator("b")
            .textContent(),
          expected,
        );
      }
      ticks++;
    }
  }
  await p.locator('[data-clip="windsor"]').click();
  await wait("windsor", 15);
  await get("Play").click();
  await p.waitForFunction(() => Number(plSeek.value) > 18);
  await get("Play").click();
  await get("Seek").fill("15");
  await wait("windsor", 15);
  await get("Overlay").click();
  const identical = () =>
    p.evaluate(() => plACanvas.toDataURL() === plBCanvas.toDataURL());
  assert(await identical());
  await get("Overlay").click();
  assert(!(await identical()));
  await get("Center").click();
  assert.equal(
    await p.locator('[data-z="2"]').getAttribute("aria-pressed"),
    "true",
  );
  await get("ACanvas").focus();
  await p.keyboard.press("ArrowDown");
  await p.locator("[data-tab=study]").click();
  await p.goBack();
  await wait("windsor", 15);
  assert.equal(
    await p.locator('[data-z="2"]').getAttribute("aria-pressed"),
    "true",
  );
  await get("UseLive").click();
  assert.equal(await get("BSelect").inputValue(), "viewer");
  assert(await get("Start").isDisabled());
  assert(!seen.includes("plume-worker.js"));
  await p.goBack();
  await wait("windsor", 15);
  await p.locator("[data-tab=local]").click();
  assert(await get("Start").isEnabled());
  assert(!seen.includes("plume-worker.js"));
  await get("BSelect").selectOption("viewer");
  assert(await get("Start").isDisabled());
  await p.locator("[data-graph=viewer]").setInputFiles({
    name: "wrong.onnx",
    mimeType: "application/octet-stream",
    buffer: Buffer.from("wrong"),
  });
  assert(await get("Start").isDisabled());
  assert(!seen.includes("plume-worker.js"));
  bad = "outputs/plume.json";
  await go("view=study");
  await get("Recount").waitFor();
  assert.equal(await get("AStats").innerText(), "");
  bad = "";
  await get("Recount").click();
  await get("Probe").waitFor();
  bad = "media/windsor.mp4";
  await p.locator("[data-tab=scene]").click();
  await p.waitForFunction(() => plPlay.textContent.trim() === "Try again");
  assert.equal(await get("AResult").locator("b").textContent(), "—");
  bad = "";
  await get("Play").click();
  await wait("windsor", 15);
  assert.deepEqual(faults, []);
  console.log(
    browser.browserType().name(),
    matched,
    "primary sensitivity checks,",
    ticks,
    "teaching instants, navigation, checksum errors and recovery",
  );
}
(async () => {
  pure();
  if (process.env.NO_BROWSER === "yes") return;
  const { chromium, webkit } = require("playwright-core");
  const b = await (process.env.ENGINE === "webkit"
    ? webkit.launch({ headless: true })
    : chromium.launch({ channel: "chrome", headless: true }));
  try {
    await pageCheck(b);
  } finally {
    await b.close();
  }
})().catch((e) => {
  console.error(e);
  process.exitCode = 1;
});
