// End-to-end tests against an allow-listed server (quickstart.py or offline.py).
const { chromium } = require("playwright-core"),
  assert = require("node:assert/strict");
const base = process.argv[2] || "http://127.0.0.1:8787/";
// A slow dictionary should not reset either the link's language or a user's
// selection. Hold the dictionary until the toolbar has appeared.
async function checkLanguageStartup(p) {
  const pattern = "**/translations.js";
  let release;
  const gate = new Promise((done) => {
    release = done;
  });
  await p.route(
    pattern,
    async (route) => {
      await gate;
      await route.continue();
    },
    { times: 1 },
  );
  const started = p.waitForRequest(pattern);
  try {
    await p.goto(base + "evidence.html?lang=ja&condition=jpeg#quality", {
      waitUntil: "domcontentloaded",
    });
    await started;
    assert.equal(await p.locator("html").getAttribute("lang"), "ja");
    assert.equal(await p.inputValue("#locale"), "ja");
    assert(await p.isDisabled("#locale"));
  } finally {
    release();
  }
  await p.waitForSelector("#locale:enabled");
  await p.selectOption("#locale", "en");
  const url = new URL(p.url());
  assert.equal(url.searchParams.get("lang"), "en");
  assert.equal(url.searchParams.get("condition"), "jpeg");
  assert.equal(url.hash, "#quality");
  assert.equal(await p.locator("html").getAttribute("lang"), "en");
  await p.goto("about:blank");
}
// The quality link can open before the truck and holdout data arrive.
// Keep both pending while the user changes language.
async function checkPendingExplanation(p) {
  const files = ["truck-reference", "detector-holdout"];
  let release;
  const hold = new Promise((done) => {
    release = done;
  });
  const requests = [];
  for (const file of files) {
    const pattern = "**/outputs/" + file + ".json";
    await p.route(
      pattern,
      async (route) => {
        await hold;
        await route.continue();
      },
      { times: 1 },
    );
    requests.push(p.waitForRequest(pattern));
  }
  await p.goto(base + "evidence.html?condition=jpeg&lang=en#quality", {
    waitUntil: "domcontentloaded",
  });
  await Promise.all(requests);
  try {
    for (const [lang, marker] of [
      ["en", /frame 112/i],
      ["ja", /フレーム112/],
      ["ko", /112번 프레임/],
      ["en", /frame 112/i],
    ]) {
      if ((await p.locator("html").getAttribute("lang")) !== lang)
        await p.selectOption("#locale", lang);
      assert.equal(await p.locator("html").getAttribute("lang"), lang);
      assert.equal(await p.locator("#modelStats .score").count(), 0);
      assert(await p.isHidden("#interpret"));
      const message = await p.innerText("#explanation");
      assert.match(message, marker);
      assert.match(message, /0\.4998/);
      assert.match(message, /0\.49\b/);
      if (lang !== "ko")
        assert.doesNotMatch(await p.innerText("body"), /[가-힣]/);
    }
  } finally {
    release();
  }
  await p.waitForSelector("#paint rect", { state: "attached" });
  await p.waitForSelector("#interpret:visible");
  assert.match(await p.innerText("#interpret"), /RT-DETRv4-S/);
  assert.equal(await p.locator(".score output").last().innerText(), "0.4998");
  assert.doesNotMatch(await p.innerText("body"), /[가-힣]/);
}
(async () => {
  const b = await chromium.launch({ channel: "chrome" });
  const fail = [];
  try {
    const p = await b.newPage({
      locale: "ko-KR",
      viewport: { width: 1440, height: 996 },
      reducedMotion: "reduce",
    });
    p.setDefaultTimeout(9000);
    p.on("pageerror", (e) => fail.push(e.message));
    p.on("request", (r) => {
      if (
        !["GET", "HEAD"].includes(r.method()) ||
        new URL(r.url()).origin !== new URL(base).origin
      )
        fail.push(r.url().slice(0, 100));
    });
    await checkLanguageStartup(p);
    await checkPendingExplanation(p);
    await p.goto(base + "evidence.html?frame=112");
    await p.waitForSelector("#paint rect", { state: "attached" });
    assert.equal(await p.locator("#paint rect").count(), 3);
    assert.equal(await p.locator(".different").count(), 3);
    assert.equal(await p.locator(".score output").last().innerText(), "0.4998");
    await p.locator("#threshold").press("ArrowLeft");
    assert.equal(await p.locator(".different").count(), 0);
    assert.equal(await p.locator("#jumpDiff").isDisabled(), true);
    await p.click("#reset");
    await p.click("#jumpDiff");
    await p.waitForFunction(
      () =>
        document.querySelector("#frameVideo").currentTime > 7.19 &&
        !document.querySelector("#frameVideo").seeking,
    );
    assert.match(await p.locator("#frameID").innerText(), /F144/);
    await p.focus("#slot9");
    await p.keyboard.press("ArrowRight");
    assert.equal(await p.getAttribute("#slot0", "aria-pressed"), "true");
    assert.ok(
      await p.locator("#slot0").evaluate((n) => n === document.activeElement),
    );
    await p.click("#slot7");
    await p.click("#shared");
    assert.match(await p.innerText("#results"), /434/);
    assert.match(await p.innerText("#results"), /58.2%/);
    await p.click("#calibrated");
    assert.match(await p.innerText("#results"), /112/);
    const held = await p.innerText("#results");
    await p.waitForSelector("#pairedChanges .qRow");
    const browser = require("../outputs/browser-inputs.json");
    await p.waitForSelector("#inputSummary .inputRow");
    for (const i of [2, 1, 0]) {
      await p.click('#inputButtons [data-input="' + i + '"]');
      const measurement = browser.summary[i];
      for (const [path, values] of [
        ["via", measurement.viewport],
        ["direct", measurement.source],
      ]) {
        const text = await p.innerText("#inputSummary ." + path);
        assert.ok(text.includes(values[2] + " / " + browser.truth[1]));
        assert.ok(text.includes(String(values[1])));
      }
      const direct = await p.innerText("#inputSummary .direct .pathExample");
      assert.match(direct, i === 0 ? /480 × 640/ : /640 × 640/);
      assert.ok(
        (await p.innerText(".pathDelta")).includes(
          measurement.changedImages + " / 300",
        ),
      );
    }
    const study = await p.locator('meta[name="edge-study"]').count();
    assert.equal(await p.locator("#sourcePreview").isVisible(), Boolean(study));
    if (study)
      assert.match(
        await p.getAttribute("#sourcePreview", "href"),
        /plan=source/,
      );
    const q = require("../outputs/detector-stress.json");
    for (const { key, cells } of q.summary.slice(1).reverse()) {
      await p.click('#variants [data-key="' + key + '"]');
      const lines = await p.locator("#pairedChanges .qRow").allTextContents();
      assert.equal(lines.length, 3);
      [0, 2, 1].forEach((i, k) => {
        assert(
          lines[k].includes(
            ((100 * cells[i].counts[2]) / q.truth[1]).toFixed(1) + "%",
          ),
        );
        assert(lines[k].includes(["40.7%", "58.2%", "37.2%"][k] + " →"));
        assert(lines[k].includes("→ " + cells[i].counts[1]));
      });
      assert.equal(await p.innerText("#results"), held);
    }
    await p.click('#variants [data-key="jpeg"]');
    await p.locator("#tune").press("ArrowLeft");
    assert.match(await p.innerText("#calPreview"), /117/);
    assert.equal(await p.innerText("#results"), held);
    await p.reload();
    await p.waitForSelector("#paint rect", { state: "attached" });
    assert.equal(await p.inputValue("#tune"), "50");
    await p.waitForSelector('#variants [data-key="jpeg"][aria-pressed="true"]');
    assert.equal(await p.inputValue("#threshold"), "50");
    await p.click("#sameScene");
    await p.waitForFunction(
      () => document.getElementById("film")?.readyState >= 2,
    );
    assert.equal(await p.inputValue("#seek"), "28");
    assert.equal(
      await p.locator("#film").evaluate((v) => Math.round(v.currentTime * 20)),
      112,
    );
    await p.locator("#split").press("ArrowRight");
    await p.click("#gapNext");
    const index = Number(await p.inputValue("#seek"));
    const counts = await p.locator("#metrics em").allTextContents();
    assert.notEqual(counts[0], counts[1]);
    await p.click("#trialSpot");
    await p.waitForSelector("#curve path", { state: "attached" });
    assert.equal(new URL(p.url()).hash, "#holdout");
    await p.click("#back");
    await p.waitForSelector("#gapMap .current");
    assert.equal(await p.inputValue("#seek"), String(index));
    assert.equal(await p.inputValue("#split"), "51");
    await p.reload();
    await p.waitForSelector("#gapMap .current");
    assert.equal(await p.inputValue("#seek"), String(index));
    await p.setViewportSize({ width: 390, height: 844 });
    await p.click("#more");
    await p.keyboard.press("Escape");
    assert.equal(await p.getAttribute("#more", "aria-expanded"), "false");
    await p.goto(base + "evidence.html?lang=ja&frame=-3&iou=1000");
    await p.waitForSelector("#paint rect", { state: "attached" });
    assert.equal(await p.inputValue("#threshold"), "50");
    assert.equal(await p.locator("html").getAttribute("lang"), "ja");
    for (const lang of ["en", "ja", "ko"]) {
      await p.selectOption("#locale", lang);
      const body = await p.innerText("main");
      if (lang !== "ko") assert.doesNotMatch(body, /[가-힣]/);
      assert.ok(
        await p.evaluate(
          () => document.documentElement.scrollWidth <= innerWidth,
        ),
      );
    }
    const audit = require("../outputs/browser-aspects.json");
    await p.waitForSelector("#shapeMetrics .shapeCell");
    assert.equal(
      await p.getAttribute("#shapeChoice [aria-pressed=true]", "data-shape"),
      "near169",
    );
    for (const shape of ["portrait", "wide", "near169", "standard"]) {
      await p.click('[data-shape="' + shape + '"]');
      const current = new URL(p.url());
      assert.equal(current.searchParams.get("shape") ?? "near169", shape);
      assert.equal(current.hash, "#frame-shape");
      const data = audit.groups[shape];
      const cells = p.locator("#shapeMetrics .shapeCell");
      assert.equal(await cells.count(), 3);
      for (const [j, index] of [0, 2, 1].entries()) {
        const expected = data.results[index],
          cell = cells.nth(j);
        assert.deepEqual(
          await cell.locator(".shapeBar b").allTextContents(),
          expected.smallTP.map((v) => v + " / " + data.small),
        );
        assert.equal(
          await cell.locator("p b").innerText(),
          expected.personFP.join(" → "),
        );
        assert.equal(
          await cell.locator("small b").innerText(),
          [expected.gained, expected.tied, expected.lost].join(" / "),
        );
      }
    }
    await p.reload();
    await p.waitForSelector('[data-shape="standard"][aria-pressed="true"]');
    const pattern = "**/outputs/browser-aspects.json";
    await p.route(
      pattern,
      (route) =>
        route.fulfill({ json: { ...audit, paths: ["source", "viewport"] } }),
      { times: 1 },
    );
    await p.goto(base + "evidence.html?shape=unknown#frame-shape");
    await p.waitForSelector("#shapeFailure");
    assert.equal(await p.locator("#shapeChoice :enabled").count(), 0);
    await p.click("#shapeFailure button");
    await p.waitForSelector('[data-shape="near169"][aria-pressed="true"]');
    assert.ok(await p.isHidden("#shapeFailure"));
    await p.goto(base + "evidence.html?frame=0");
    await p.waitForFunction(
      () => document.querySelector("#paint").children.length === 3,
    );
    assert.equal(await p.getAttribute("#slot0", "aria-pressed"), "true");
    const n = await b.newPage({ javaScriptEnabled: false });
    for (const file of ["", "evidence.html"]) {
      await n.goto(base + file);
      assert.ok((await n.innerText("main")).includes("300"));
      assert.ok((await n.locator("main a").count()) >= 4);
    }
    assert.deepEqual(fail, []);
    console.log(
      "Truck thresholds, holdout isolation, scene handoff, browser history, locales, keyboard, JS-off OK",
    );
  } finally {
    await b.close();
  }
})().catch((e) => {
  console.error(e);
  process.exitCode = 1;
});
