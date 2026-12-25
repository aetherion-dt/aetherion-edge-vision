// A changed setting must show its result on the same screen. No model runs here.
const assert = require("node:assert/strict");
const { chromium } = require("playwright-core");
const base = process.argv[2] || "http://127.0.0.1:8787/";

const inside = (p, selector) =>
  p
    .locator(selector)
    .first()
    .evaluate((e) => {
      const r = e.getBoundingClientRect();
      return r.top >= -1 && r.bottom <= innerHeight + 1;
    });
const top = (p, selector) =>
  p
    .locator(selector)
    .first()
    .evaluate((e) => Math.round(e.getBoundingClientRect().top));

async function together(p, control, result, act) {
  await act();
  await p.waitForTimeout(150);
  assert(await inside(p, control), control + " left the screen");
  assert(await inside(p, result), result + " is out of view");
}

async function run(browser, viewport, lang) {
  const context = await browser.newContext({
    viewport,
    hasTouch: viewport.width < 800,
    isMobile: viewport.width < 800,
  });
  const p = await context.newPage();
  p.setDefaultTimeout(15000);
  const errors = [];
  p.on("pageerror", (e) => errors.push(e.message));
  const open = async (page, ready) => {
    await p.goto(new URL(page + ".html?lang=" + lang, base).href);
    await p.waitForSelector(ready);
    await p.waitForFunction((l) => document.documentElement.lang === l, lang);
    await p.waitForFunction(() => window.visionText);
  };

  await open("campus", "#cp-model-rtv4");
  const counts = () => p.locator(".cp-reads").innerText();
  const first = await counts();
  for (const model of ["rtv4", "vehicle"])
    await together(p, "#cp-model-" + model, ".cp-reads", () =>
      p.click("#cp-model-" + model),
    );
  assert.notEqual(await counts(), first);
  await together(p, "#cp-pair", ".cp-reads", () =>
    p.selectOption("#cp-pair", "halves-grid"),
  );
  assert(await p.isVisible(".cp-unmarked"));

  await open("worksite", "#ws-v-grid");
  for (const view of ["halves", "grid"])
    await together(p, "#ws-v-" + view, ".ws-meter", () =>
      p.click("#ws-v-" + view),
    );

  await open("continuity", "#cn-all");
  for (const id of ["#cn-view", "#cn-model", "#cn-layout", "#cn-policy"])
    await together(p, id, "#cn-all", () => p.selectOption(id, { index: 1 }));

  await open("zoom", "#zNextTile");
  await p.waitForFunction(() => !document.querySelector("#zNextTile").disabled);
  const crop = ".z-sides > section + section canvas";
  await p.locator('[data-scene="16-1"]').click();
  await p.waitForTimeout(150);
  assert(await inside(p, crop), "The zoomed picture is out of view");
  await p.waitForTimeout(700);
  await p.locator("#zNextTile").click();
  await p.waitForTimeout(150);
  assert(await inside(p, "#zNextTile"));

  await open("index", "#strip button");
  await p.locator('#strip [data-key="crowd"]').click();
  assert(await inside(p, "#view"), "The chosen scene is out of view");
  assert(
    await p
      .locator("#metrics > div")
      .first()
      .evaluate(
        (e) =>
          e.querySelector("i").getBoundingClientRect().top >=
          e.querySelector("span").getBoundingClientRect().bottom,
      ),
    "The time bar must follow the time, not the box count",
  );

  await open("catalog", "#momentCover");
  await p
    .locator("#group")
    .evaluate((e) => e.scrollIntoView({ block: "center" }));
  for (const index of [1, 2])
    await together(p, "#group", "#cards > :first-child", () =>
      p.selectOption("#group", { index }),
    );
  const place = await top(p, "#group");
  await p.selectOption("#group", { index: 0 });
  assert.equal(await top(p, "#group"), place);

  await open("compare", "#controls:not([disabled])");
  await p.waitForFunction(() => document.querySelector("#clock").textContent);
  const next = () =>
    p.locator("#next").evaluate((e) => e.getBoundingClientRect().x);
  const x = await next();
  await p.click("#play");
  await p.waitForFunction(() =>
    document.querySelector("#play").textContent.startsWith("Ⅱ"),
  );
  assert.equal(await next(), x);

  assert.deepEqual(errors, []);
  await context.close();
}

(async () => {
  const browser = await chromium.launch({ channel: "chrome" });
  try {
    await run(browser, { width: 390, height: 844 }, "ko");
    await run(browser, { width: 1280, height: 720 }, "en");
    await run(browser, { width: 390, height: 844 }, "ja");
    console.log("Results stay in view at 390 and 1280 px.");
  } finally {
    await browser.close();
  }
})().catch((e) => {
  console.error(e);
  process.exitCode = 1;
});
