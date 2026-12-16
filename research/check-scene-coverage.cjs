// No publisher requests. Validate the two independent filters and file counts.
const { chromium } = require("playwright-core");
const assert = require("node:assert/strict");
const source = require("../outputs/scene-index.json");
const sites = require("../outputs/site-labels.json");
const key = "#source-audit";
async function check(page, base, lang) {
  const url = new URL("catalog.html?lang=" + lang + "#source-audit", base);
  await page.goto(url.href);
  const root = page.locator(key);
  await root.locator("#sc-empty").waitFor();
  const end = "scene-audit" + (lang === "en" ? "" : "." + lang) + ".md";
  await page.waitForFunction(
    (s) =>
      document.querySelector("#source-audit .sc-links a")?.href.endsWith(s),
    end,
  );
  const files = await root
    .locator('a[href^="https://zenodo.org"]')
    .evaluateAll((nodes) => nodes.map((x) => x.href));
  assert.deepEqual(
    files.map((s) => new URL(s).pathname),
    [
      "/records/14884208",
      "/records/3697806",
      "/records/1218695",
      "/records/15817431",
    ],
  );
  const choices = async (v) =>
    root.locator('[data-sc-option="' + v + '"]').click();
  for (const place of ["both", "site", "workshop"]) {
    const a =
      place === "both" ? source.construction : source.construction[place];
    await choices(place);
    for (const campus of ["all", "first", "second"]) {
      const selected =
        campus === "all"
          ? source.campus
          : [source.campus[campus === "first" ? 0 : 1]];
      await choices(campus);
      for (const limited of [false, true]) {
        const option = limited ? "listed" : "filtered";
        const total = (k) => selected.reduce((n, r) => n + r[option][k], 0);
        const box = root.locator("#sc-exception");
        if ((await box.isChecked()) !== limited) {
          await box.focus();
          await page.keyboard.press("Space");
          assert.equal(
            await page.evaluate(() => document.activeElement.id),
            "sc-exception",
          );
        }
        const state = await root.evaluate((root) => {
          const q = (s) => root.querySelector(s);
          const a = (s) => Array.from(root.querySelectorAll(s));
          const n = (s) =>
            q(s)
              .textContent.match(/[0-9]+/g)
              .map(Number);
          return {
            values: a("[data-sc-field] b").map((el) => Number(el.innerText)),
            labels: a('button[aria-pressed="true"]').map(
              (el) => el.dataset.scOption,
            ),
            yes: n("#sc-flag"),
            issues: n("#sc-visual"),
            omitted: n("#sc-omitted"),
            blank: q("#sc-empty").innerText,
            c: q("#sc-exception").checked,
            bars: a(".sc-line u").map((e) => parseFloat(e.style.width)),
          };
        });
        const want = [
          a.rows,
          a.reported,
          a.multiple,
          total("views"),
          total("pair"),
          total("pairAndCar"),
        ];
        assert.deepEqual(state.values, want);
        assert.deepEqual(state.labels, [place, campus]);
        assert.deepEqual(state.yes, [a.helmetYes, a.helmetNo]);
        assert.deepEqual(state.issues, [a.interference, a.multiple]);
        assert.deepEqual(state.omitted, [
          limited ? 0 : selected.reduce((n, r) => n + r.excluded, 0),
        ]);
        assert.equal(
          state.blank,
          total("blank").toLocaleString(lang) +
            " / " +
            total("rows").toLocaleString(lang),
        );
        assert.equal(state.c, limited);
        for (const [j, size] of state.bars.entries())
          assert(
            Math.abs(size - (100 * want[j]) / want[j < 3 ? 0 : 3]) <= 0.001,
          );
        for (const mode of ["strict", "tolerant"]) {
          const target = sites.rows.find(
            (r) => r.mode === mode && r.place === place,
          );
          const flag = root.locator("#sc-boundary");
          if ((await flag.isChecked()) !== (mode === "strict")) {
            await flag.focus();
            await page.keyboard.press("Space");
            assert.equal(
              await page.evaluate(() => document.activeElement.id),
              "sc-boundary",
            );
          }
          for (const k of ["files", "usable", "pair", "smallPair", "groups"]) {
            assert.equal(
              await root.locator('[data-sc-small="' + k + '"]').innerText(),
              target[k].toLocaleString(lang),
            );
          }
          const digits = async (id) =>
            (await root.locator("#sc-" + id + " b").innerText())
              .replace(/,/g, "")
              .match(/[0-9]+/g)
              .map(Number);
          assert.deepEqual(await digits("skipped"), [
            target.excluded,
            target.empty,
          ]);
          assert.deepEqual(await digits("sceneTag"), [
            target.helmetYes,
            target.helmetNo,
          ]);
          assert.equal(
            new URL(page.url()).searchParams.get("edge"),
            mode === "strict" ? null : mode,
          );
        }
        const u = new URL(page.url());
        assert.equal(u.hash, key);
        assert.deepEqual(
          ["lang", "place", "campus", "limited"].map((k) =>
            u.searchParams.get(k),
          ),
          [lang, place, campus, String(+limited)],
        );
      }
    }
  }
  const saved = page.url();
  await page.reload();
  await root.locator("#sc-empty").waitFor();
  assert.equal(page.url(), saved);
  assert(await root.locator("#sc-exception").isChecked());
  assert.equal(await root.locator("#sc-boundary").isChecked(), false);
  assert.equal(
    await root
      .locator('[data-sc-option="workshop"]')
      .getAttribute("aria-pressed"),
    "true",
  );
  assert.equal(
    await root
      .locator('[data-sc-option="second"]')
      .getAttribute("aria-pressed"),
    "true",
  );
  return saved;
}

async function local() {
  const base = new URL(process.argv[2] || "http://127.0.0.1:8787/");
  assert.equal(base.hostname, "127.0.0.1");
  const b = await chromium.launch({ channel: "chrome" });
  try {
    const p = await b.newPage({
      serviceWorkers: "block",
      reducedMotion: "reduce",
    });
    const errors = [];
    let requests = 0,
      invalid = false;
    const media = [];
    p.setDefaultTimeout(10000);
    p.on("pageerror", (e) => errors.push(e.message));
    await p.addInitScript(() => {
      Object.defineProperty(navigator, "clipboard", {
        configurable: true,
        value: {
          writeText: async () => {
            throw Error("unavailable");
          },
        },
      });
    });
    await p.route("**/*", async (r) => {
      const u = new URL(r.request().url());
      if (/\.(?:mp4|onnx|wasm)$/i.test(u.pathname)) media.push(u.pathname);
      if (u.origin !== base.origin || r.request().method() !== "GET") {
        errors.push([r.request().method(), u.hostname]);
        return r.abort();
      }
      if (u.pathname.endsWith("outputs/scene-index.json")) {
        requests++;
        if (invalid) {
          const response = await r.fetch();
          const body = await response.json();
          body.construction.helmetNo++;
          return r.fulfill({ response, json: body });
        }
      }
      return r.continue();
    });
    await p.goto(new URL("catalog.html?lang=ko", base).href);
    await p.waitForSelector("#source-audit summary");
    assert.equal(requests, 0);
    for (const l of ["ko", "en", "ja"]) {
      const url = await check(p, base, l);
      await p.click("#sc-share");
      assert.equal(await p.inputValue("#sc-href"), url);
    }
    invalid = true;
    await p.goto(
      new URL(
        "catalog.html?lang=en&place=unknown&campus=X&limited=9#source-audit",
        base,
      ).href,
    );
    await p.waitForSelector("#sc-retry");
    assert.equal(await p.locator("#sc-empty,.sc-metrics").count(), 0);
    invalid = false;
    await p.route("**/outputs/site-labels.json", (r) =>
      r.fulfill({ status: 200, json: { rows: [] } }),
    );
    await p.click("#sc-retry");
    await p.waitForSelector("#sc-retry");
    assert.equal(await p.locator("#sc-empty,#sc-small").count(), 0);
    await p.unroute("**/outputs/site-labels.json");
    await p.click("#sc-retry");
    await p.waitForSelector("#sc-empty");
    assert.equal(await p.locator("#sc-exception").isChecked(), false);
    for (const v of ["both", "all"])
      assert.equal(
        await p
          .locator('[data-sc-option="' + v + '"]')
          .getAttribute("aria-pressed"),
        "true",
      );
    await p.click('a[href="#field-check"]');
    await p.waitForSelector("#field-check[open] .fi-values");
    await p.waitForSelector("#momentCover");
    assert.deepEqual(media, []);
    const video = p.locator("#resultVideo");
    assert.equal(await video.getAttribute("src"), null);
    await p.focus("#momentCover");
    await p.keyboard.press("Enter");
    await p.waitForFunction(
      () => document.querySelector("#resultVideo").readyState >= 2,
    );
    assert(media.length && media.every((s) => s.endsWith("/helmet.mp4")));
    assert(await video.isVisible());
    await p.selectOption("#prompt", "1");
    assert.equal(await video.getAttribute("src"), null);
    assert(await p.locator("#momentCover").isVisible());
    await p.locator("#peaks button").nth(1).click();
    const peak = require("../outputs/moments.json")[1].peaks[1];
    await p.waitForFunction((t) => {
      const v = document.querySelector("#resultVideo");
      return v.readyState >= 2 && Math.abs(v.currentTime - t) < 0.05;
    }, peak.t);
    assert((await video.getAttribute("src")).endsWith(peak.clip + ".mp4"));
    assert.deepEqual(errors, []);
    console.log(
      "108 aggregate selections, annotations, chart widths, deep links, CSV-free record links and integrity recovery passed.",
    );
  } finally {
    await b.close();
  }
}
module.exports = { check };
if (require.main === module)
  local().catch((e) => {
    console.error(e);
    process.exitCode = 1;
  });
