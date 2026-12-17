// Disposable browser test only. A generated binary chart identifies every
// source frame. No real field material, accounts, labels or models are used.
"use strict";
const fs = require("node:fs"),
  path = require("node:path"),
  assert = require("node:assert/strict");
const { execFileSync } = require("node:child_process");
const { randomBytes } = require("node:crypto");
const { pathToFileURL } = require("node:url");
const { chromium, webkit } = require("playwright-core");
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
const root = path.resolve(__dirname, ".."),
  work = path.join(root, "work");
const apple = process.env.ENGINE === "webkit";
const python = process.env.PYTHON || "python3";
const code = "test-form-" + randomBytes(8).toString("hex");
const folder = path.join(work, code);
const fixture = (step) =>
  JSON.parse(
    execFileSync(
      python,
      [path.join(__dirname, "annotation_fixture.py"), step, code],
      { cwd: root, encoding: "utf8" },
    ),
  );
const errors = [],
  requests = [];
const waitFrame = (p, time) =>
  p.waitForFunction(
    (ms) =>
      !document.getElementById("anLab").hidden &&
      document.getElementById("anPreparing").hidden &&
      Number(document.getElementById("anPosition").value) === ms,
    time,
  );
const imageNumber = () => {
  const c = document.getElementById("anScreen"),
    g = c.getContext("2d");
  let value = 0;
  for (let i = 0; i < 8; i++)
    if (
      g.getImageData(((i + 0.5) * c.width) / 8, c.height / 2, 1, 1).data[0] >
      127
    )
      value |= 1 << i;
  return value;
};
const action = (p, key) => p.locator("#an" + key).click();
const pick = (p, key, value) => p.locator("#an" + key).selectOption(value);
const isShown = (p, key) => p.locator("#an" + key).isVisible();
const read = (p, key) => p.locator("#an" + key).innerText();
function observe(p) {
  p.setDefaultTimeout(7800);
  p.on("pageerror", (e) => errors.push(e.message));
  p.on("response", (r) => {
    if (r.status() >= 400)
      errors.push("Unexpected HTTP response " + r.status());
  });
  p.on("console", (msg) => {
    if (msg.type() === "error") errors.push(msg.text().slice(0, 140));
  });
}
async function privateTest(browser) {
  const { clock, ticket } = fixture("setup");
  const p = await browser.newPage({
    locale: "en-US",
    acceptDownloads: true,
    serviceWorkers: "block",
  });
  observe(p);
  await p.route("**/*", (route) => {
    const u = new URL(route.request().url());
    if (["file:", "blob:", "data:"].includes(u.protocol))
      return route.continue();
    requests.push(u.protocol);
    return route.abort();
  });
  await p.goto(pathToFileURL(path.join(folder, "form.html")).href);
  assert.equal(await isShown(p, "Chooser"), true);
  assert.equal(await p.locator("#anReveal,#anInspect,#demo-menu").count(), 0);
  assert(!(await p.evaluate(() => Boolean(window.annotationPractice))));
  const choose = (name) =>
    p.locator("#anInput").setInputFiles(path.join(folder, name + ".mp4"));
  await choose("different");
  await p.waitForFunction(() =>
    document.getElementById("anLocalStatus").textContent.includes("different"),
  );
  assert(!(await isShown(p, "Lab")));
  await choose("synthetic");
  await waitFrame(p, clock[0]);
  const order = [...clock.slice(0, -1).keys(), 3, 0, 15, 5, 33, 11, 43, 0];
  for (const i of order) {
    const ms = clock[i];
    if (i)
      await p.evaluate((time) => {
        const slider = document.getElementById("anPosition");
        slider.value = time;
        slider.dispatchEvent(new Event("input"));
      }, ms);
    else await p.locator("#anPosition").press("Home");
    try {
      await waitFrame(p, ms);
      assert.equal(
        await p.evaluate(imageNumber),
        128 + i,
        "Wrong source frame " + i,
      );
    } catch (e) {
      throw Error("Synthetic frame " + i + " at " + ms + " ms. " + e.message);
    }
  }
  await pick(p, "Locale", "ja");
  assert.match(await read(p, "Purpose"), /映像|担当/);
  await pick(p, "Locale", "ko");
  assert.match(await read(p, "Purpose"), /검토/);
  await pick(p, "Locale", "en");
  await action(p, "Play");
  await p.waitForFunction(
    (t) => Number(document.getElementById("anPosition").value) >= t,
    clock[5],
  );
  await action(p, "Play");
  await p.locator("#anPosition").press("End");
  await waitFrame(p, clock.at(-2));
  assert.equal(await p.evaluate(imageNumber), 128 + clock.length - 2);
  await pick(p, "Kind", "smoke");
  await action(p, "Whole");
  await pick(p, "Visibility", "blocked");
  await pick(p, "Certainty", "observed");
  await action(p, "Save");
  assert.match(await read(p, "Warn"), /blocked/);
  await pick(p, "Certainty", "unclear");
  await action(p, "Save");
  assert.equal(await p.locator(".an-item").count(), 1);
  await action(p, "Return");
  assert.match(await read(p, "Note"), /declarations/);
  await action(p, "All");
  await action(p, "Blind");
  const [download] = await Promise.all([
    p.waitForEvent("download"),
    action(p, "Return"),
  ]);
  assert.equal(download.suggestedFilename(), ticket + ".json");
  await download.saveAs(path.join(folder, "test-return.json"));
  assert.equal(fixture("verify").validated, true);
  assert.deepEqual(requests, []);
  await p.close();
  return order.length;
}
async function main() {
  fs.mkdirSync(work, { recursive: true, mode: 0o700 });
  assert.equal(fs.realpathSync(work), work);
  const browser = await (apple
    ? webkit.launch({ headless: true })
    : chromium.launch({ channel: "chrome", headless: true }));
  try {
    const frames = await privateTest(browser);
    const scenes = await publicTest(browser);
    if (process.argv[3]) await screenshots(browser, process.argv[3]);
    assert.deepEqual(errors, []);
    console.log(
      JSON.stringify({
        engine: browser.version(),
        syntheticFrameChecks: frames,
        publicScenes: scenes,
        unexpectedNetwork: requests.length,
        errors: errors.length,
      }),
    );
  } finally {
    await browser.close();
    if (fs.existsSync(folder) && fs.realpathSync(folder) === folder)
      fs.rmSync(folder, { recursive: true });
  }
}
async function publicTest(browser) {
  const p = await browser.newPage({
    locale: "en-US",
    acceptDownloads: true,
    serviceWorkers: "block",
    viewport: { width: 1440, height: 1050 },
  });
  observe(p);
  const media = new Set();
  await p.route("**/*", (route) => {
    const r = route.request(),
      u = new URL(r.url());
    if (["data:", "blob:"].includes(u.protocol)) return route.continue();
    if (u.origin !== input.origin || r.method() !== "GET") {
      requests.push(u.protocol);
      return route.abort();
    }
    if (u.pathname.endsWith(".mp4")) media.add(u.pathname);
    return route.continue();
  });
  const data = JSON.parse(
    fs.readFileSync(path.join(root, "outputs/practice-signals.json"), "utf8"),
  );
  await p.goto(new URL("annotation.html?lang=en", input).href);
  await waitFrame(p, 2800);
  assert.equal(await p.locator("input[type=file]").count(), 0);
  assert(!(await isShown(p, "Lesson")));
  assert.equal(media.size, 1);
  await action(p, "Inspect");
  assert.equal(await p.locator("#anPeek canvas").count(), 2);
  assert.match(await read(p, "Origin"), /precomputed/);
  await action(p, "Next");
  await waitFrame(p, 2850);
  await action(p, "Next");
  await waitFrame(p, 2900);
  await action(p, "Prev");
  await waitFrame(p, 2850);
  assert.equal(await p.locator("#anPeek canvas").count(), 2);
  await action(p, "Prev");
  await waitFrame(p, 2800);
  await action(p, "Inspect");
  assert.equal(await p.locator("#anPeek").count(), 0);
  await action(p, "Reveal");
  assert.match(await read(p, "Note"), /Add a visible/);
  await action(p, "Start");
  await action(p, "Next");
  await waitFrame(p, 2850);
  await action(p, "End");
  await p.locator('[data-zoom="2"]').click();
  await action(p, "Measure");
  const box = await p.locator("#anScreen").boundingBox();
  const x = box.x + 0.45 * box.width;
  await p.mouse.move(x, box.y + 0.25 * box.height);
  await p.mouse.down();
  await p.mouse.move(x, box.y + 0.75 * box.height, { steps: 5 });
  await p.mouse.up();
  const height = Number(await p.locator("#anPixels").inputValue());
  assert(Math.abs(height - 135) <= 1);
  await pick(p, "Certainty", "observed");
  await pick(p, "Visibility", "partial");
  await action(p, "Save");
  assert.equal(await p.locator(".an-item").count(), 1);
  await action(p, "Whole");
  await pick(p, "Certainty", "observed");
  await pick(p, "Visibility", "full");
  await action(p, "Save");
  assert.match(await read(p, "Warn"), /already/);
  await action(p, "Clear");
  const item = p.locator(".an-item");
  await item.locator("button").last().click();
  assert.equal(await item.count(), 0);
  await action(p, "Undo");
  assert.equal(await item.count(), 1);
  await action(p, "Reveal");
  assert(await isShown(p, "Lesson"));
  assert.deepEqual(
    await p.locator(".an-stat").first().locator("dd").allInnerTexts(),
    ["37 / 40", "1", "0", "1", "1", "—"],
  );
  await action(p, "Doubt");
  assert(!(await isShown(p, "Lesson")));
  await action(p, "Reveal");
  assert.match(await read(p, "Lesson"), /Scores withheld/);
  await action(p, "Doubt");
  const choose = (key) => p.locator('[data-scene="' + key + '"]').click();
  await choose("forward");
  assert(await isShown(p, "Swap"));
  await action(p, "Stay");
  assert.equal(await item.count(), 1);
  const [resp] = await Promise.all([
    p.waitForEvent("download"),
    action(p, "Return"),
  ]);
  const dest = path.join(folder, "practice.json");
  await resp.saveAs(dest);
  const d = JSON.parse(fs.readFileSync(dest, "utf8"));
  assert(
    d.mode === "practice" &&
      !d.blinded &&
      !d.checkedAll &&
      d.ticket === "windsor",
  );
  assert.deepEqual(d.events[0], {
    kind: "flame",
    fromMS: 2800,
    toMS: 2900,
    certainty: "observed",
    visibility: "partial",
    heightPX: height,
    measureMS: 2850,
    impactMS: null,
    floorInMS: null,
    floorOutMS: null,
    leftOpen: false,
    rightOpen: false,
  });
  // Rapid changes may complete out of order. An old clip must never win.
  await p.evaluate(() => {
    for (const name of ["paver", "berlin", "warehouse"])
      document.querySelector('[data-scene="' + name + '"]').click();
  });
  await waitFrame(p, 0);
  assert.match(await read(p, "Scene"), /Smoke/);
  assert(!(await isShown(p, "Lesson")));
  let checked = 0;
  for (const [name, all] of Object.entries(data.predictions)) {
    await choose(name);
    await waitFrame(p, 0);
    assert(!(await isShown(p, "ModelBar")));
    assert.equal(await item.count(), 0);
    assert(
      await p.evaluate(() => {
        const c = document.getElementById("anScreen"),
          ctx = c.getContext("2d");
        const pixels = ctx.getImageData(0, 0, c.width, c.height).data;
        for (let x = 0; x < pixels.length; x += 211 * 4)
          if (pixels[x] > 60) return true;
        return false;
      }),
      "Unavailable video " + name,
    );
    await action(p, "Inspect");
    const categories = [...new Set(Object.values(all).flatMap(Object.keys))];
    for (const [i, col] of categories.entries()) {
      if (categories.length > 1)
        await p.locator(".an-switch-bar .an-group button").nth(i).click();
      const counts = Object.values(all)
        .filter((o) => o[col])
        .map(
          (o) =>
            [...o[col]].filter((x) => Array.isArray(x) || x === "F").length +
            " / " +
            o[col].length,
        );
      assert.deepEqual(
        await p
          .locator(".an-stat dd:first-of-type")
          .evaluateAll((nodes) =>
            nodes
              .filter(
                (n) =>
                  n.parentElement ===
                  n.parentElement.parentElement.firstElementChild,
              )
              .map((n) => n.textContent),
          ),
        counts,
      );
      checked++;
    }
    await action(p, "Inspect");
    await p.locator("#anPosition").press("End");
    await waitFrame(p, data.files[name].frames * 50 - 50);
    await p.locator("#anPosition").press("Home");
    await waitFrame(p, 0);
  }
  assert.equal(media.size, 8);
  await action(p, "NoMarks");
  await action(p, "Reveal");
  assert.equal(await p.locator(".an-stat dd").count(), 12);
  await p.locator("#demo-menu").locator("#locale").selectOption("ko");
  assert.match(await read(p, "Title"), /사건/);
  await p.locator("#demo-menu").locator("#locale").selectOption("ja");
  assert.match(await read(p, "Title"), /事象/);
  assert.deepEqual(requests, []);
  await p.close();
  return { scenes: media.size, channels: checked };
}
main().catch((error) => {
  console.error(error);
  if (errors.length) console.error(errors.slice(0, 3));
  process.exitCode = 1;
});

// Explicitly selected, existing public excerpts only. No sample answers are
// entered. A screenshot is never taken on a local review page.
async function screenshots(browser, name) {
  assert(/^[a-z][a-z0-9-]{0,39}$/.test(name));
  const dir = path.join(work, name);
  fs.mkdirSync(dir, { mode: 0o700 });
  const p = await browser.newPage({
    locale: "en-US",
    viewport: { width: 1520, height: 1090 },
    deviceScaleFactor: 1.25,
    serviceWorkers: "block",
    reducedMotion: "reduce",
  });
  observe(p);
  await p.route("**/*", (route) => {
    const r = route.request(),
      u = new URL(r.url());
    if (["blob:", "data:"].includes(u.protocol)) return route.continue();
    if (r.method() !== "GET" || u.origin !== input.origin) {
      requests.push(u.protocol);
      return route.abort();
    }
    return route.continue();
  });
  const menu = p.locator("#demo-menu");
  async function open(lang, scene, tick, light, phone) {
    assert(["windsor", "paver"].includes(scene));
    await p.setViewportSize(
      phone ? { width: 390, height: 844 } : { width: 1520, height: 1090 },
    );
    const url = new URL("annotation.html", input);
    url.search = new URLSearchParams({ lang, clip: scene, tick, reveal: 1 });
    await p.goto(url.href);
    await waitFrame(p, tick * 50);
    await p.waitForFunction(
      (l) => window.visionText && document.documentElement.lang === l,
      lang,
    );
    if (
      (await p.evaluate(() =>
        document.documentElement.classList.contains("day"),
      )) !== light
    )
      await menu.locator("#theme").click();
    await p.evaluate(async () => {
      await document.fonts.ready;
      await Promise.all(
        [...document.querySelectorAll("#anExamples img")].map((im) =>
          im.decode(),
        ),
      );
    });
    assert(await isShown(p, "Lesson"));
    assert(!(await p.locator("input[type=file]").count()));
    assert.equal(await p.locator(".an-item").count(), 0);
  }
  async function center(x, y, level) {
    const c = p.locator("#anScreen");
    await c.scrollIntoViewIfNeeded();
    const dims = await c.boundingBox();
    await c.click({
      position: { x: (dims.width * x) / 960, y: (dims.height * y) / 540 },
    });
    if (level === 4) await p.locator('[data-zoom="4"]').click();
    assert.equal(
      await p
        .locator('[data-zoom="' + level + '"]')
        .getAttribute("aria-pressed"),
      "true",
    );
  }
  async function shoot(lang, file, from, to = from) {
    assert.equal(new URL(p.url()).origin, input.origin);
    await p.mouse.move(0, 0);
    const clip = await p.evaluate(
      async ([a, b]) => {
        if (document.activeElement instanceof HTMLElement)
          document.activeElement.blur();
        scrollTo(0, 0);
        await new Promise((r) =>
          requestAnimationFrame(() => requestAnimationFrame(r)),
        );
        const left = document.querySelector(a).getBoundingClientRect(),
          last = document.querySelector(b).getBoundingClientRect();
        const x = Math.max(0, Math.floor(left.left + scrollX) - 11),
          y = Math.max(0, Math.floor(left.top + scrollY) - 10);
        return {
          x,
          y,
          width: Math.min(innerWidth, Math.ceil(left.right + scrollX) + 11) - x,
          height: Math.ceil(last.bottom + scrollY) + 10 - y,
        };
      },
      [from, to],
    );
    assert(clip.width > 315 && clip.height > 335);
    await p.screenshot({
      type: "jpeg",
      quality: 93,
      fullPage: true,
      clip,
      animations: "disabled",
      path: path.join(dir, file + (lang === "en" ? "" : "." + lang) + ".jpg"),
    });
  }
  for (const lang of ["en", "ko", "ja"]) {
    await open(lang, "windsor", 56, true, false);
    await center(438, 248, 2);
    await shoot(lang, "scene", "#anWorkspace");
    await open(lang, "paver", 8, false, false);
    await shoot(lang, "compare", "#anLesson");
    await open(lang, "paver", 8, false, true);
    await center(868, 215, 4);
    await shoot(lang, "phone", ".an-view");
  }
  await p.close();
}
