// Exercise every matched contrast. No media or weights are needed.
const { chromium } = require("playwright-core");
const fs = require("node:fs/promises");
const assert = require("node:assert/strict");
const data = require("../outputs/prefix-study.json");

async function csv(page) {
  const start = page.waitForEvent("download");
  await page.click("#pr-csv");
  const file = await start;
  try {
    assert.equal(file.suggestedFilename(), "prior-history-35100.csv");
    const lines = [
      "camera,model,layout,tracker,gapMS,history,second,reference,paired,start,end,ready,retained,elsewhere,unverified,ended,noStart,missed",
    ];
    for (const r of data.rows) {
      const base = [r.camera, r.model, r.layout, r.policy, r.gapMS];
      for (const [j, window] of r.windows.entries()) {
        for (const [n, record] of window.entries()) {
          const [a, b, c] = record;
          lines.push(
            [
              ...base,
              data.conditions[j],
              181 + n,
              ...record,
              b - c,
              a - b,
            ].join(","),
          );
        }
      }
    }
    assert.equal(lines.length, 35101);
    assert(
      (await fs.readFile(await file.path(), "utf8")) ===
        lines.join("\n") + "\n",
      "CSV contents",
    );
  } finally {
    await file.delete();
  }
}

async function run(p, base, lang) {
  const link = new URL("prefix.html", base);
  link.search = new URLSearchParams({
    lang,
    view: "17",
    layout: "full",
    model: "vehicle",
    method: "OCSORTTracker",
    omit: "4",
    t: "190",
    pair: "3",
  });
  await p.goto(link.href);
  await p.waitForSelector("#pr-change");
  await p.waitForFunction((l) => document.documentElement.lang === l, lang);
  for (const [k, v] of link.searchParams) {
    if (k === "lang" || k === "t") continue;
    assert.equal(await p.inputValue("#pr-" + k), v);
  }
  assert.equal(await p.getAttribute("#pr-t-190", "aria-pressed"), "true");
  await p.click("#pr-limits summary");
  for (const [from, key, to] of [
    ["t-190", "ArrowLeft", "t-189"],
    ["t-189", "End", "t-193"],
    ["t-193", "Home", "t-181"],
    ["which-3", "ArrowDown", "which-4"],
    ["which-4", "End", "which-5"],
    ["which-5", "Home", "which-0"],
  ]) {
    await p.press("#pr-" + from, key);
    assert.equal(
      await p.evaluate(() => document.activeElement?.id),
      "pr-" + to,
    );
    assert.equal(await p.getAttribute("#pr-" + to, "aria-pressed"), "true");
  }
  assert(await p.locator("#pr-limits").evaluate((e) => e.open));
  await csv(p);
  const results = await p.evaluate((data) => {
    function same(a, b, note) {
      if (JSON.stringify(a) !== JSON.stringify(b))
        throw Error(
          note + " differed, " + JSON.stringify(a) + " vs " + JSON.stringify(b),
        );
    }
    const el = (q) => document.querySelector(q);
    const all = (q) => Array.from(document.querySelectorAll(q));
    function select(key, v) {
      const input = el("#pr-" + key);
      if (input.value === String(v)) return;
      input.value = v;
      input.dispatchEvent(new Event("change", { bubbles: true }));
    }
    function verify(where, cols) {
      const cells = all(where + " .tr-account tbody tr").map((tr) =>
        Array.from(tr.querySelectorAll("td"), (n) => Number(n.textContent)),
      );
      const desired = cols.map((v) => [
        v[0],
        v[0] - v[1],
        v[1] - v[2],
        ...v.slice(5),
      ]);
      same(
        cells,
        desired[0].map((v, i) => [v, desired[1][i]]),
        where,
      );
    }
    const signed = (el) => Number(el.textContent.replace("−", "-"));
    let pairs = 0,
      windows = 0;
    for (const r of data.rows) {
      for (const [k, v] of Object.entries({
        view: r.camera,
        model: r.model,
        layout: r.layout,
        omit: r.omit,
        method: r.policy,
      }))
        select(k, v);
      const history = all(".pr-all [data-history]").map((tr) => [
        tr.dataset.history,
        ...Array.from(tr.querySelectorAll("td"), (v) => v.textContent),
      ]);
      same(
        history,
        r.totals.map((v, i) => [
          data.conditions[i],
          v[5] + " / " + v[0],
          String(v[6]),
          String(v[1] - v[2]),
        ]),
        "History",
      );
      for (const [i, [a, b]] of data.pairs.entries()) {
        select("pair", i);
        const rows = [r.totals[a], r.totals[b]];
        const query = new URL(location.href).searchParams;
        for (const [k, v] of Object.entries({
          view: r.camera,
          model: r.model,
          layout: r.layout,
          omit: r.omit,
          method: r.policy,
          pair: i,
        })) {
          same(query.get(k), String(v), "Query " + k);
        }
        const tr = el(".tr-table tr:has([aria-pressed=true])");
        same(tr.dataset.method, r.policy, "Table selection");
        for (const [j, key, name] of [
          [2, "start", "start"],
          [5, "retained", "keep"],
          [6, "elsewhere", "other"],
        ]) {
          same(
            tr.querySelector('[data-field="' + key + '"]').textContent.trim(),
            rows[0][j] + " → " + rows[1][j],
            key,
          );
          same(
            all("[data-" + name + "]").map((el) => Number(el.textContent)),
            rows.map((v) => v[j]),
            name,
          );
        }
        const changes = r.windows[b].map((v, j) => v[5] - r.windows[a][j][5]);
        const total = changes.reduce((a, b) => a + b, 0);
        same(signed(el("#pr-change")), total, "Change");
        same(all(".pr-strip button b").map(signed), changes, "Intervals");
        const omit = changes.map((n) => total - n);
        same(
          el("#pr-range")
            .textContent.replaceAll("−", "-")
            .split(" … ")
            .map(Number),
          [Math.min(...omit), Math.max(...omit)],
          "Omit one",
        );
        same(
          ["higher", "equal", "lower"].map((k) => signed(el("#pr-" + k))),
          [1, 0, -1].map(
            (sign) => changes.filter((v) => Math.sign(v) === sign).length,
          ),
          "Counts",
        );
        verify("#pr-limits", rows);
        const shapes = all(".pr-marks").map((strip) =>
          Array.from(strip.children, (i) => i.className),
        );
        const previous = ["uuuuu", "uuuua", "uuuub", "uuuur", "rrrrr"];
        same(
          shapes,
          [a, b].map((k) =>
            [
              ...(previous[k] +
                "r".repeat(5 - r.omit) +
                "s".repeat(r.omit) +
                "r"),
            ].map(
              (v) =>
                "pr-" +
                {
                  u: "unused",
                  a: "artificial",
                  s: "skipped",
                  b: "blank",
                  r: "real",
                }[v],
            ),
          ),
          "Timing",
        );
        pairs++;
        windows += changes.length;
      }
    }
    const tail = data.rows.at(-1);
    for (const [j, [a, b]] of data.pairs.entries()) {
      select("pair", j);
      for (let i = 0; i < 13; i++) {
        el("#pr-t-" + (181 + i)).click();
        verify(".pr-focus", [tail.windows[a][i], tail.windows[b][i]]);
        for (const [path, key] of [
          ["tracker", "return"],
          ["continuity", "window"],
        ]) {
          const url = new URL(el("#pr-" + key).href);
          same(url.pathname.split("/").pop(), path + ".html", key);
          same(
            url.hash,
            path === "tracker" ? "" : "#cn-frames",
            "Photo anchor",
          );
          same(url.searchParams.get("t"), String(181 + i), "Selected interval");
          same(url.searchParams.get("pair"), null, "Irrelevant contrast");
          same(
            path === "tracker"
              ? url.searchParams.get("method")
              : url.searchParams.get("policy"),
            path === "tracker" ? tail.policy : "recovery",
            "Method",
          );
        }
      }
    }
    return [pairs, windows];
  }, data);
  assert.deepEqual(results, [2700, 35100]);
  await p.click("#pr-reset");
  await p.click("#pr-t-181");
  await p.click("#pr-jump");
  assert.equal(await p.getAttribute("#pr-t-188", "aria-pressed"), "true");
  await p.selectOption("#pr-pair", "3");
  await p.click("#pr-jump");
  assert.equal(await p.getAttribute("#pr-t-189", "aria-pressed"), "true");
  await p.click("#pr-jump");
  assert.equal(await p.getAttribute("#pr-t-184", "aria-pressed"), "true");
  await p.click("#pr-reset");
  for (const [k, v] of Object.entries({
    lang,
    view: "24",
    model: "scale",
    layout: "squares",
    method: "ByteTrackTracker",
    t: "188",
    omit: "3",
    pair: "0",
  })) {
    assert.equal(new URL(p.url()).searchParams.get(k), v);
  }
  assert(
    (await p.getAttribute("#pr-report", "href")).endsWith(
      "/docs/prior-history" + (lang === "en" ? "" : "." + lang) + ".md",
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
      if (broken && u.pathname.endsWith("prefix-study.json")) {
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
    await p.click("#pr-share");
    assert.equal(await p.inputValue("#cn-msg input"), saved);
    assert.equal(await p.evaluate(() => window.cameraCalls), 0);
    broken = true;
    await p.goto(
      new URL(
        "prefix.html?lang=en&view=0&model=bad&layout=bad&method=bad&omit=7&t=180&pair=9",
        base,
      ).href,
    );
    await p.waitForSelector("#pr-retry");
    assert.equal(await p.locator("#pr-view,#pr-change,#pr-csv").count(), 0);
    broken = false;
    await p.click("#pr-retry");
    await p.waitForSelector("#pr-change");
    assert.equal(await p.inputValue("#pr-view"), "24");
    assert.equal(await p.inputValue("#pr-model"), "scale");
    assert.equal(await p.inputValue("#pr-method"), "ByteTrackTracker");
    assert.equal(await p.inputValue("#pr-omit"), "3");
    assert.equal(await p.inputValue("#pr-layout"), "squares");
    assert.equal(await p.getAttribute("#pr-t-188", "aria-pressed"), "true");
    assert.equal(await p.evaluate(() => window.cameraCalls), 0);
    assert.equal(await p.inputValue("#pr-pair"), "0");
    assert.deepEqual(errors, []);
    console.log(
      "Checked 2,700 contrasts, 35,100 interval deltas, keyboard, retry and local-only access",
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
