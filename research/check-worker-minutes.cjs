// Local browser check. The reader loads recorded counts only and must not start inference.
const assert = require("node:assert/strict");
const fs = require("node:fs");
const { chromium } = require("playwright-core");
const report = require("../outputs/worker-endurance.json");
const metrics = ["shown", "fresh", "delay", "update"];
const clocks = ["frame", "playhead"];
const tests = ["poseGap", "visible", "new", "otherGaps"];
const sum = (a) => a.reduce((n, v) => n + v, 0);
function expected(row, k, l) {
  if (k === "shown") {
    const n = row.pose?.shown,
      d = row.pose?.eligible;
    if (!d) return "—";
    if (n && 2000 * n < d) return "<0.1%";
    if (n !== d && 2000 * (d - n) <= d) return ">99.9%";
    return ((n / d) * 100).toFixed(1) + "%";
  }
  if (k === "fresh") return row.pose ? row.pose.new.toLocaleString(l) : "—";
  if (k === "delay")
    return row.latencyUS ? (row.latencyUS.p95 / 1000).toFixed(1) + " ms" : "—";
  return sum(row.updates).toLocaleString(l);
}
function verifyExport(text) {
  const [labels, ...rows] = text
    .trimEnd()
    .split(/\r?\n/)
    .map((s) => s.split(","));
  assert.equal(labels.length, 72);
  assert.equal(new Set(labels).size, 72);
  assert.equal(rows.length, 120);
  const flag = (v) => (typeof v === "boolean" ? Number(v) : null);
  const norm = (v) => (v == null ? "" : String(v));
  for (const [j, values] of rows.entries()) {
    const r = report.runs[Math.floor(j / 30)],
      m = r.minutes[j % 30];
    const out = {
      run: r.slot,
      pair: r.block,
      workers: r.workers,
      minute: (j % 30) + 1,
      start_s: 60 * (j % 30),
      end_s_exclusive: 60 * ((j % 30) + 1),
      reference_run: m.baselineSlot,
      paired: m.unpaired ? 0 : 1,
      criteria_met: m.passed,
      required: 16,
      pass: Number(m.met),
      eligible: m.pose?.eligible,
      visible: m.pose?.shown,
      new_scores: m.pose?.new,
      reused: m.pose?.reused,
      capture_p50_us: m.latencyUS?.p50,
      capture_p95_us: m.latencyUS?.p95,
      overlap_us: m.overlapUS,
      pose_gap_pass: flag(m.timing?.poseGap),
      visible_pass: flag(m.timing?.visible),
      new_pass: flag(m.timing?.new),
      other_gaps_pass: flag(m.timing?.otherGaps),
    };
    const names = ["fire", "vehicle", "ppe", "pose"];
    names.forEach((k, i) => {
      out[k + "_updates"] = m.updates[i];
      out[k + "_loops"] = m.cuts[i];
      out[k + "_discards"] = m.discards[i];
      for (const clock of clocks)
        out[k + "_" + clock + "_gap_p95_us"] = m[clock]?.[i]?.gapP95US;
    });
    for (const clock of clocks) {
      names.slice(0, 3).forEach((k, i) => {
        const v = m[clock]?.[i],
          name = clock + "_" + k + "_";
        out[name + "span_us"] = v?.spanUS;
        out[name + "one_us"] = v?.oneUS;
        out[name + "two_us"] = v?.twoUS;
        out[name + "keep_one"] = flag(v?.keptOne);
        out[name + "keep_two"] = flag(v?.keptTwo);
      });
    }
    assert.deepEqual(labels.slice().sort(), Object.keys(out).sort());
    assert.deepEqual(
      values,
      labels.map((k) => norm(out[k])),
    );
  }
}
async function check(page, base, l) {
  const target = new URL(
    "timing.html?lang=" +
      l +
      "&longRun=2&longMinute=1&longMeasure=shown#worker-minutes",
    base,
  );
  await page.goto(target.href);
  await page.waitForSelector("#swap-8", { state: "attached" });
  const root = page.locator("#worker-minutes");
  await root.locator("#wm-csv").waitFor();
  await page.waitForFunction(
    (s) =>
      document
        .querySelector(".wm-foot a")
        ?.href.endsWith("worker-endurance" + s + ".md"),
    l === "en" ? "" : "." + l,
  );
  const tags = await root
    .locator(".wm-cell")
    .evaluateAll((nodes) =>
      nodes.map((n) => [n.dataset.wmSlot, n.dataset.wmMinute, n.dataset.good]),
    );
  assert.deepEqual(
    tags,
    report.runs.flatMap((r) =>
      r.minutes.map((m) => [String(r.slot), String(m.minute), String(m.met)]),
    ),
  );
  assert.deepEqual(
    await root
      .locator(".wm-tally")
      .evaluateAll((arr) => arr.map((e) => e.parentElement.dataset.good)),
    [1, 2].map((i) => String(report.totals[i].sustained)),
  );
  const pressed = root.locator('.wm-cell[aria-pressed="true"]');
  await pressed.focus();
  await page.keyboard.press("End");
  assert.equal(await pressed.getAttribute("data-wm-minute"), "30");
  await page.keyboard.press("ArrowLeft");
  assert.equal(await pressed.getAttribute("data-wm-minute"), "29");
  await page.keyboard.press("ArrowUp");
  assert.equal(await pressed.getAttribute("data-wm-slot"), "1");
  await page.keyboard.press("ArrowDown");
  assert.equal(await pressed.getAttribute("data-wm-slot"), "2");
  await page.keyboard.press("Home");
  assert.equal(await pressed.getAttribute("data-wm-minute"), "1");
  await root.locator("#wm-ahead").click();
  assert.equal(await pressed.getAttribute("data-wm-minute"), "2");
  await root.locator("#wm-back").click();
  assert.equal(await pressed.getAttribute("data-wm-minute"), "1");
  assert.equal(
    await page.evaluate(() => document.activeElement.id),
    "wm-ahead",
  );
  await root.locator('[data-wm-side="1"]').click();
  assert.equal(await pressed.getAttribute("data-wm-slot"), "1");
  const next = report.runs
    .filter((r) => r.workers === 1)
    .flatMap((r) => r.minutes)
    .find((m) => !m.met && (m.slot !== 1 || m.minute !== 1));
  if (next) {
    await root.locator("#wm-skip").click();
    assert.equal(await pressed.getAttribute("data-wm-slot"), String(next.slot));
    assert.equal(
      await pressed.getAttribute("data-wm-minute"),
      String(next.minute),
    );
  } else assert(await root.locator("#wm-skip").isDisabled());
  for (const id of ["wm-coverage", "wm-more"])
    await root.locator("#" + id + " summary").click();
  for (const k of metrics) {
    await root.locator("#wm-metric").selectOption(k);
    for (const r of report.runs) {
      const pair = report.runs
        .filter((x) => x.block === r.block)
        .sort((a, b) => a.workers - b.workers);
      const all = await root.evaluate((el, s) => {
        const q = (x) => el.querySelector(x),
          a = (x) => Array.from(el.querySelectorAll(x));
        const values = [];
        for (let i = 1; i <= 30; i++) {
          q(`.wm-cell[data-wm-slot="${s}"][data-wm-minute="${i}"]`).click();
          values.push({
            open: a("details[open]").length,
            tab: a('.wm-cell[tabindex="0"]').length,
            focused:
              document.activeElement === q('.wm-cell[aria-pressed="true"]'),
            sides: a("[data-wm-side]").map((x) => [
              x.dataset.wmSide,
              x.querySelector("b").textContent,
              x.dataset.good,
              x.getAttribute("aria-pressed"),
            ]),
            decisions: a(".wm-checks .wm-flag").map((e) => e.dataset.good),
            coverage: a(".wm-cov-line .wm-flag").map((e) => e.dataset.good),
            name: q("#wm-picked").textContent,
            clock: q("#wm-metric").value,
            url: location.href,
            live: q("#wm-live").href,
          });
        }
        return values;
      }, r.slot);
      for (const [j, v] of all.entries()) {
        const m = pair.map((x) => x.minutes[j]);
        assert.equal(v.clock, k);
        assert.equal(v.tab, 1);
        assert(v.focused);
        assert.equal(v.open, 2);
        assert(
          v.name.endsWith(
            String(j).padStart(2, "0") +
              ":00–" +
              String(j + 1).padStart(2, "0") +
              ":00",
          ),
        );
        assert.deepEqual(
          v.sides,
          pair.map((x, i) => [
            String(x.slot),
            expected(m[i], k, l),
            String(m[i].met),
            String(x.slot === r.slot),
          ]),
        );
        const flags = [
          "poseGap",
          "otherGaps",
          "visible",
          "new",
          "allCoverage",
        ].flatMap((key) =>
          m.map((row) => {
            if (row.passed == null) return "missing";
            if (key !== "allCoverage") return String(row.timing[key]);
            return String(
              row.passed === 12 + tests.filter((t) => row.timing[t]).length,
            );
          }),
        );
        assert.deepEqual(v.decisions, flags);
        const expectedFlags = [];
        for (const clock of clocks)
          for (let c = 0; c < 3; c++)
            for (const row of m) {
              if (row.unpaired) expectedFlags.push("missing", "missing");
              else
                expectedFlags.push(
                  String(row[clock][c].keptOne),
                  String(row[clock][c].keptTwo),
                );
            }
        assert.deepEqual(v.coverage, expectedFlags);
        const here = new URL(v.url),
          live = new URL(v.live);
        assert.equal(here.hash, "#worker-minutes");
        assert.deepEqual(
          ["lang", "longRun", "longMinute", "longMeasure"].map((key) =>
            here.searchParams.get(key),
          ),
          [l, String(r.slot), String(j + 1), k],
        );
        assert(
          live.pathname.endsWith("dispatch.html") &&
            live.origin === target.origin &&
            !live.searchParams.has("measure"),
        );
        assert.deepEqual(
          ["lang", "clip", "study", "workers", "feeds", "basis", "block"].map(
            (key) => live.searchParams.get(key),
          ),
          [
            l,
            "cadence",
            "workers",
            String(r.workers),
            "1234",
            "frame",
            String(r.block),
          ],
        );
      }
    }
  }
  const last = page.url();
  await page.reload();
  await root.locator("#wm-csv").waitFor();
  assert.equal(page.url(), last);
  assert.equal(await pressed.getAttribute("data-wm-slot"), "4");
  assert.equal(await pressed.getAttribute("data-wm-minute"), "30");
  assert.equal(await root.locator("#wm-metric").inputValue(), "update");
  const [download] = await Promise.all([
    page.waitForEvent("download"),
    root.locator("#wm-csv").click(),
  ]);
  assert.equal(download.suggestedFilename(), "worker-minutes.csv");
  const text = fs.readFileSync(await download.path(), "utf8");
  verifyExport(text);
  await download.delete();
  return text;
}

async function local() {
  const base = new URL(process.argv[2] || "http://127.0.0.1:8787/");
  assert.equal(base.hostname, "127.0.0.1");
  const browser = await chromium.launch({ channel: "chrome" });
  try {
    const page = await browser.newPage({
      reducedMotion: "reduce",
      serviceWorkers: "block",
    });
    const errors = [];
    let damage = false;
    page.setDefaultTimeout(18000);
    page.on("worker", () => errors.push("unexpected worker"));
    page.on("pageerror", (err) => errors.push(err.message));
    await page.addInitScript(() => {
      window.cameraRequests = 0;
      for (const k of ["getUserMedia", "enumerateDevices"])
        if (navigator.mediaDevices)
          navigator.mediaDevices[k] = async () => {
            window.cameraRequests++;
            throw Error("No camera for records");
          };
      Object.defineProperty(navigator, "clipboard", {
        configurable: true,
        value: {
          writeText: async () => {
            throw Error("clipboard unavailable");
          },
        },
      });
    });
    await page.route("**/*", async (route) => {
      const url = new URL(route.request().url());
      if (
        route.request().method() !== "GET" ||
        url.origin !== base.origin ||
        /\.(mp4|onnx|wasm|webm|mov)$/.test(url.pathname)
      ) {
        errors.push([url.origin, url.pathname]);
        return route.abort();
      }
      if (damage && url.pathname.endsWith("/outputs/worker-endurance.json")) {
        const res = await route.fetch();
        const content = await res.json();
        content.runs[0].minutes[0].latencyUS.p95 += 1;
        return route.fulfill({ response: res, json: content });
      }
      return route.continue();
    });
    let saved;
    for (const l of ["ko", "ja", "en"]) {
      const text = await check(page, base, l);
      if (saved) assert.equal(text, saved);
      saved = text;
      assert.equal(await page.evaluate(() => window.cameraRequests), 0);
    }
    await page.click("#wm-link");
    assert.equal(
      new URL(await page.inputValue("#wm-url")).searchParams.get("longMinute"),
      "30",
    );
    await page.goto(
      new URL(
        "timing.html?lang=ja&longRun=99&longMeasure=bad&longMinute=31#worker-minutes",
        base,
      ).href,
    );
    await page.waitForSelector("#wm-csv");
    assert.equal(await page.inputValue("#wm-metric"), "shown");
    assert.equal(
      await page
        .locator(".wm-cell[aria-pressed=true]")
        .getAttribute("data-wm-minute"),
      "1",
    );
    assert.equal(
      await page
        .locator(".wm-cell[aria-pressed=true]")
        .getAttribute("data-wm-slot"),
      "2",
    );
    damage = true;
    await page.reload();
    await page.waitForSelector("#wm-retry");
    assert.equal(await page.locator("#wm-csv,.wm-cell,#wm-live").count(), 0);
    assert.equal(await page.locator("#wr-csv").count(), 1);
    damage = false;
    await page.click("#wm-retry");
    await page.waitForSelector("#wm-csv");
    assert.equal(await page.locator(".wm-cell").count(), 120);
    assert.deepEqual(errors, []);
    console.log(
      "1,440 combinations, three CSV exports, 120 minutes, keyboard, copied links, corruption and recovery verified.",
    );
  } finally {
    await browser.close();
  }
}
module.exports = { check, verifyExport };
if (require.main === module)
  local().catch((e) => {
    console.error(e);
    process.exitCode = 1;
  });
