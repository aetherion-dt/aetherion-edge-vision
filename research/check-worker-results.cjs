// Run node research/check-worker-results.cjs http://127.0.0.1:8787/
// Exercises measured results without starting a worker or requesting a video.
const assert = require("node:assert/strict");
const fs = require("node:fs");
const { chromium } = require("playwright-core");
const data = require("../outputs/worker-study.json");
const sum = (values) => values.reduce((a, b) => a + b, 0);
function pct(n, d) {
  if (!d) return "—";
  if (n && n * 2000 < d) return "<0.1%";
  if (n !== d && (d - n) * 2000 <= d) return ">99.9%";
  return ((100 * n) / d).toFixed(1) + "%";
}

function verifyExport(text) {
  const [head, ...lines] = text
    .trimEnd()
    .split(/\r?\n/)
    .map((row) => row.split(","));
  assert.equal(new Set(head).size, 49);
  assert.equal(lines.length, 56);
  for (const [index, values] of lines.entries()) {
    const r = data.runs[index];
    const parts = [
      r.slot,
      r.block,
      r.feeds,
      r.workers,
      r.baselineSlot,
      r.passed,
      r.required,
      +r.met,
      r.playhead[3].gapP95US,
      r.pose.shown,
      r.pose.eligible,
      r.pose.new,
      (r.pose.new / 60).toFixed(6),
      sum(r.updates),
      r.latencyUS.p50,
      r.latencyUS.p95,
      r.overlapUS,
      sum(r.cuts),
      sum(r.discards),
    ];
    for (const feed of [...r.playhead.slice(0, 3), ...r.frame.slice(0, 3)])
      parts.push(
        ...(feed
          ? [feed.spanUS, feed.oneUS, feed.twoUS, +feed.keptOne, +feed.keptTwo]
          : Array(5).fill("")),
      );
    assert.deepEqual(
      values,
      parts.map((n) => (n === null ? "" : String(n))),
    );
  }
}

async function check(page, input, lang) {
  const suffix = lang === "en" ? "" : "." + lang;
  const root = page.locator("#workers");
  await page.goto(
    new URL(
      `timing.html?feeds=1234&workers=2&basis=frame&block=1&lang=${lang}#workers`,
      input,
    ).href,
  );
  await page.waitForSelector("#swap-8", { state: "attached" });
  await page.waitForFunction(
    (s) =>
      document
        .querySelector(".wr-foot a")
        ?.href.endsWith("browser-workers" + s + ".md"),
    suffix,
  );
  await root.locator("#wr-detail summary").click();
  for (const r of data.runs) {
    const pair = [1, 2].map((n) =>
      data.runs.find(
        (x) => x.feeds === r.feeds && x.block === r.block && x.workers === n,
      ),
    );
    for (const c of ["playhead", "frame"]) {
      const state = await root.evaluate(
        (node, { f, n, b, c }) => {
          const q = (selector) => node.querySelector(selector);
          const a = (selector) => Array.from(node.querySelectorAll(selector));
          const pick = `[data-wr-set="${f}"][data-wr-arm="${n}"]`;
          q(pick).click();
          q(`[data-wr-group="${b}"]`).click();
          q(`[data-wr-clock="${c}"]`).click();
          return {
            dots: a(pick + " i").map((e) => e.dataset.pass),
            selected: [...a('button[aria-pressed="true"]')].map((e) => ({
              ...e.dataset,
            })),
            live: q("#wr-live").href,
            url: location.href,
            scores: a("[data-wr-score]").map((e) => e.textContent),
            shown: a(".wr-score>span").map((e) => e.textContent.trim()),
            checks: a(".wr-score small[data-met]").map((e) =>
              e.textContent.split(/\s+/).pop(),
            ),
            verdicts: a(".wr-score small[data-met]").map((e) => e.dataset.met),
            opportunities: a(".wr-feed").map((e) => [
              e.dataset.arm,
              e.dataset.feed,
              e.querySelector("span").textContent,
              e.querySelector(":scope>b").textContent,
            ]),
            detail: q("#wr-detail").open,
            flags: [0, 1].map((i) =>
              a("#wr-detail tbody tr:not(.wr-sub)")
                .map(
                  (row) =>
                    row.querySelectorAll("td")[i].querySelector("[data-met]")
                      ?.dataset.met,
                )
                .filter((x) => x !== undefined),
            ),
          };
        },
        { f: r.feeds, n: r.workers, b: r.block, c },
      );
      assert.deepEqual(
        state.dots,
        [1, 2, 3, 4].map((b) =>
          String(
            data.runs.find(
              (d) =>
                d.block === b && d.workers === r.workers && d.feeds === r.feeds,
            ).met,
          ),
        ),
      );
      assert.deepEqual(state.selected, [
        {
          wrSet: r.feeds,
          wrArm: String(r.workers),
          full: String(
            data.runs
              .filter((d) => d.feeds === r.feeds && d.workers === r.workers)
              .every((d) => d.met),
          ),
        },
        { wrGroup: String(r.block) },
        { wrClock: c },
      ]);
      assert.deepEqual(
        state.scores,
        pair.map((x) => pct(x.pose.shown, x.pose.eligible)),
      );
      assert.deepEqual(
        state.shown,
        pair.map((x) => x.pose.shown + " / " + x.pose.eligible),
      );
      assert.deepEqual(
        state.checks,
        pair.map((x) => x.passed + "/" + x.required),
      );
      assert.deepEqual(
        state.verdicts,
        pair.map((x) => String(x.met)),
      );
      assert.ok(state.detail);
      assert.deepEqual(
        state.flags.map((a) => a.length),
        pair.map((x) => x.required),
      );
      assert.deepEqual(
        state.flags.map((a) => a.filter((v) => v === "true").length),
        pair.map((x) => x.passed),
      );
      const expected = [];
      for (const ch of r.feeds.slice(0, -1)) {
        for (const x of pair) {
          const f = x[c][+ch - 1];
          expected.push([
            String(x.workers),
            ch,
            pct(f.oneUS, f.spanUS),
            pct(f.twoUS, f.spanUS),
          ]);
        }
      }
      assert.deepEqual(state.opportunities, expected);
      for (const addr of [state.url, state.live]) {
        const u = new URL(addr);
        assert.equal(u.origin, new URL(input).origin);
        assert.deepEqual(
          ["lang", "feeds", "workers", "basis", "block"].map((k) =>
            u.searchParams.get(k),
          ),
          [lang, r.feeds, String(r.workers), c, String(r.block)],
        );
      }
      assert.equal(new URL(state.url).hash, "#workers");
      const u = new URL(state.live);
      assert.equal(u.searchParams.get("study"), "workers");
      assert.equal(u.searchParams.get("clip"), "cadence");
      assert.ok(
        u.pathname.endsWith("/dispatch.html") && !u.searchParams.has("measure"),
      );
    }
  }
  const last = data.runs.at(-1);
  const prev = page.url();
  await page.reload();
  await page.waitForSelector("#swap-8", { state: "attached" });
  await root
    .locator(
      `[data-wr-set="${last.feeds}"][data-wr-arm="${last.workers}"][aria-pressed="true"]`,
    )
    .waitFor();
  assert.equal(page.url(), prev);
  assert.equal(
    await root
      .locator('[data-wr-group][aria-pressed="true"]')
      .getAttribute("data-wr-group"),
    String(last.block),
  );
  assert.equal(
    await root
      .locator('[data-wr-clock][aria-pressed="true"]')
      .getAttribute("data-wr-clock"),
    "frame",
  );
  const [file] = await Promise.all([
    page.waitForEvent("download"),
    root.locator("#wr-csv").click(),
  ]);
  assert.equal(file.suggestedFilename(), "browser-worker-comparison.csv");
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
    const p = await b.newPage({
      reducedMotion: "reduce",
      serviceWorkers: "block",
    });
    const errors = [];
    p.setDefaultTimeout(12000);
    p.on("pageerror", (e) => errors.push(e.message));
    p.on("worker", () => errors.push("Unexpected worker"));
    let fail = false;
    await p.route("**/*", async (r) => {
      const url = new URL(r.request().url());
      if (
        url.origin !== addr.origin ||
        r.request().method() !== "GET" ||
        /\.(mp4|onnx|wasm)$/.test(url.pathname)
      ) {
        errors.push(url.origin);
        return r.abort();
      }
      if (fail && url.pathname.endsWith("/timing.html")) {
        const response = await r.fetch();
        const body = (await response.text()).replace(
          /(<script id="workerEvidence"[^>]*>)([\s\S]*?)(<\/script>)/,
          (_, open, contents, close) => {
            const d = JSON.parse(contents);
            d.runs[0].met = !d.runs[0].met;
            return open + JSON.stringify(d) + close;
          },
        );
        return r.fulfill({ response, body });
      }
      return r.continue();
    });
    for (const l of ["ko", "ja", "en"]) await check(p, addr, l);
    fail = true;
    await p.reload();
    await p.waitForSelector("#swap-8", { state: "attached" });
    await p.waitForSelector('#workers a[href$="outputs/worker-study.json"]');
    assert.equal(await p.locator("#wr-live,.wr-score").count(), 0);
    assert.equal(await p.locator("#reserve").count(), 1);
    assert.deepEqual(errors, []);
    console.log(
      "336 paired selections, exports, reloads and a corrupted verdict checked",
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
