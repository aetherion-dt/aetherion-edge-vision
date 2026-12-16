// Test the published one-second results without weights or a camera.
const assert = require("node:assert/strict");
const fs = require("node:fs/promises");
const { chromium } = require("playwright-core");
const data = require("../outputs/one-second.json");

async function file(p) {
  const pending = p.waitForEvent("download");
  await p.click("#cn-export");
  const d = await pending;
  try {
    assert.equal(d.suggestedFilename(), "one-second-6300.csv");
    const actual = (await fs.readFile(await d.path(), "utf8"))
      .trim()
      .split("\r\n");
    const expected = [
      "camera,model,layout,omit,gapMS,policy,startSecond,reference,paired,retained,elsewhere,unresolved,withheld,missing",
    ];
    for (const row of data.rows) {
      assert.equal(row.windows.length, 14);
      row.windows.forEach((values, j) =>
        expected.push(
          [
            row.camera,
            row.model,
            row.layout,
            row.omit,
            200 * (1 + row.omit),
            row.policy,
            180 + j,
            ...values,
            values[0] - values[1],
          ].join(","),
        ),
      );
    }
    assert.equal(actual.length, 6301);
    assert.deepEqual(actual, expected);
  } finally {
    await d.delete();
  }
}
async function run(p, base, lang) {
  const start = new URL("continuity.html", base);
  start.search = new URLSearchParams({
    lang,
    view: "24",
    model: "vehicle",
    layout: "halves",
    policy: "motion",
    omit: "1",
    t: "186",
  });
  await p.goto(start.href);
  await p.waitForFunction((l) => document.documentElement.lang === l, lang);
  await p.waitForSelector("#cn-reset");
  await p.waitForSelector('canvas[data-index="6"]:visible');
  assert.equal(await p.locator("#cn-model").inputValue(), "vehicle");
  assert.equal(await p.locator("#cn-layout").inputValue(), "halves");
  assert.equal(await p.locator("#cn-view").inputValue(), "24");
  assert.equal(await p.locator("#cn-policy").inputValue(), "motion");
  assert.equal(
    await p.locator("#cn-t-186").getAttribute("aria-pressed"),
    "true",
  );
  assert.equal(
    await p.locator("#cn-bin-motion-1").getAttribute("aria-pressed"),
    "true",
  );
  await p.click("#cn-reason summary");
  for (const [target, key, expected] of [
    ["t-186", "End", "t-193"],
    ["t-193", "Home", "t-180"],
    ["t-180", "ArrowRight", "t-181"],
    ["gap-1", "End", "gap-4"],
    ["gap-4", "ArrowLeft", "gap-3"],
    ["bin-motion-3", "ArrowUp", "bin-bands-3"],
    ["bin-bands-3", "Home", "bin-bands-0"],
    ["bin-bands-0", "ArrowDown", "bin-motion-0"],
  ]) {
    await p.press("#cn-" + target, key);
    assert.equal(
      await p.evaluate(() => document.activeElement.id),
      "cn-" + expected,
    );
    assert.equal(
      await p.locator("#cn-" + expected).getAttribute("aria-pressed"),
      "true",
    );
  }
  assert(await p.locator("#cn-reason").evaluate((x) => x.open));
  assert.equal(await p.locator("[data-t][tabindex='0']").count(), 1);
  await file(p);
  const stats = await p.evaluate((rows) => {
    function eq(a, b, where) {
      if (JSON.stringify(a) !== JSON.stringify(b))
        throw Error(
          where + " · " + JSON.stringify(a) + " vs " + JSON.stringify(b),
        );
    }
    const at = (x) => document.querySelector(x);
    function select(id, v) {
      const e = at("#cn-" + id);
      if (e.value === String(v)) return;
      e.value = v;
      e.dispatchEvent(new Event("change", { bubbles: true }));
    }
    function parts(root) {
      return Object.fromEntries(
        [...at(root).querySelectorAll("b[data-field]")].map((el) => [
          el.dataset.field,
          Number(el.textContent),
        ]),
      );
    }
    const counts = { rows: 0, windows: 0 };
    for (const r of rows) {
      select("view", r.camera);
      select("model", r.model);
      select("layout", r.layout);
      at("#cn-bin-" + r.policy + "-" + r.omit).click();
      eq(at("#cn-policy").value, r.policy, "rule");
      const past =
        r.omit >=
        { single: 1, bands: 3, motion: 3, recovery: 4, mutual: 4 }[r.policy];
      eq(at("#cn-limit").dataset.expired, String(past), "expiry explanation");
      eq(
        at(".cn-matrix [aria-pressed=true]").dataset.expired,
        String(past),
        "expiry mark",
      );
      eq(
        document.querySelectorAll(".cn-matrix [data-expired=true]").length,
        10,
        "expiry count",
      );
      if (past)
        eq(
          r.retained + r.elsewhere + r.withheld,
          0,
          "expired rules cannot connect",
        );
      eq(at(".cn-omit [aria-pressed=true]").dataset.gap, String(r.omit), "gap");
      eq(document.querySelectorAll(".cn-clock .leave").length, r.omit, "clock");
      eq(
        Number(at(".cn-matrix [aria-pressed=true]").textContent.trim()),
        r.retained,
        "grid",
      );
      const params = new URL(location.href).searchParams;
      for (const [k, v] of Object.entries({
        view: r.camera,
        model: r.model,
        layout: r.layout,
        omit: r.omit,
        policy: r.policy,
      }))
        eq(params.get(k), String(v), "URL " + k);
      eq(
        parts(".cn-counts"),
        {
          retained: r.retained,
          elsewhere: r.elsewhere,
          unresolved: r.unresolved,
          missing: r.missing,
        },
        "all windows",
      );
      eq(Number(at("#cn-withheld").textContent), r.withheld, "mutual");
      eq(Number(at("#cn-all strong").textContent), r.retained, "overall ratio");
      eq(
        at("#cn-detected strong")?.textContent ?? null,
        r.paired ? String(r.retained) : null,
        "conditional ratio",
      );
      eq(
        [...document.querySelectorAll(".cn-pick span")].map(
          (n) => n.textContent,
        ),
        r.windows.map((w) => w[2] + " / " + w[0]),
        "window buttons",
      );
      counts.rows++;
      counts.windows += r.windows.length;
    }
    const pick = rows.at(-1);
    for (const [i, w] of pick.windows.entries()) {
      at("#cn-t-" + (i + 180)).click();
      eq(
        parts(".cn-focus"),
        {
          retained: w[2],
          elsewhere: w[3],
          unresolved: w[4],
          missing: w[0] - w[1],
        },
        "one second",
      );
      eq(Number(at("#cn-part-held").textContent), w[5], "per-second hold");
      eq(
        [...document.querySelectorAll(".cn-preview canvas")].map((v) =>
          Number(v.dataset.index),
        ),
        [i, i + 1],
        "endpoints",
      );
      eq(
        new URL(at("#cn-start").href).searchParams.get("t"),
        String(180 + i),
        "drill down",
      );
    }
    return counts;
  }, data.rows);
  assert.deepEqual(stats, { rows: 450, windows: 6300 });
  await p.click("#cn-reset");
  await p.waitForSelector('canvas[data-index="0"]:visible');
  assert.equal(await p.inputValue("#cn-model"), "scale");
  assert.equal(await p.inputValue("#cn-view"), "17");
  assert.equal(await p.inputValue("#cn-policy"), "recovery");
  assert.equal(await p.inputValue("#cn-layout"), "squares");
  const url = p.url();
  for (const [key, val] of Object.entries({ lang, t: "180", omit: "3" }))
    assert.equal(new URL(url).searchParams.get(key), val);
  assert.equal(await p.locator(".cn-preview canvas:visible").count(), 2);
  assert(
    (await p.getAttribute("#cn-report", "href")).endsWith(
      "docs/one-second" + (lang === "en" ? "" : "." + lang) + ".md",
    ),
  );
  return url;
}
async function local() {
  const base = new URL(process.argv[2] || "http://127.0.0.1:8080/");
  assert(["127.0.0.1", "localhost", "[::1]"].includes(base.hostname));
  const b = await chromium.launch({ channel: "chrome" });
  try {
    const p = await b.newPage({
      serviceWorkers: "block",
      reducedMotion: "reduce",
    });
    p.setDefaultTimeout(15000);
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
      if (u.pathname.endsWith("i18n.js"))
        await new Promise((resolve) => setTimeout(resolve, 280));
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
      window.cameraCalls = 0;
      if (navigator.mediaDevices)
        for (const k of ["enumerateDevices", "getUserMedia"]) {
          navigator.mediaDevices[k] = async () => {
            window.cameraCalls++;
            throw Error("unexpected camera request");
          };
        }
    });
    const saved = await run(p, base, "ko");
    await p.click("#cn-share");
    assert.equal(await p.inputValue("#cn-msg input"), saved);
    assert.equal(await p.evaluate(() => window.cameraCalls), 0);
    broken = "one-second.json";
    await p.goto(
      new URL(
        "continuity.html?lang=en&view=12&model=unknown&layout=other&omit=-1&t=195&policy=x",
        base,
      ).href,
    );
    await p.waitForSelector("#cn-retry");
    assert.equal(await p.locator("canvas,#cn-reset").count(), 0);
    broken = "campus-17.jpg";
    await p.click("#cn-retry");
    await p.waitForSelector("#cn-restore");
    assert.equal(await p.locator("canvas:visible").count(), 0);
    assert.equal(await p.locator(".cn-matrix button").count(), 25);
    assert.equal(await p.inputValue("#cn-view"), "17");
    assert.equal(await p.inputValue("#cn-model"), "scale");
    assert.equal(await p.inputValue("#cn-layout"), "squares");
    assert.equal(
      await p.locator("#cn-bin-recovery-3").getAttribute("aria-pressed"),
      "true",
    );
    broken = "";
    await p.click("#cn-restore");
    await p.waitForSelector('canvas[data-index="0"]:visible');
    assert.equal(await p.evaluate(() => window.cameraCalls), 0);
    assert.deepEqual(errors, []);
    console.log(
      "Verified 450 settings, 6,300 rows, keyboard, read-only access and digest failures",
    );
  } finally {
    await b.close();
  }
}
module.exports = { run };
if (require.main === module)
  local().catch((e) => {
    console.error(e);
    process.exitCode = 1;
  });
