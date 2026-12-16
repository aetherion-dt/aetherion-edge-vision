const { chromium } = require("playwright-core"),
  assert = require("node:assert/strict");
// Validate the lightweight home graphics against the published tables.
// A changed count is a disagreement, independent of correctness.
const video = require("../outputs/video-agreement.json").comparisons.find(
  (c) =>
    c.model === "scale" &&
    c.cutoff === 0.35 &&
    c.a === "direct" &&
    c.b === "shipped",
);
const minutes = require("../outputs/cadence.json").soak[0].channels[3].minutes;
const visibility = minutes.map((row) =>
  Math.round((1000 * row.visible) / row.eligible),
);
const low = visibility.indexOf(Math.min(...visibility));
const alerts = require("../outputs/alert-study.json").results.full["0.3"].trend;
async function checkLinks(p, lang) {
  const check = (href, filename, query) => {
    const u = new URL(href);
    assert(u.pathname.endsWith("/" + filename));
    for (const [k, v] of Object.entries(query))
      assert.equal(u.searchParams.get(k), v);
  };
  const additional = p.locator("#studyShortcuts a");
  const more = await additional.evaluateAll((links) =>
    links.map((a) => a.href),
  );
  assert.equal(more.length, 8);
  check(more[0], "fall-review.html", { lang });
  check(more[1], "timing.html", {
    lang,
    feeds: "1234",
    workers: "2",
    basis: "frame",
    block: "1",
  });
  assert.equal(new URL(more[1]).hash, "#workers");
  check(more[2], "timing.html", {
    lang,
    longRun: "2",
    longMinute: "1",
    longMeasure: "shown",
  });
  assert.equal(new URL(more[2]).hash, "#worker-minutes");
  check(more[3], "parking.html", { lang });
  check(more[4], "campus.html", { lang });
  check(more[5], "worksite.html", { lang });
  check(more[6], "continuity.html", { lang });
  check(more[7], "tracker.html", { lang });
  const main = p.locator("#studyLinks");
  const values = await main.locator("strong").allInnerTexts();
  assert.deepEqual(values, [
    video.outcomes.countChanged + " / " + video.rows.length,
    (visibility[low] / 10).toFixed(1) + "%",
    alerts.tp + " / " + alerts.events,
  ]);
  assert.deepEqual(
    await main
      .locator(".sampleCells i")
      .evaluateAll((bars) => bars.map((b) => b.classList.contains("lit"))),
    video.rows.map((row) => row.left !== row.right),
  );
  assert.equal(await main.locator(".sampleDots i").count(), alerts.events);
  assert.equal(await main.locator(".sampleDots .lit").count(), alerts.tp);
  const coords = await main
    .locator("polyline")
    .evaluate((line) => Array.from(line.points, (pt) => [pt.x, pt.y]));
  assert.equal(coords.length, 30);
  for (const [i, [x, y]] of coords.entries()) {
    assert.equal(x, 4 + i * 10);
    assert(Math.abs((50 - y) / 0.046 - visibility[i]) < 0.12);
  }
  assert.equal(
    Number(await main.locator("circle").getAttribute("cx")),
    coords[low][0],
  );
  const [a, b, c] = await main
    .locator("a")
    .evaluateAll((links) => links.map((l) => l.href));
  check(a, "inputs.html", {
    view: "video",
    net: "scale35",
    clip: "works",
    tick: "40",
    pair: "direct-shipped",
    lang,
  });
  check(b, "timing.html", {
    provider: "WASM",
    metric: "coverage",
    repeat: "1",
    minute: String(low + 1),
    lang,
  });
  assert.equal(new URL(b).hash, "#long");
  check(c, "fall-study" + (lang === "en" ? "" : "." + lang) + ".html", {});
  assert.equal(await p.getAttribute("#researchJump", "href"), "#researchNow");
  for (const width of [320, 375, 768, 970, 1280, 1450]) {
    await p.setViewportSize({ width, height: 920 });
    assert(
      await additional.evaluateAll((links) =>
        links.every(
          (a) =>
            a.scrollWidth <= a.clientWidth + 1 &&
            a.getBoundingClientRect().right <= innerWidth + 1,
        ),
      ),
    );
    assert(
      await main
        .locator("a")
        .evaluateAll((links) =>
          links.every(
            (el) =>
              el.scrollWidth <= el.clientWidth + 1 &&
              el.getBoundingClientRect().right <= innerWidth + 1,
          ),
        ),
    );
  }
}
(async () => {
  const b = await chromium.launch({ channel: "chrome" });
  try {
    const p = await b.newPage({
      locale: "en-US",
      viewport: { width: 1440, height: 1080 },
    });
    const errors = [];
    p.on("pageerror", (e) => errors.push(e.message));
    p.setDefaultTimeout(12000);
    await p.goto((process.argv[2] || "http://127.0.0.1:8787/") + "#trials");
    await p.waitForSelector("#studyPick");
    await p.waitForSelector("#openLocal");
    await p.waitForTimeout(300);
    assert.match(await p.innerText(".methods"), /88.0%/);
    assert.match(await p.innerText("#trials"), /50.5%/);
    if (process.argv[3])
      await p.locator("#trials").screenshot({ path: process.argv[3] });
    for (const lang of ["ja", "ko", "en"]) {
      await p.selectOption("#locale", lang);
      await p.waitForTimeout(200);
      await checkLinks(p, lang);
      for (const sel of ["metricPick", "maskPick", "eventPick", "studyPick"])
        await p.selectOption("#" + sel, "3");
      assert.match(await p.innerText(".methods"), /40/);
      assert.equal(await p.locator(".actionRow").count(), 10);
    }
    await p.setViewportSize({ width: 375, height: 812 });
    assert(await p.evaluate(() => document.documentElement.scrollWidth <= 375));
    await p.click("#researchJump");
    assert.equal(new URL(p.url()).hash, "#researchNow");
    await p.waitForFunction(
      () =>
        document.querySelector("#researchNow").getBoundingClientRect().top < 55,
    );
    await p.reload();
    await p.waitForSelector("#openLocal");
    await p.waitForFunction(
      () =>
        Math.abs(
          document.querySelector("#researchNow").getBoundingClientRect().top,
        ) < 55,
    );
    // Keep a report pending until a direct link has landed on desktop.
    // The anchor must not depend on the order in which the files arrive.
    await p.setViewportSize({ width: 1440, height: 1000 });
    let release;
    const pending = new Promise((resolve) => {
      release = resolve;
    });
    await p.route("**/outputs/scale-trial.json", async (route) => {
      await pending;
      await route.continue();
    });
    const base = new URL(process.argv[2] || "http://127.0.0.1:8787/");
    const inPlace = () =>
      document.querySelector("#researchNow").getBoundingClientRect().top;
    try {
      await p.goto(new URL("?lang=ko#researchNow", base).href);
      await p.waitForSelector("#trials[aria-busy=true]");
      await p.waitForSelector("#openLocal");
      await p.waitForFunction(
        () => !!window.visionText && document.documentElement.lang === "ko",
      );
      assert(Math.abs(await p.evaluate(inPlace)) < 55);
    } finally {
      release();
    }
    await p.waitForSelector("#studyPick");
    assert(Math.abs(await p.evaluate(inPlace)) < 55);
    await p.unroute("**/outputs/scale-trial.json");
    await p.route("**/outputs/scale-trial.json", (route) =>
      route.fulfill({ status: 503, body: "Unavailable" }),
    );
    await p.reload();
    await p.waitForSelector('#trials[aria-busy="false"]');
    assert.match(await p.innerText("#trials"), /평가 결과/);
    await p.selectOption("#locale", "ja");
    await p.waitForFunction(() =>
      document.querySelector("#trials").textContent.includes("読み込めません"),
    );
    assert.equal(await p.locator("#studyLinks a").count(), 3);
    assert.deepEqual(errors, []);
    console.log(
      "Study metrics, graphic data, deep links, cohorts, six widths and three locales OK",
    );
  } finally {
    await b.close();
  }
})();
