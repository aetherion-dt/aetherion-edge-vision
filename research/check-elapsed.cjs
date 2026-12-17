// Browser validation. Pass a loopback demo server or the published study root.
"use strict";
const { chromium, webkit } = require("playwright-core");
const assert = require("node:assert/strict");
const study = require("../outputs/elapsed.json");
const url = new URL(process.argv[2] || "http://127.0.0.1:8787/");
assert(
  (url.protocol === "http:" &&
    url.hostname === "127.0.0.1" &&
    url.pathname === "/" &&
    !url.username &&
    !url.password &&
    !url.search &&
    !url.hash) ||
    url.href === "https://aetherion-dt.github.io/aetherion-edge-vision/",
);
const apple = process.env.ENGINE === "webkit";
const production = url.protocol === "https:";
const at = (q) => new URL("bands.html?study=elapsed&" + q, url).href;
async function verify(browser) {
  const page = await browser.newPage({
    viewport: { width: 1392, height: 982 },
    reducedMotion: "reduce",
    serviceWorkers: "block",
    locale: "en",
    colorScheme: "light",
  });
  const errors = [];
  let fault = "",
    scenarios = 0,
    layouts = 0;
  page.setDefaultTimeout(production ? 18000 : 9000);
  page.on("pageerror", (e) => errors.push(e.message));
  page.on("response", (r) => {
    if (r.status() >= 400) errors.push("HTTP " + r.status() + " " + r.url());
  });
  await page.route("**/*", (r) => {
    const q = r.request(),
      u = new URL(q.url());
    if (["data:", "blob:"].includes(u.protocol)) return r.continue();
    if (
      u.origin !== url.origin ||
      q.method() !== "GET" ||
      q.postData() !== null ||
      /onnx|\.mp4|\.webm|\.avi|\.wasm/.test(u.pathname)
    ) {
      errors.push(u.pathname);
      return r.abort();
    }
    if (fault === "study" && u.pathname.endsWith("/outputs/elapsed.json"))
      return r.fulfill({
        status: 200,
        body: JSON.stringify({ ...study, start: 115 }),
        contentType: "application/json",
      });
    if (fault === "image" && u.pathname.endsWith("/media/bands-17.jpg"))
      return r.fulfill({
        status: 200,
        body: "damaged preview",
        contentType: "image/jpeg",
      });
    return r.continue();
  });
  const ready = () =>
    page.waitForFunction(
      () =>
        document.getElementById("etPlay")?.disabled === false &&
        window.visionText,
    );
  const see = async (id) => await page.locator("#et" + id).innerText();
  const locate = (lang) =>
    page.locator("#demo-menu #locale").selectOption(lang);
  await page.goto(at("lang=ko&cam=24&pace=early&mask=1"));
  await ready();
  assert.equal(await see("First"), "55");
  assert.equal(await see("Last"), "49");
  assert.equal(await see("MeanGap"), "333 ms");
  assert.equal(await see("TimeGap"), "667 ms");
  assert.equal(await page.locator("#etTime button").count(), 4);
  await page.locator("#etTime [data-step='1']").click();
  assert.equal(await see("TimeGap"), "167 ms");
  await page.keyboard.press("ArrowRight");
  assert.equal(new URL(page.url()).searchParams.get("step"), "2");
  assert.equal(
    await page.locator("#etMean [aria-pressed=true]").getAttribute("data-step"),
    "2",
  );
  const maskColor = () =>
    page
      .locator("#etPhoto")
      .evaluate((el) => [
        ...el.getContext("2d").getImageData(127, 110, 1, 1).data,
      ]);
  assert.deepEqual(await maskColor(), [114, 114, 114, 255]);
  await page.click("[data-strip='0']");
  assert.notDeepEqual(await maskColor(), [114, 114, 114, 255]);
  assert.equal(await see("First"), "57");
  assert.equal(await see("Both"), "55");
  assert.equal(await see("Last"), "57");
  await page.click("#etZoom");
  await page.click("#etTable [data-rule='arc']");
  const share = page.url();
  await page.reload();
  await ready();
  assert.equal(page.url(), share);
  assert.equal(
    await page.locator("#etZoom").getAttribute("aria-pressed"),
    "true",
  );
  assert.equal(
    await page
      .locator("#etTable [aria-pressed=true]")
      .getAttribute("data-rule"),
    "arc",
  );
  await page.click("#etReset");
  await page.click("#etPlay");
  await page.waitForFunction(
    () =>
      document.getElementById("etPlay").getAttribute("aria-pressed") === "true",
  );
  await page.click("#etPlay");
  await page.waitForTimeout(250);
  assert.equal(
    await page.locator("#etPlay").getAttribute("aria-pressed"),
    "false",
  );
  await page.click("#etReset");
  await page.click("#etSweep [data-pace='late']");
  assert.equal(await see("Last"), "60");
  await page.click("#etPatterns [data-pace='edges']");
  assert.equal(await see("TimeGap"), "167 ms");
  await page.selectOption("#etRate", "1");
  assert(await page.locator("[data-strip='1']").isDisabled());
  assert.equal(new URL(page.url()).searchParams.get("mask"), "0");
  assert.equal(await see("First"), await see("Last"));
  await page.click("#etReset");
  await page.waitForFunction(
    () => document.getElementById("etPlay").disabled === false,
  );

  for (const lang of ["ko", "en", "ja"]) {
    await locate(lang);
    await page.waitForFunction(
      (code) =>
        document.documentElement.lang === code &&
        new URL(location.href).searchParams.get("lang") === code,
      lang,
    );
    const count = await page.evaluate((book) => {
      function requireState(ok, msg) {
        if (!ok) throw Error(msg + " at " + location.search);
      }
      const e = (id) => document.getElementById("et" + id);
      const button = (q) => document.querySelector(q).click();
      function select(id, v) {
        const el = e(id);
        el.value = v;
        el.dispatchEvent(new Event("change", { bubbles: true }));
      }
      let checks = 0;
      for (const cam of ["24", "17"]) {
        select("Cam", cam);
        for (const model of ["scale", "vehicle"]) {
          select("Model", model);
          const panel = book.cameras[cam][model];
          for (const [code, d] of Object.entries(panel.cases)) {
            const masked = code.endsWith("Mask"),
              pace = code.replace(/Mask$/, ""),
              stamps = book.schedules[pace].filter((x) => x >= 0);
            select("Rate", String(stamps.length - 1));
            if (stamps.length === 4)
              button("#etPatterns [data-pace=" + pace + "]");
            if (stamps.length !== 2)
              button('[data-strip="' + Number(masked) + '"]');
            const mean = d.counts.mean[5],
              timed = d.counts.timed[5];
            requireState(
              +e("First").innerText === mean && +e("Last").innerText === timed,
              "count",
            );
            requireState(
              e("Omit").hidden !== (model === "scale" && code === book.primary),
              "block",
            );
            const delta = Number(e("Delta").innerText.replace("−", "-"));
            requireState(delta === timed - mean, "delta");
            for (const method of book.methods.slice(0, -1)) {
              button("#etTable [data-rule=" + method + "]");
              const pair = d.againstTimed[method];
              const values = Array.from(
                e("Table").querySelectorAll("[data-kind=" + method + "] td b"),
                (n) => +n.innerText,
              );
              requireState(
                values.length === 6 &&
                  values.every((v, i) => v === d.counts[method][i]),
                "method",
              );
              requireState(
                +e("SecondaryGain").textContent === pair.gained &&
                  +e("SecondaryLoss").textContent.replace("−", "-") ===
                    -pair.lost,
                "pair",
              );
              requireState(
                e("Common").textContent.includes(String(pair.shared)) &&
                  e("AllCount").textContent.includes(String(panel.pairs)) &&
                  e("PhaseMethod").hidden === !d.fromEven &&
                  (!d.fromEven ||
                    e("PhaseMethod").textContent.includes(
                      e("Table").querySelector(
                        "[data-kind=" + method + "] button",
                      ).innerText,
                    )),
                "common",
              );
              checks++;
            }
            for (const [i, tick] of stamps.entries()) {
              button('#etTime [data-step="' + i + '"]');
              requireState(
                e("Mean").children[i].getAttribute("aria-pressed") === "true",
                "link",
              );
              const shown = i
                ? Math.round(((tick - stamps[i - 1]) * 1000) / 6) + " ms"
                : "—";
              requireState(e("TimeGap").textContent === shown, "elapsed");
              requireState(
                e("ImgState").classList.contains("on") ===
                  (masked && i > 0 && i !== stamps.length - 1),
                "strip",
              );
              requireState(
                e("Stamp").textContent.endsWith(
                  (book.start + tick / 6).toFixed(3) + " s",
                ),
                "PTS",
              );
              checks++;
            }
          }
        }
      }
      button("#etReset");
      return checks;
    }, study);
    scenarios += count;
    await ready();
    for (const theme of ["day", "dark"]) {
      if (
        (await page.evaluate(() =>
          document.documentElement.classList.contains("day"),
        )) !==
        (theme === "day")
      )
        await page.locator("#demo-menu #theme").click();
      for (const width of [
        320, 350, 375, 390, 412, 490, 581, 700, 768, 900, 921, 1099, 1101, 1152,
        1280, 1440,
      ]) {
        await page.setViewportSize({ width, height: width < 800 ? 832 : 980 });
        await page.evaluate(async () => {
          await document.fonts.ready;
          await new Promise(requestAnimationFrame);
        });
        const info = await page.evaluate(() => {
          const el = document.getElementById("timeLab"),
            issue = [],
            rect = (item) => item.getBoundingClientRect();
          for (const node of el.querySelectorAll(
            "a,button,select,h1,p,h2,th,td,b,span",
          )) {
            if (!node.getClientRects().length) continue;
            const r = rect(node);
            if (
              (r.left < -2 ||
                r.right > innerWidth + 2 ||
                (node.clientWidth > 0 &&
                  node.scrollWidth > node.clientWidth + 3)) &&
              r.width > 1
            )
              issue.push([
                node.tagName,
                node.id || node.className || node.innerText.slice(0, 35),
                node.scrollWidth,
                node.clientWidth,
              ]);
          }
          const text = el.innerText,
            lang = document.documentElement.lang;
          return {
            spill: document.documentElement.scrollWidth - innerWidth,
            issue: issue.slice(0, 5),
            wrong: lang !== "ko" && /[가-힣]/.test(text),
            placeholder: /undefined|NaN|\{\w+\}/.test(text),
            height: rect(document.getElementById("etCam")).height,
            lang,
          };
        });
        assert(
          info.lang === lang &&
            !info.wrong &&
            !info.placeholder &&
            info.height >= 40 &&
            info.spill <= 1 &&
            !info.issue.length,
          JSON.stringify({ width, theme, info }),
        );
        layouts++;
      }
    }
  }
  await page.setViewportSize({ width: 390, height: 844 });
  await page.click("#etRecap");
  await page.waitForFunction(
    () =>
      Math.abs(
        document.getElementById("etResult").getBoundingClientRect().top,
      ) < 92,
  );
  await page.click("#timeLab [data-bands]");
  await page.waitForSelector("#btData:visible");
  await page.click("#btInterval");
  await ready();
  await page.goBack();
  await page.waitForSelector("#btData:visible");
  await page.goBack();
  await ready();
  if (!production) {
    fault = "study";
    await page.goto(at("lang=ja&cam=17&pace=dense&mask=1"));
    await page.waitForSelector("#etReload:visible");
    assert(await page.isHidden("#etBody"));
    fault = "image";
    await page.click("#etReload");
    await page.waitForSelector("#etMediaRetry");
    assert(await page.locator("#etPlay").isDisabled());
    assert.equal(
      await see("Last"),
      String(study.cameras["17"].scale.cases.denseMask.counts.timed[5]),
    );
    fault = "";
    await page.click("#etMediaRetry");
    await ready();
    await page.goto(
      at(
        "lang=en&pace=constructor&mask=off&cam=prototype&model=__proto__&rule=x&step=699&zoom=80",
      ),
    );
    await ready();
    assert.equal(await see("First"), "55");
    assert.equal(await see("Last"), "49");
  }
  assert.deepEqual(errors, []);
  console.log(
    apple ? "WebKit" : "Chrome",
    layouts,
    "layouts and",
    scenarios,
    "treatment and clock checks passed",
  );
}
(async () => {
  const b = await (apple
    ? webkit.launch()
    : chromium.launch({ channel: "chrome" }));
  try {
    await verify(b);
  } finally {
    await b.close();
  }
})().catch((e) => {
  console.error(e);
  process.exitCode = 1;
});
