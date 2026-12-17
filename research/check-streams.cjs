// Use a local demo server. This check does not require, fetch or synthesize any video.
"use strict";
const fs = require("node:fs"),
  path = require("node:path"),
  assert = require("node:assert/strict");
const { chromium, webkit } = require("playwright-core");
const base = new URL(process.argv[2] || "http://127.0.0.1:8787/");
assert(
  base.protocol === "http:" &&
    base.hostname === "127.0.0.1" &&
    base.pathname === "/" &&
    !base.username &&
    !base.password &&
    !base.search &&
    !base.hash,
);
const apple = process.env.ENGINE === "webkit";
const expected = require("../outputs/field-streams.json");
const inside = "#field-streams";
const errors = [];
const test = async (b) => {
  const page = await b.newPage({
    locale: "en-US",
    viewport: { width: 1440, height: 950 },
    reducedMotion: "reduce",
  });
  page.setDefaultTimeout(10000);
  let change = false,
    count = 0,
    tests = 0;
  page.on("pageerror", (e) => errors.push(e.message));
  await page.route("**/*", async (r) => {
    const u = new URL(r.request().url());
    if (["data:", "blob:"].includes(u.protocol)) return r.continue();
    if (
      u.origin !== base.origin ||
      r.request().method() !== "GET" ||
      /(\.mp4|\.webm|\.onnx|\.avi|\.rar)$/.test(u.pathname)
    ) {
      errors.push(u.pathname);
      return r.abort();
    }
    if (u.pathname.endsWith("/outputs/field-streams.json")) {
      count++;
      if (change)
        return r.fulfill({
          status: 200,
          contentType: "application/json",
          body: '{"registered":566}',
        });
    }
    return r.continue();
  });
  const area = page.locator(inside);
  const at = (lang, archive, frame) =>
    new URL(
      `catalog.html?lang=${lang}&archive=${archive}&frame=${frame}#field-streams`,
      base,
    ).href;
  const check = async (index, tile) => {
    const row = index ? expected.perArchive[index - 1] : expected.totals;
    const values = await area.locator("#fsSummary b").allTextContents();
    assert.deepEqual(values.map(Number), [
      row.distinctStreams,
      row.gates.eligible,
      row.candidateLimit,
      0,
    ]);
    assert.equal(
      await area.locator(`[data-pack="${index}"][aria-pressed=true]`).count(),
      1,
    );
    assert.equal(
      await area.locator(`[data-frame="${tile}"][aria-pressed=true]`).count(),
      2,
    );
    assert.equal(
      await area.locator(".fs-hot").getAttribute("data-track"),
      String(tile),
    );
    assert.deepEqual(
      (await area.locator(".fs-item b").allTextContents()).map((v) =>
        Number(v.split("/")[0].replaceAll(",", "")),
      ),
      [
        row.strict,
        row.ordered,
        row.packets,
        row.damagedPackets,
        row.gates.damaged,
        row.gates.size,
      ],
    );
    const shades = await area.evaluate((e) =>
      ["[data-frame]", "[data-pack]"].every((s) => {
        const a = e.querySelector(s + "[aria-pressed=true]"),
          b = e.querySelector(s + "[aria-pressed=false]");
        return (
          getComputedStyle(a).backgroundColor !==
            getComputedStyle(b).backgroundColor &&
          getComputedStyle(a).borderColor !== getComputedStyle(b).borderColor
        );
      }),
    );
    assert(shades);
    tests++;
  };
  await page.goto(new URL("catalog.html?lang=en", base).href);
  assert.equal(count, 0);
  assert.equal(await area.count(), 1);
  change = true;
  await page.locator("#field-check summary").click();
  await page.locator('a[href="#field-streams"]').click();
  await page.locator("#fsRetry").waitFor();
  assert.equal(await area.locator("#fsSummary b").count(), 0);
  change = false;
  await page.locator("#fsRetry").click();
  await page.locator("#fsRead").waitFor();
  await check(0, 4);
  assert.equal(count, 2);
  await area.locator("summary").click();
  await page.waitForFunction(() => !location.hash);
  // Force content above the anchor to arrive late. Do not pull the page
  // back down when the visitor has already started using the keyboard.
  for (const navigate of [false, true]) {
    let release;
    const gate = new Promise((finish) => {
      release = finish;
    });
    const pattern = "**/outputs/moments.json";
    await page.route(pattern, async (route) => {
      await gate;
      await route.fallback();
    });
    await page.goto(at("ko", navigate ? 2 : 3, 4), {
      waitUntil: "domcontentloaded",
    });
    await page.locator("#fsRead").waitFor();
    await page.evaluate(async () => {
      await document.fonts.ready;
      for (let n = 0; n < 4; n++) await new Promise(requestAnimationFrame);
    });
    if (navigate) {
      await page.keyboard.press("Home");
      await page.evaluate(() =>
        window.scrollTo({ top: 0, behavior: "instant" }),
      );
    }
    release();
    await page.locator("#momentCover img").waitFor();
    await page.evaluate(async () => {
      await document.querySelector("#momentCover img").decode();
      await document.fonts.ready;
      for (let n = 0; n < 4; n++) await new Promise(requestAnimationFrame);
    });
    const top = await area.evaluate((el) => el.getBoundingClientRect().top);
    if (!navigate)
      assert(top >= -2 && top < 140, "Deep link shifted to y=" + top);
    else
      assert(
        (await page.evaluate(() => window.scrollY)) < 8,
        "User scroll was lost",
      );
    await page.unroute(pattern);
  }
  const out = path.resolve(__dirname, "../work/streams-test");
  if (process.env.CAPTURE === "yes") fs.mkdirSync(out, { recursive: true });
  for (const lang of ["ko", "en", "ja"]) {
    for (const phone of [false, true]) {
      const light = phone;
      await page.setViewportSize({
        width: phone ? 390 : 1440,
        height: phone ? 844 : 1024,
      });
      await page.evaluate(
        (v) =>
          localStorage.setItem(
            new URL("./", location.href).href + "theme",
            v ? "day" : "dark",
          ),
        light,
      );
      await page.goto(at(lang, phone ? 4 : 0, 4));
      await page.locator("#fsRead").waitFor();
      if (
        light !==
        (await page.evaluate(() =>
          document.documentElement.classList.contains("day"),
        ))
      )
        await page.locator("#theme").click();
      await check(phone ? 4 : 0, 4);
      await page.evaluate(() => document.fonts.ready);
      if (process.env.CAPTURE === "yes") {
        const name =
          (phone ? "phone" : "order") +
          (lang === "en" ? "" : "." + lang) +
          ".jpg";
        const clip = await area.evaluate((e) => {
          const r = e.getBoundingClientRect();
          return {
            x: r.left + scrollX,
            y: r.top + scrollY,
            width: r.width,
            height: r.height,
          };
        });
        await page.screenshot({
          path: path.join(out, name),
          fullPage: true,
          clip,
          type: "jpeg",
          quality: 92,
        });
      }
      for (const index of [1, 2, 3, 4, 0]) {
        await area.locator("[data-pack]").nth(index).click();
        for (const tile of [0, 1, 2, 3, 4]) {
          await area
            .locator(`[data-frame="${tile}"]`)
            .nth(index % 2)
            .click();
          await check(index, tile);
          const u = new URL(page.url());
          assert.equal(u.searchParams.get("frame"), String(tile));
          assert.equal(u.searchParams.get("archive"), String(index));
        }
      }
      await area.locator("[data-pack]").nth(4).focus();
      await page.keyboard.press("Enter");
      await check(4, 4);
      await page.reload();
      await page.locator("#fsRead").waitFor();
      await check(4, 4);
      await area.locator(".fs-footer a").last().focus();
      await page.waitForFunction(() => {
        const r = document.activeElement.getBoundingClientRect();
        return r.bottom <= innerHeight + 1 && r.top >= 0;
      });
      assert.equal(
        await area
          .locator(".fs-footer a")
          .first()
          .getAttribute("href")
          .then((s) =>
            s.endsWith(
              "field-streams" + (lang === "en" ? "" : "." + lang) + ".md",
            ),
          ),
        true,
      );
    }
  }
  assert.deepEqual(errors, []);
  console.log(
    apple ? "WebKit" : "Chromium",
    tests,
    "verified states and damaged-data rejection",
  );
};
(async () => {
  const b = await (apple
    ? webkit.launch({ headless: true })
    : chromium.launch({ headless: true, channel: "chrome" }));
  try {
    await test(b);
  } finally {
    await b.close();
  }
})().catch((e) => {
  console.error(e);
  process.exitCode = 1;
});
