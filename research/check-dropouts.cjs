// Verify the public replay against the published numbers in a disposable
// localhost browser. Only the pose-only views are eligible for capture.
"use strict";
const { chromium } = require("playwright-core");
const fs = require("node:fs"),
  path = require("node:path"),
  assert = require("node:assert/strict");
const input = new URL(process.argv[2] || "http://127.0.0.1:8787/");
assert(
  input.protocol === "http:" &&
    input.hostname === "127.0.0.1" &&
    input.pathname === "/" &&
    !input.search &&
    !input.hash &&
    !input.username &&
    !input.password,
);
const file = (name) =>
  JSON.parse(
    fs.readFileSync(
      path.join(__dirname, "..", "outputs", name + ".json"),
      "utf8",
    ),
  );
const { series } = require("../dropouts.js");
const study = file("loss-study"),
  samples = file("loss-examples"),
  clips = file("alert-playback").clips;
let dest;
if (process.argv[3]) {
  const name = process.argv[3];
  assert(/^[a-z][a-z0-9-]{0,39}$/.test(name));
  const work = path.resolve(__dirname, "../work");
  fs.mkdirSync(work, { recursive: true, mode: 0o700 });
  assert.equal(fs.realpathSync(work), work);
  dest = path.join(work, name);
  fs.mkdirSync(dest, { mode: 0o700 });
}
// Second calculation from the decision strings. Model a graph on available
// times. An interval is reachable if every jump is one or two ticks.
function checkResults() {
  let count = 0;
  for (const [key, clip] of Object.entries(clips))
    for (const mask of ["clear", "lower"])
      for (const rule of ["instant", "trend"])
        for (const k of [0, 1, 2, 4])
          for (let phase = 0; phase < 8; phase++)
            for (const limit of [1, 3, 5]) {
              const r = series(samples, clip, key, mask, rule, k, phase, limit);
              const s = samples.clips[key][mask][k][phase % (2 * k || 1)][rule];
              const n = s.length,
                end = clip.frames * 50;
              assert.equal(r.line, s);
              assert.equal(r.count, [...s].filter((c) => c !== "-").length);
              const positive = Array.from(
                { length: n },
                (_, j) =>
                  s[j] === "F" || (s[j - 1] === "F" && s[j + 1] === "F"),
              );
              const spans = [];
              for (let j = 0; j < n; j++) {
                if (!positive[j]) continue;
                const first = j;
                while (positive[j + 1]) j++;
                spans.push([200 * first, Math.min(200 * (j + 1), end)]);
              }
              assert.deepEqual(r.spans, spans);
              if (clip.reference) {
                const [x, y] = clip.reference;
                const overlap = ([l, h]) =>
                  Math.max(0, Math.min(y, h) - Math.max(x, l)) /
                  (Math.max(h, y) - Math.min(x, l));
                const best = Math.max(0, ...spans.map(overlap));
                let possible = 0;
                for (let a = 0; a < n; a++) {
                  const ok = [];
                  for (let b = a; b < n; b++) {
                    ok[b] = s[b] !== "-" && (a === b || ok[b - 1] || ok[b - 2]);
                    if (ok[b])
                      possible = Math.max(
                        possible,
                        overlap([200 * a, Math.min(end, 200 * (b + 1))]),
                      );
                  }
                }
                assert.equal(r.best, best);
                assert.equal(r.ceiling, possible);
                assert(r.best <= r.ceiling);
                assert.equal(
                  r.result,
                  best >= limit / 10
                    ? "yes"
                    : possible >= limit / 10
                      ? "no"
                      : "impossible",
                );
              } else {
                assert.equal(r.ceiling, null);
                assert.equal(r.best, null);
                assert.equal(
                  r.result,
                  clip.status === "missing"
                    ? "unscored"
                    : spans.length
                      ? "false"
                      : "quiet",
                );
              }
              count++;
            }
  return count;
}
async function run() {
  const checks = checkResults();
  const browser = await chromium.launch({ channel: "chrome", headless: true });
  const errors = [],
    movies = [];
  try {
    const page = await browser.newPage({
      viewport: { width: 1580, height: 1030 },
      deviceScaleFactor: dest ? 1.5 : 1,
      reducedMotion: "reduce",
      serviceWorkers: "block",
    });
    page.setDefaultTimeout(13000);
    page.on("pageerror", (e) => errors.push(e.message));
    page.on("response", (r) => {
      if (r.status() >= 400) errors.push("HTTP " + r.status());
    });
    await page.addInitScript(() => {
      Object.defineProperty(navigator, "clipboard", {
        value: {
          writeText: async (s) => {
            window.shareForTest = s;
          },
        },
      });
    });
    let breakFile = "";
    await page.route("**/*", async (route) => {
      const req = route.request(),
        url = new URL(req.url());
      if (["data:", "blob:"].includes(url.protocol)) return route.continue();
      if (
        url.origin !== input.origin ||
        req.method() !== "GET" ||
        !url.pathname.startsWith(input.pathname)
      ) {
        errors.push("Unexpected request");
        return route.abort();
      }
      if (url.pathname.endsWith(".mp4")) movies.push(url.pathname);
      if (breakFile && url.pathname.endsWith(breakFile))
        return route.fulfill({ status: 200, body: "changed" });
      return route.continue();
    });
    const go = async (params) =>
      page.goto(new URL("dropouts.html?" + params, input).href);
    const ready = () =>
      page.waitForFunction(
        () =>
          window.visionText &&
          document.getElementById("dlImage").dataset.tick &&
          !document.getElementById("dlContents").hidden &&
          document.getElementById("dlNoFrame").hidden,
      );
    const shown = () =>
      page.waitForFunction(
        () =>
          document.getElementById("dlNoFrame").hidden &&
          document.getElementById("dlImage").dataset.tick ===
            document.getElementById("dlTime").value &&
          !document.getElementById("dlImage").classList.contains("dl-seeking"),
      );
    const sel = (id, val) => page.selectOption("#dl" + id, String(val));
    const menu = page.locator("#demo-menu");
    const resize = async (width, height = 1030) => {
      await page.setViewportSize({ width, height });
      const side = await page.evaluate(
        () => document.documentElement.scrollWidth - innerWidth,
      );
      assert(side <= 1);
    };
    const capture = async (lang, name, top, bottom = top) => {
      if (!dest) return;
      await page.evaluate(() => document.fonts.ready);
      await page.mouse.move(0, 0);
      const rect = await page.evaluate(
        ([a, b]) => {
          const first = document.querySelector(a).getBoundingClientRect(),
            last = document.querySelector(b).getBoundingClientRect();
          const x = Math.max(0, Math.floor(first.left + scrollX) - 10),
            y = Math.max(0, Math.floor(first.top + scrollY) - 10);
          return {
            x,
            y,
            width: Math.ceil(first.right + scrollX) - x + 10,
            height: Math.ceil(last.bottom + scrollY) - y + 10,
          };
        },
        [top, bottom],
      );
      assert(rect.width > 300 && rect.height > 340);
      const suffix = lang === "en" ? "" : "." + lang;
      assert.equal(movies.length, 0);
      await page.screenshot({
        type: "jpeg",
        quality: 92,
        path: path.join(dest, name + suffix + ".jpg"),
        fullPage: true,
        clip: rect,
        animations: "disabled",
      });
    };
    for (const lang of ["en", "ko", "ja"]) {
      await resize(1580);
      await go("lang=" + lang);
      await ready();
      if (
        await page.evaluate(() =>
          document.documentElement.classList.contains("day"),
        )
      )
        await menu.locator("#theme").click();
      assert.equal(
        await page.evaluate(() => document.documentElement.lang),
        lang,
      );
      assert.deepEqual(
        await page.locator('[data-field="best"]').allTextContents(),
        ["70.0%", "22.9%"],
      );
      assert.deepEqual(
        await page.locator('[data-field="bound"]').allTextContents(),
        ["97.2%", "22.9%"],
      );
      assert.deepEqual(
        await page.locator(".dl-summary strong").allTextContents(),
        ["32", "5.5", "26.5", "20.88", "0", "47.38"],
      );
      await capture(lang, "replay", ".dl-lead", "#example");
      await menu.locator("#theme").click();
      await capture(lang, "phase", "#study", ".dl-charts");
      await resize(390, 844);
      await capture(lang, "phone", ".dl-lead", ".dl-view");
      assert(await page.locator("#dlMini").isVisible());
      assert(!(await page.locator("#dlTools").isVisible()));
      await page.click("#dlCustomize");
      assert(await page.locator("#dlTools").isVisible());
      await page.click("#dlCustomize");
    }
    await resize(1480);
    await go(
      "lang=en&clip=../unknown&method=no&phase=-1&mask=private&run=3&mode=webcam&tick=1000&scope=5&threshold=11",
    );
    await ready();
    const controls = () =>
      page.evaluate(() =>
        ["Example", "Run", "Limit", "Phase", "Time"].map(
          (k) => document.getElementById("dl" + k).value,
        ),
      );
    assert.deepEqual(await controls(), ["forward", "4", "3", "0", "20"]);
    for (const key of Object.keys(clips)) {
      await sel("Example", key);
      await shown();
      const n = Math.ceil(clips[key].frames / 4);
      const seek = async (i) => {
        await page.locator("#dlTime").fill(String(i));
        await shown();
      };
      for (const i of [n - 1, 0, Math.floor(n / 2)]) await seek(i);
      for (const [mask, run, q, phase, method] of [
        ["lower", 2, 5, 7, "instant"],
        ["clear", 4, 1, 2, "trend"],
      ]) {
        await page.click("#dlMask");
        await sel("Run", run);
        await sel("Limit", q);
        await sel("Phase", phase);
        await page.click('[data-rule="' + method + '"]');
        const expected = study.results[mask].byRun;
        const read = await page.locator(".dl-summary strong").allTextContents();
        const both = [1, run].map(
          (k) => expected[k][phase % expected[k].length].events.methods[method],
        );
        const values = [
          (m) => m.byThreshold[q].tp,
          (m) => m.first.withinSecond,
          (m) => m.byThreshold[q].outcome.delivery,
        ];
        assert.deepEqual(
          read,
          values.flatMap((fn) => both.map((m) => String(fn(m)))),
        );
        for (const [idx, k] of [1, run].entries()) {
          const s = series(samples, clips[key], key, mask, method, k, phase, q);
          assert.equal(
            await page
              .locator(".dl-verdict")
              .nth(idx)
              .getAttribute("data-result"),
            s.result,
          );
          const marks = await page
            .locator(".dl-cellbox")
            .nth(idx)
            .locator("[data-mark]")
            .evaluateAll((nodes) => nodes.map((n) => n.dataset.mark).join(""));
          assert.equal(marks, s.line);
        }
      }
    }
    await page.click("#dlReset");
    await page.click("#dlStart");
    await shown();
    assert.equal((await controls()).at(-1), "13");
    await page.click("#dlPrev");
    await page.click("#dlNext");
    await shown();
    const offset = await page.evaluate(() => {
      const track = document
        .querySelector("#dlTruth .dl-rail")
        .getBoundingClientRect();
      const cursor = document
        .querySelector("#dlTruth .dl-caret")
        .getBoundingClientRect();
      return (cursor.left + cursor.width / 2 - track.left) / track.width;
    });
    assert(Math.abs(offset - 2600 / 6500) < 0.0002);
    await page.click("#dlPlay");
    await page.waitForFunction(
      () => Number(document.getElementById("dlImage").dataset.tick) > 13,
    );
    await page.click("#dlPlay");
    await page.click('[data-offset="5"]');
    await page.click("#dlMask");
    await page.click("#dlTrail");
    await page.click("#dlShare");
    const share = await page.evaluate(() => window.shareForTest);
    assert.equal(new URL(share).searchParams.get("trail"), "off");
    const current = await controls();
    await page.goto(share);
    await ready();
    assert.deepEqual(await controls(), current);
    await menu.locator("#locale").selectOption("ko");
    await page.waitForFunction(() => document.documentElement.lang === "ko");
    assert.equal(
      await page.locator("#dlMask").getAttribute("aria-pressed"),
      "true",
    );
    assert.equal(
      await page.locator('[data-offset="5"]').getAttribute("aria-pressed"),
      "true",
    );
    await page.click("#dlBack");
    await page.waitForSelector("#frMissing");
    const hop = new URL(page.url());
    assert.equal(hop.searchParams.get("mode"), "pose");
    assert.equal(hop.searchParams.get("mask"), "35");
    assert.equal(
      Number(hop.searchParams.get("frame")),
      Number(current.at(-1)) * 4,
    );
    await page.click("#frMissing");
    await ready();
    assert.equal((await controls()).at(-1), current.at(-1));
    await page.goBack();
    await page.waitForSelector("#frMissing");
    await page.goForward();
    await ready();
    breakFile = "loss-study.json";
    await go("lang=en&tick=8");
    await page.waitForSelector("#dlRetry");
    assert(await page.locator("#dlContents").isHidden());
    breakFile = "";
    await page.click("#dlRetry");
    await ready();
    breakFile = "alert-pose-backward.png";
    await sel("Example", "backward");
    await page.waitForSelector("#dlMediaRetry");
    breakFile = "";
    await page.click("#dlMediaRetry");
    await shown();
    assert.deepEqual(movies, []);
    for (const key of Object.keys(clips)) {
      await sel("Example", key);
      await shown();
      for (const mode of ["video", "both"]) {
        await page.click('[data-mode="' + mode + '"]');
        await shown();
        assert.equal(movies.at(-1).split("/").at(-1), key + ".mp4");
        await page
          .locator("#dlTime")
          .fill(String(Math.ceil(clips[key].frames / 4) - 1));
        await shown();
        await page.click("#dlPrev");
        await shown();
      }
      await page.click('[data-mode="pose"]');
      await shown();
    }
    await page.evaluate(() => {
      for (const k of ["both", "pose", "video", "pose"])
        document.querySelector('[data-mode="' + k + '"]').click();
    });
    await shown();
    assert.deepEqual(errors, []);
    console.log(
      browser.version(),
      checks,
      "replay and ceiling checks, 6 clips, 3 languages, 0 movie requests before explicit selection, retry and back/forward passed",
    );
  } finally {
    await browser.close();
  }
}
run().catch((e) => {
  console.error(e);
  process.exitCode = 1;
});
