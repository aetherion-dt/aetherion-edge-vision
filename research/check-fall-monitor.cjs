// Chrome, playwright-core and offline.py serve --profile all.
// This exercises the actual ONNX model in the browser on public video.
// All media devices supplied to Chrome are synthetic. No upload, recording or screenshot.
const assert = require("node:assert/strict");
const { chromium } = require("playwright-core");
const base = new URL(process.argv[2] || "http://127.0.0.1:8787/");
assert.equal(base.hostname, "127.0.0.1");
const ready = '#reviewPlayer[data-ready="yes"]';
const session = async (p) =>
  p.evaluate(() => {
    const id = (s) => document.getElementById(s);
    return {
      url: location.href,
      source: [...document.querySelectorAll("#screens .src")].map(
        (n) => n.value,
      ),
      models: [...document.querySelectorAll("#screens .model")].map(
        (n) => n.value,
      ),
      channel: id("filter").value,
      risk: document.querySelector("#riskGrid [aria-pressed=true]").dataset
        .type,
      verdict: id("verdictFilter").value,
      decision: id("decision").value,
      detail: id("description").textContent,
      metadata: id("metadata").checked,
      policy: id("policy").value,
    };
  });
async function checks(p) {
  // Hold back one required manifest. The dialog must not open on an empty board.
  let release;
  const pending = new Promise((resolve) => {
    release = resolve;
  });
  await p.route(
    "**/media/distance.json",
    async (route) => {
      await pending;
      await route.continue();
    },
    { times: 1 },
  );
  await p.goto(
    new URL("dispatch.html?lang=ko&clip=forward&measure=1", base).href,
  );
  try {
    assert.equal(await p.locator("#screens video").count(), 0);
    assert(await p.locator("#sampleCompare").isHidden());
    assert(await p.locator("#start").isDisabled());
  } finally {
    release();
  }
  await p.waitForSelector("#sampleCompare");
  assert.equal(await p.locator("#screens video").count(), 4);
  assert(await p.locator("#start").isEnabled());
  const privateCases = await p.evaluate(() => {
    const button = document.getElementById("compareEvent"),
      api = window.monitorReview;
    return [
      ["cam", "multi", 1],
      ["file", "multi", 2],
      ["paired", "multi", 1],
      ["forward", "person", 1],
      ["forward", "multi", NaN],
      ["backward", "multi", -1],
      ["seated", "multi", Infinity],
      ["__proto__", "multi", 1],
      ["forward", "multi", 1],
      ["backward", "multi", 2],
      ["seated", "multi", 3],
      [null, null, null],
    ].map((args) => {
      api.select(...args);
      return !button.hidden;
    });
  });
  assert.deepEqual(privateCases, [
    false,
    false,
    false,
    false,
    false,
    false,
    false,
    false,
    true,
    true,
    true,
    false,
  ]);
  await p.click("#sampleCompare");
  await p.waitForSelector(ready);
  assert.equal(await p.locator("#reviewPlayer [data-case]").count(), 6);
  await p.click("#reviewPlayer [data-case=pickup]");
  await p.keyboard.press("Escape");
  await p.waitForFunction(
    () =>
      !history.state?.fallReplay && !document.getElementById("fallReview").open,
  );
  assert.equal(await p.locator("video").count(), 4);
  await p.check("#metadata");
  await p.evaluate(() => {
    window.measured = [0, 0, 0, 0];
    window.activeProviders = new Set();
    window.addEventListener("vision:sample", ({ detail }) => {
      measured[detail.channel - 1] += 1;
      activeProviders.add(detail.provider);
    });
  });
  await p.click("#start");
  await p.waitForFunction(() => measured.every((n) => n > 0), null, {
    timeout: 90000,
  });
  await p.selectOption("#filter", "0");
  await p.click('#riskGrid [data-type="multi"]');
  await p.locator("#events button").first().click({ timeout: 90000 });
  await p.waitForSelector("#compareEvent");
  const before = await session(p);
  assert.equal(before.source[0], "forward");
  assert(before.metadata);
  assert.equal(before.models[0], "multi");
  assert.equal(before.risk, "multi");
  assert.equal(await p.locator("#shot").getAttribute("src"), null);
  await p.click("#compareEvent");
  await p.waitForSelector(ready);
  const first = await p.evaluate(() => ({
    frame: +document.getElementById("reviewPlayer").dataset.frame,
    ms: document.querySelector("#reviewPlayer video").currentTime * 1000,
    count: measured.slice(),
    history: history.state,
    link: document.getElementById("fullReplay").href,
    note: document.getElementById("reviewInfo").textContent,
  }));
  assert.deepEqual(first.history, { fallReplay: true });
  assert.equal(Math.floor(first.ms / 50), first.frame);
  assert(
    Math.abs(parseFloat(first.note.match(/\d+\.\d+/)[0]) * 1000 - first.ms) <=
      55,
  );
  assert.equal(new URL(first.link).searchParams.get("clip"), "forward");
  assert.equal(await p.locator("#reviewPlayer [data-case]").count(), 0);
  await p.click("#reviewPlayer [data-first=instant]");
  await p.click("#reviewPlayer [data-origin]");
  assert.equal(
    +(await p.locator("#reviewPlayer").getAttribute("data-frame")),
    first.frame,
  );
  await p.click("#reviewPlayer [data-mode=pose]");
  await p.waitForSelector(ready);
  assert.equal(await p.locator("video").count(), 4);
  await p.waitForFunction(
    (start) => measured.every((n, i) => n > start[i]),
    first.count,
    { timeout: 35000 },
  );
  const providers = await p.evaluate(() => [...activeProviders]);
  assert(providers.includes("WASM") || providers.includes("WebGPU"));
  await p.goBack();
  await p.waitForSelector("#fallReview", { state: "hidden" });
  assert.deepEqual(await session(p), before);
  assert.equal(
    await p.evaluate(() => document.activeElement.id),
    "compareEvent",
  );
  await p.click("#compareEvent");
  await p.waitForSelector(ready);
  await p.click("#reviewBack");
  await p.waitForFunction(() => !history.state?.fallReplay);
  assert.deepEqual(await session(p), before);
  assert.equal(await p.locator("video").count(), 4);
  await p.click("#stop");
  assert.equal(await p.locator("#reviewPlayer *").count(), 0);
  console.log(
    "Four channels continued during the live alert review. Back, return button, filters, focus, redaction and teardown passed.",
    providers,
  );
}
(async () => {
  const browser = await chromium.launch({
    channel: "chrome",
    args: [
      "--use-fake-device-for-media-stream",
      "--use-fake-ui-for-media-stream",
    ],
  });
  try {
    const context = await browser.newContext({
      viewport: { width: 1440, height: 1050 },
      locale: "ko-KR",
      serviceWorkers: "block",
    });
    const errors = [];
    await context.route("**/*", (route) => {
      const req = route.request(),
        u = new URL(req.url());
      if (["data:", "blob:"].includes(u.protocol)) return route.continue();
      if (u.origin === base.origin && ["GET", "HEAD"].includes(req.method()))
        return route.continue();
      errors.push([u.hostname, req.method()]);
      return route.abort();
    });
    const p = await context.newPage();
    p.on("pageerror", (e) => errors.push(e.message));
    p.setDefaultTimeout(12000);
    await checks(p);
    assert.deepEqual(errors, []);
  } finally {
    await browser.close();
  }
})().catch((e) => {
  console.error(e);
  process.exitCode = 1;
});
