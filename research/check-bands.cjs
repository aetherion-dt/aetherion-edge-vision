// Local-only QA. Start quickstart.py first. No accounts, devices or model files.
"use strict";
const { chromium } = require("playwright-core");
const assert = require("node:assert/strict"),
  path = require("node:path"),
  fs = require("node:fs");
const input = new URL(process.argv[2] || "http://127.0.0.1:8787/");
assert(
  input.protocol === "http:" &&
    input.hostname === "127.0.0.1" &&
    input.pathname === "/" &&
    !input.search &&
    !input.hash,
);
const records = JSON.parse(
  fs.readFileSync(path.join(__dirname, "../outputs/bands-study.json"), "utf8"),
);
async function check() {
  const browser = await chromium.launch({ channel: "chrome", headless: true });
  try {
    const p = await browser.newPage({
      viewport: { width: 1366, height: 960 },
      reducedMotion: "reduce",
      locale: "en",
      serviceWorkers: "block",
    });
    const bad = [],
      seen = new Set();
    p.setDefaultTimeout(9500);
    p.on("pageerror", (e) => bad.push(e.name));
    let fault = "";
    await p.route("**/*", async (route) => {
      const r = route.request(),
        url = new URL(r.url());
      if (["data:", "blob:"].includes(url.protocol)) return route.continue();
      if (
        url.origin !== input.origin ||
        r.method() !== "GET" ||
        /onnx|mp4|webm|work\//.test(url.pathname)
      ) {
        bad.push("Unexpected request");
        return route.abort();
      }
      seen.add(url.pathname);
      if (fault === "data" && url.pathname === "/outputs/bands-study.json") {
        return route.fulfill({
          status: 200,
          contentType: "application/json",
          body: '{"schema":1}',
        });
      }
      if (fault === "photo" && url.pathname === "/media/bands-24.jpg") {
        return route.fulfill({
          status: 200,
          contentType: "image/jpeg",
          body: "invalid",
        });
      }
      return route.continue();
    });
    const ready = () => p.waitForSelector("#btPlay:enabled");
    const start = async (lang = "ko") => {
      await p.goto(new URL("bands.html?lang=" + lang, input).href);
      await ready();
    };
    const pixel = () =>
      p
        .locator("#btFrame")
        .evaluate((c) => [
          ...c.getContext("2d").getImageData(126, 400, 1, 1).data,
        ]);
    const total = () => p.locator("#btSecond strong").textContent();
    await start();
    assert.equal(await total(), "104");
    assert.equal(await p.locator("#btTicks button").count(), 7);
    assert.equal(await p.locator("#btTicks button.btGrey").count(), 2);
    assert.equal(await p.locator("#btTicks [aria-current=true]").count(), 1);
    const original = await pixel();
    await p.locator("#btWipe").press("Home");
    assert.deepEqual(await pixel(), [114, 114, 114, 255]);
    await p.locator("#btWipe").press("End");
    // Switching from GPU to CPU canvas readback may round one RGB level
    // differently on a scaled JPEG. The solid mask colour above stays exact.
    const restored = await pixel();
    assert(original.some((v, i) => i < 3 && Math.abs(v - 114) > 8));
    assert(
      restored.every((v, i) => Math.abs(v - original[i]) <= (i === 3 ? 0 : 1)),
    );
    assert.equal(await total(), "104");
    const r = await p.locator("#btFrame").boundingBox();
    const w = await p.locator("#btWipe span").boundingBox();
    await p.mouse.move(w.x + w.width / 2, w.y + w.height / 2);
    await p.mouse.down();
    await p.mouse.move(r.x + r.width * 0.35, w.y + w.height / 2, { steps: 5 });
    await p.mouse.up();
    await p.waitForFunction(
      () =>
        Math.abs(
          Number(
            document.querySelector("#btWipe").getAttribute("aria-valuenow"),
          ) - 35,
        ) <= 1,
    );
    await p.locator("#btZoom").click();
    await p.locator("#btFrame").press("ArrowLeft");
    assert.equal(new URL(p.url()).searchParams.get("zoom"), "2");
    await p.locator("#btFrame").press("Escape");
    await p.locator("#btNext").click();
    assert.equal(await p.locator("#btClock").innerText(), "219.667 s");
    await p.locator("#btNext").click();
    assert(await p.locator("#btWipe").isHidden());
    await p.locator("#btPlay").click();
    await p.waitForFunction(
      () => document.querySelector("#btClock").textContent === "218.333 s",
    );
    await p.locator("#btPlay").click();
    await p.locator("#btReset").click();
    await p.locator("[data-basis=paired]").click();
    assert.equal(
      await p.locator("#btSecond .btMetric span").innerText(),
      "/ 125",
    );
    await p.locator("#btIdle").check();
    assert.equal(await total(), "114");
    await p.locator("#btLeft").selectOption("arc");
    assert.equal(await p.locator("#btRight").inputValue(), "oc");
    await p.locator("#btRight").selectOption("byte");
    await p.locator("#btGroup").selectOption("overlap");
    await p.locator("[data-cam='17']").click();
    await ready();
    await p.locator("#btWipe").press("ArrowRight");
    await p.locator("#btZoom").click();
    const shared = p.url(),
      display = await total();
    await p.reload();
    await ready();
    assert.equal(await total(), display);
    assert.equal(new URL(p.url()).search, new URL(shared).search);
    await p.locator("#demo-menu").locator("#locale").selectOption("ja");
    assert.equal(await total(), display);
    await p.locator(".btBack").click();
    await p.waitForURL((u) => u.pathname.endsWith("continuity.html"));
    await p.goBack();
    await ready();
    assert.equal(await total(), display);
    assert.equal(new URL(p.url()).searchParams.get("lang"), "ja");
    await p.locator("#btPreset").click();
    assert.equal(await total(), "96");
    for (const lang of ["ko", "ja", "en"]) {
      await p.locator("#demo-menu").locator("#locale").selectOption(lang);
      const cases = await p.evaluate((study) => {
        const root = document.getElementById("bandLab");
        const pick = (id, v) => {
          const select = document.getElementById("bt" + id);
          select.value = v;
          select.dispatchEvent(new Event("change"));
        };
        const choose = (k, v) =>
          root.querySelector("[data-" + k + '="' + v + '"]').click();
        let seen = 0;
        for (const [camera, doc] of Object.entries(study.cameras)) {
          choose("cam", camera);
          for (const [name, model] of Object.entries(doc.models)) {
            pick("Model", name);
            for (const [cohort, table] of Object.entries(model.groups)) {
              pick("Group", cohort);
              for (const [condition, record] of Object.entries(table)) {
                const rate = condition.slice(-1);
                choose("rate", rate);
                if (rate !== "1")
                  choose("mask", /mask/i.test(condition) ? "1" : "0");
                const cb = document.getElementById("btIdle");
                if (cb.checked !== condition.startsWith("clock")) cb.click();
                const output = Array.from(
                  root.querySelectorAll(".btResultRow"),
                  (v) =>
                    Array.from(v.querySelectorAll("dd"), (n) =>
                      Number(n.textContent),
                    ),
                );
                for (const [i, m] of study.methods.entries()) {
                  const r = record[m];
                  const expected = [r[5], ...r.slice(0, 5)];
                  if (JSON.stringify(output[i]) !== JSON.stringify(expected))
                    throw Error("Rendered counts disagree with study");
                }
                if (
                  root.querySelectorAll("#btTicks button").length !==
                  Number(rate) * 2 + 1
                )
                  throw Error("Frame count");
                if (
                  root.querySelector('#btMask button[data-mask="1"]')
                    .disabled !==
                  (rate === "1")
                )
                  throw Error("Mask gate");
                seen++;
              }
            }
          }
        }
        return seen;
      }, records);
      assert.equal(cases, 144);
      await ready();
    }
    await p.setViewportSize({ width: 375, height: 770 });
    fault = "data";
    await p.reload();
    await p.locator("#btRetry").waitFor();
    assert(await p.locator("#btData").isHidden());
    fault = "";
    await p.locator("#btRetry").click();
    await ready();
    fault = "photo";
    await p.goto(new URL("bands.html?lang=en&cam=24", input).href);
    await p.locator("#btRetryImg").waitFor();
    assert.equal(await total(), "104");
    fault = "";
    await p.locator("#btRetryImg").click();
    await ready();
    await p.locator("[data-rate='1']").click();
    assert(await p.locator("#btWipe").isHidden());
    await p.locator("#btDoc").scrollIntoViewIfNeeded();
    assert(await p.locator("#btDoc").isVisible());
    assert(seen.has("/media/bands-17.jpg") && seen.has("/media/bands-24.jpg"));
    assert.deepEqual(bad, []);
    console.log(
      "432 result tables, frame masks, playback, restoration and integrity failures passed.",
    );
  } finally {
    await browser.close();
  }
}
check().catch((e) => {
  console.error(e);
  process.exitCode = 1;
});
