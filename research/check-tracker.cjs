// A loopback test of a precomputed aggregate report. No media or inference is needed.
const { chromium } = require("playwright-core");
const fs = require("node:fs/promises");
const assert = require("node:assert/strict");
const data = require("../outputs/tracker-comparison.json");
async function csv(page) {
  const start = page.waitForEvent("download");
  await page.click("#tr-csv");
  const file = await start;
  try {
    assert.equal(file.suggestedFilename(), "tracker-start-15120.csv");
    const lines = (await fs.readFile(await file.path(), "utf8"))
      .trim()
      .split("\r\n");
    assert.equal(lines.length, 15121);
    assert.equal(
      lines[0],
      "camera,model,layout,omit,gapMS,policy,initialization,startSecond,reference,paired,start,end,ready,retained,elsewhere,unverified,ended",
    );
    let j = 1;
    for (const r of data.rows) {
      const pre = [
        r.camera,
        r.model,
        r.layout,
        r.omit,
        r.gapMS,
        r.policy,
        r.initialization,
      ];
      for (const [n, record] of r.windows.entries()) {
        assert.equal(
          lines[j],
          [...pre, 180 + n, ...record].join(","),
          "CSV line " + j,
        );
        j++;
      }
    }
    assert.equal(j, lines.length);
  } finally {
    await file.delete();
  }
}
async function run(p, base, lang) {
  const link = new URL("tracker.html", base);
  link.search = new URLSearchParams({
    lang,
    view: "24",
    layout: "full",
    model: "vehicle",
    method: "OCSORTTracker",
    omit: "4",
    t: "190",
  });
  await p.goto(link.href);
  await p.waitForSelector("#tr-change");
  await p.waitForFunction((l) => document.documentElement.lang === l, lang);
  const field = (id) => p.inputValue("#tr-" + id);
  for (const [key, value] of link.searchParams) {
    if (key === "lang" || key === "t") continue;
    assert.equal(await field(key), value);
  }
  assert.equal(await p.getAttribute("#tr-t-190", "aria-pressed"), "true");
  await p.click("#tr-limits summary");
  for (const [from, key, to] of [
    ["t-190", "ArrowLeft", "t-189"],
    ["t-189", "End", "t-193"],
    ["t-193", "Home", "t-180"],
    ["which-3", "ArrowDown", "which-4"],
    ["which-4", "End", "which-5"],
    ["which-5", "Home", "which-0"],
  ]) {
    await p.press("#tr-" + from, key);
    assert.equal(
      await p.evaluate(() => document.activeElement?.id),
      "tr-" + to,
    );
    assert.equal(await p.getAttribute("#tr-" + to, "aria-pressed"), "true");
  }
  assert(await p.locator("#tr-limits").evaluate((e) => e.open));
  await csv(p);
  const results = await p.evaluate((data) => {
    const pk = (r) => [r.camera, r.model, r.layout, r.omit, r.policy].join("/");
    const by = new Map();
    for (const row of data.rows) {
      const key = pk(row);
      if (!by.has(key)) by.set(key, {});
      by.get(key)[row.initialization] = row;
    }
    function same(a, b, k) {
      if (JSON.stringify(a) !== JSON.stringify(b))
        throw Error(
          k + " differed, " + JSON.stringify(a) + " vs " + JSON.stringify(b),
        );
    }
    const el = (k) => document.querySelector(k);
    const all = (k) => Array.from(document.querySelectorAll(k));
    function select(id, x) {
      const item = el("#tr-" + id);
      if (item.value === String(x)) return;
      item.value = x;
      item.dispatchEvent(new Event("change", { bubbles: true }));
    }
    function verify(where, rows) {
      const values = all(where + " .tr-account tbody tr").map((el) =>
        Array.from(el.querySelectorAll("td"), (e) => Number(e.textContent)),
      );
      const desired = rows.map((v) => [
        v.reference,
        v.reference - v.paired,
        v.paired - v.start,
        v.retained,
        v.elsewhere,
        v.unverified,
        v.ended,
      ]);
      same(
        values,
        desired[0].map((v, i) => [v, desired[1][i]]),
        where,
      );
    }
    let totals = 0,
      times = 0;
    for (const set of by.values()) {
      const { direct: a, repeat: b } = set;
      const rows = [a, b];
      select("view", a.camera);
      select("model", a.model);
      select("layout", a.layout);
      select("omit", a.omit);
      const i = data.policies.indexOf(a.policy);
      el("#tr-which-" + i).click();
      same(el("#tr-method").value, a.policy, "Method");
      const query = new URL(location.href).searchParams;
      for (const [k, v] of Object.entries({
        view: a.camera,
        model: a.model,
        layout: a.layout,
        omit: a.omit,
        method: a.policy,
      })) {
        same(query.get(k), String(v), "Query " + k);
      }
      const tr = el(".tr-table tr:has([aria-pressed=true])");
      same(tr.dataset.method, a.policy, "Table selection");
      for (const key of ["start", "retained", "elsewhere"]) {
        same(
          tr.querySelector('[data-field="' + key + '"]').textContent.trim(),
          a[key] + " → " + b[key],
          key + " results",
        );
      }
      for (const key of ["paired", "start", "ready", "retained"]) {
        same(
          all('[data-measure="' + key + '"]').map((x) => Number(x.textContent)),
          rows.map((x) => x[key]),
          key,
        );
      }
      same(
        Number(el("#tr-change").textContent.replace("−", "-")),
        b.retained - a.retained,
        "Delta",
      );
      verify(".tr-all", rows);
      const windows = all("[data-second] span").map((x) => x.textContent);
      same(
        windows,
        a.windows.map((v, j) => v[5] + " → " + b.windows[j][5]),
        "Time strip",
      );
      totals += 2;
      times += 28;
    }
    const { direct, repeat } = [...by.values()].at(-1);
    for (let n = 0; n < 14; n++) {
      el("#tr-t-" + (180 + n)).click();
      verify(
        ".tr-second",
        [direct, repeat].map((row) =>
          Object.fromEntries(data.fields.map((f, i) => [f, row.windows[n][i]])),
        ),
      );
      const u = new URL(el("#tr-window").href);
      same(u.searchParams.get("policy"), "recovery", "Return link");
      same(u.searchParams.get("t"), String(180 + n), "Start time");
    }
    return [by.size, totals, times];
  }, data);
  assert.deepEqual(results, [540, 1080, 15120]);
  await p.click("#tr-reset");
  for (const [k, v] of Object.entries({
    lang,
    view: "17",
    model: "scale",
    layout: "squares",
    method: "ByteTrackTracker",
    t: "180",
    omit: "3",
  })) {
    assert.equal(new URL(p.url()).searchParams.get(k), v);
  }
  assert(
    (await p.getAttribute("#tr-report", "href")).endsWith(
      "/docs/tracker-start" + (lang === "en" ? "" : "." + lang) + ".md",
    ),
  );
  return p.url();
}

async function local() {
  const base = new URL(process.argv[2] || "http://127.0.0.1:8080/");
  assert(["127.0.0.1", "localhost", "[::1]"].includes(base.hostname));
  const browser = await chromium.launch({ channel: "chrome" });
  try {
    const p = await browser.newPage({
      reducedMotion: "reduce",
      serviceWorkers: "block",
    });
    const errors = [];
    let broken = false;
    p.setDefaultTimeout(16000);
    p.on("pageerror", (e) => errors.push(e.message));
    p.on("worker", () => errors.push("Unexpected worker"));
    await p.context().route("**/*", async (r) => {
      const req = r.request(),
        u = new URL(req.url());
      if (
        u.origin !== base.origin ||
        req.method() !== "GET" ||
        /\.(wasm|onnx|mp4|webm|jpe?g|webp|png)$/i.test(u.pathname)
      ) {
        errors.push(u.pathname);
        return r.abort();
      }
      if (u.pathname.endsWith("i18n.js"))
        await new Promise((resolve) => setTimeout(resolve, 190));
      if (broken && u.pathname.endsWith("tracker-comparison.json")) {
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
      window.cameraCalls = 0;
      if (navigator.mediaDevices)
        for (const key of ["getUserMedia", "enumerateDevices"]) {
          navigator.mediaDevices[key] = async () => {
            window.cameraCalls++;
            throw Error("no camera");
          };
        }
    });
    const saved = await run(p, base, "ja");
    await p.click("#tr-share");
    assert.equal(await p.inputValue("#cn-msg input"), saved);
    assert.equal(await p.evaluate(() => window.cameraCalls), 0);
    broken = true;
    await p.goto(
      new URL(
        "tracker.html?lang=en&view=0&model=bad&layout=bad&method=bad&omit=7&t=196",
        base,
      ).href,
    );
    await p.waitForSelector("#tr-retry");
    assert.equal(await p.locator("#tr-view,#tr-change,#tr-csv").count(), 0);
    broken = false;
    await p.click("#tr-retry");
    await p.waitForSelector("#tr-change");
    assert.equal(await p.inputValue("#tr-view"), "17");
    assert.equal(await p.inputValue("#tr-model"), "scale");
    assert.equal(await p.inputValue("#tr-method"), "ByteTrackTracker");
    assert.equal(await p.inputValue("#tr-omit"), "3");
    assert.equal(await p.inputValue("#tr-layout"), "squares");
    assert.equal(await p.getAttribute("#tr-t-180", "aria-pressed"), "true");
    assert.equal(await p.evaluate(() => window.cameraCalls), 0);
    assert.deepEqual(errors, []);
    console.log(
      "Checked 540 paired choices, 15,120 values, keyboard, retry and local-only access",
    );
  } finally {
    await browser.close();
  }
}
module.exports = { run };
if (require.main === module)
  local().catch((e) => {
    console.error(e);
    process.exitCode = 1;
  });
