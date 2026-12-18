// Validate the pixel viewer. The optional live check reads the public CC0 station photo only.
"use strict";
const pw = require("playwright-core");
const assert = require("node:assert/strict");
const report = require("../outputs/decoder-check.json");
const uri = new URL(process.argv[2] || "http://127.0.0.1:8787/");
const remote =
  uri.href === "https://aetherion-dt.github.io/aetherion-edge-vision/";
assert(remote || /^http:\/\/127\.0\.0\.1:\d+\/$/.test(uri.href));
const wk = process.env.ENGINE === "webkit",
  run = process.env.PIXEL_RUN === "1";
const gpu = process.env.GPU === "1";
async function main() {
  const b = await (wk
    ? pw.webkit.launch()
    : pw.chromium.launch({ channel: "chrome" }));
  const issues = [];
  let external = 0,
    layouts = 0,
    charts = 0,
    replays = 0;
  const url = (lang) =>
    new URL("browser.html?study=torso&panel=pixels&lang=" + lang, uri).href;
  try {
    const p = await b.newPage({
      viewport: { width: 1280, height: 900 },
      reducedMotion: "reduce",
      locale: "en-US",
    });
    p.setDefaultTimeout(20000);
    p.on("pageerror", (e) => issues.push(e.message));
    p.on("response", (r) => {
      if (r.status() >= 400) issues.push("HTTP " + r.status());
    });
    p.on("request", (r) => {
      const s = new URL(r.url());
      if (["blob:", "data:"].includes(s.protocol)) return;
      if (!["GET", "HEAD"].includes(r.method()) || r.postData())
        issues.push("Body or non-read request");
      if (s.origin !== uri.origin) {
        external++;
        if (
          !remote ||
          !run ||
          !(
            ["huggingface.co", "cdn.jsdelivr.net"].includes(s.hostname) ||
            s.hostname.endsWith(".hf.co")
          )
        )
          issues.push("Remote dependency");
      }
    });
    await p.addInitScript(() => {
      if (navigator.mediaDevices)
        Object.defineProperty(navigator.mediaDevices, "getUserMedia", {
          value: () => {
            window.badMedia = true;
            throw Error("No camera expected");
          },
        });
    });
    async function ready() {
      await p.waitForSelector("#pxPreview[data-open=true]");
      await p.waitForSelector("#pxBars button");
      assert.equal(
        await p.locator("#ptPixelLink").getAttribute("aria-current"),
        "page",
      );
      assert(await p.isHidden("#ptAudit"));
      assert(await p.isHidden("#ptCompare"));
      assert(await p.isHidden("#camReady"));
    }
    async function dims(label, lang) {
      const data = await p.evaluate(() => {
        const err = [];
        const host = document.querySelector("#poseLab");
        for (const el of host.querySelectorAll(
          "button,div,small,label,a,h1,h2,h3,p,span,output,figcaption",
        )) {
          if (!el.clientWidth) continue;
          if (
            el.scrollWidth > el.clientWidth + 2 ||
            (el.scrollHeight > el.clientHeight + 2 &&
              getComputedStyle(el).overflowY === "hidden")
          )
            err.push([
              el.id || el.className || el.tagName,
              el.innerText?.slice(0, 25),
              el.scrollWidth,
              el.clientWidth,
            ]);
        }
        return {
          bad: window.badMedia || false,
          doc: document.documentElement.lang,
          left: host.innerText.match(/[가-힣]+/g)?.slice(0, 3),
          delta: document.documentElement.scrollWidth - innerWidth,
          err,
        };
      });
      if (
        data.err.length ||
        data.bad ||
        data.doc !== lang ||
        data.delta > 1 ||
        (lang !== "ko" && data.left)
      )
        issues.push([label, lang, data]);
      layouts++;
    }
    const text = (id) => p.locator("#" + id).innerText();
    for (const lang of remote ? ["ko"] : ["ko", "en", "ja"]) {
      const direct = remote || lang === "ko";
      await p.goto(
        url(lang) + (direct ? "&path=cd-wd&inspectModel=multi#pxStudy" : ""),
      );
      await ready();
      if (direct) {
        await p.waitForFunction(() => {
          const title = document
            .getElementById("pxStudyTitle")
            ?.getBoundingClientRect();
          return title && title.top >= 0 && title.bottom <= innerHeight;
        });
        assert.equal(await p.inputValue("#pxPairs"), "cd-wd");
        assert.equal(
          await p.getAttribute("#pxBars [aria-pressed=true]", "data-pose"),
          "multi",
        );
      }
      assert.equal(external, 0);
      const synthetic = await p.evaluate(async () => {
        const lib = await import("./pixel-engine.js");
        const a = new ImageData(
          new Uint8ClampedArray([0, 1, 2, 255, 253, 10, 4, 255, 1, 2, 3, 255]),
          3,
          1,
        );
        const b = new ImageData(
          new Uint8ClampedArray([255, 1, 2, 255, 253, 9, 4, 255, 1, 2, 3, 255]),
          3,
          1,
        );
        const result = lib.compare(a, b);
        const box = (x, s = true) => ({ x, y: 0, r: x + 3, d: 4, strong: s });
        const sets = lib.unmatched(
          [box(0), box(0), box(20, false)],
          [box(1), box(15)],
        );
        return [
          result.changed,
          result.peak,
          result.strong,
          sets.map((x) => [x.x, x.side]),
        ];
      });
      assert.deepEqual(synthetic, [
        2,
        255,
        1,
        [
          [0, 0],
          [15, 1],
        ],
      ]);
      for (const s of remote ? ["hall"] : ["site", "slab", "forward", "hall"]) {
        await p.selectOption("#pxScene", s);
        await p.waitForSelector("#pxPreview[data-open=true]");
        assert(
          (await text("pxDimensions")).includes(
            s === "forward" ? "640" : "960",
          ),
        );
        await p.click("#pxModes [data-mode=diff]");
        const observed = await p.evaluate(() => {
          const sample = document.getElementById("pxFrame"),
            ctx = sample.getContext("2d");
          const input = document.getElementById("pxSlide");
          function set(n) {
            input.value = n;
            input.dispatchEvent(new Event("input"));
            const arr = ctx.getImageData(
              0,
              0,
              sample.width,
              sample.height,
            ).data;
            let code = 0;
            for (let i = 0; i < arr.length; i += 101)
              code = (17 * code + arr[i]) >>> 0;
            return code;
          }
          const left = set(0),
            right = set(100);
          set(48);
          return left !== right;
        });
        assert(observed);
        await p.focus("#pxSlide");
        await p.keyboard.press("ArrowRight");
        assert.equal(await p.inputValue("#pxSlide"), "49");
        await p.click("#pxZoom");
        await p.click("#pxZoom");
        await p.click("#pxModes [data-mode=split]");
        await p.click("#pxModes [data-mode=diff]");
        replays++;
      }
      const r = report.passes[0];
      for (const tag of remote ? ["all"] : ["all", "icc", "plain"]) {
        await p.selectOption("#pxGroup", tag);
        const g = r.groups[tag];
        for (const [name, caseRow] of Object.entries(g.comparisons)) {
          await p.selectOption("#pxPairs", name);
          assert.equal(
            +(await p.innerText("#pxAggregate b")),
            caseRow.rgb.photos,
          );
          for (const k of ["fall", "multi", "rf"]) {
            const selector = "#pxBars [data-pose=" + k + "]";
            await p.locator(selector).evaluate((e) => e.click());
            const check = caseRow[k];
            assert.equal(
              +(await p.innerText(selector + " .pxBarTop b")),
              check.fewer + check.more,
            );
            assert.equal(
              await p.locator(selector).getAttribute("aria-pressed"),
              "true",
            );
            const nums = await p
              .locator("#pxDetail .pxPairRow b")
              .allTextContents();
            assert.deepEqual(
              nums.map((x) => Number(x.replace("−", "-")) || 0),
              [
                check.changedTargets,
                check.equalButChanged,
                check.gained,
                check.lost ? -check.lost : 0,
              ],
            );
            charts++;
          }
        }
      }
      await p.selectOption("#pxPairs", "cd-ch");
      await p.selectOption("#pxGroup", "all");
      await p.locator("#pxBars [data-pose=fall]").evaluate((el) => el.click());
      await p.waitForFunction(
        () =>
          new URL(location.href).searchParams.get("inspectModel") === "fall" &&
          !new URL(location.href).searchParams.has("icc") &&
          !new URL(location.href).searchParams.has("path"),
      );
      assert.equal(new URL(p.url()).searchParams.get("inspectModel"), "fall");
      await p.evaluate(() => (document.getElementById("pxNotes").open = true));
      for (const theme of ["light", "dark"]) {
        if (theme === "dark")
          await p.locator("#demo-menu #theme").evaluate((el) => el.click());
        for (const width of [
          320, 360, 375, 390, 412, 540, 640, 728, 768, 890, 934, 960, 1024,
          1170, 1280, 1366, 1536, 1920,
        ]) {
          await p.setViewportSize({ width, height: width <= 450 ? 812 : 930 });
          await dims(theme + "-" + width, lang);
        }
      }
      await p.setViewportSize({ width: 1280, height: 900 });
      if (!remote) {
        await p.click("#ptBench");
        await p.waitForSelector("#ptStatus[data-tone=saved]");
        await p.goBack();
        await ready();
        assert.equal(
          await p
            .locator("#pxBars [aria-pressed=true]")
            .getAttribute("data-pose"),
          "fall",
        );
        await p.click("#ptCheck");
        await p.waitForSelector("#ptAudit .ptEffectMain");
        await p.goBack();
        await ready();
      }
    }
    if (run) {
      await p.selectOption("#pxEngine", gpu ? "webgpu" : "wasm");
      await p.selectOption("#pxModel", "rf");
      assert.equal(external, 0);
      await p.click("#pxGo");
      await p.waitForSelector("#pxInference:not([hidden])", {
        timeout: 170000,
      });
      const n = (await p.locator("#pxInference b").allTextContents()).map(
        Number,
      );
      const phase = await text("pxChip");
      if (!remote) assert.equal(external, 0);
      assert(phase.includes("WASM"));
      assert(n.length === 2 && n.every(Number.isInteger));
      const unmatched = await p.isVisible("#pxInspect");
      if (n[0] !== n[1]) assert(unmatched);
      if (unmatched && (await p.isVisible("#pxNav"))) {
        const pos = await text("pxNum");
        await p.click("#pxNext");
        assert.notEqual(await text("pxNum"), pos);
        await p.click("#pxPrev");
        assert.equal(await text("pxNum"), pos);
      }
      console.log(
        JSON.stringify({
          runtime: phase,
          liveCounts: n,
          changed: await text("pxTotal"),
          peak: await text("pxPeak"),
          unmatched,
        }),
      );
      for (const width of [320, 390, 630, 919, 1080, 1536]) {
        await p.setViewportSize({ width, height: 860 });
        await dims("live-" + width, remote ? "ko" : "ja");
      }
      await p.selectOption("#pxModel", "multi");
      assert(await p.isHidden("#pxInference"));
      assert(await p.isHidden("#pxInspect"));
      if (!remote) {
        await p.click("#pxGo");
        await p.waitForSelector("#pxInference");
        await p.selectOption("#pxModel", "fall");
        await p.click("#pxGo");
        await p.waitForSelector("#pxInference");
        assert(await p.isHidden("#pxStop"));
        await p.selectOption("#pxModel", "rf");
        await p.evaluate(() => {
          document.querySelector("#pxGo").click();
          document.querySelector("#pxStop").click();
        });
        assert(await p.isHidden("#pxInference"));
        assert(await p.isVisible("#pxGo"));
      }
    }
    console.log(
      JSON.stringify({
        browser: b.version(),
        charts,
        layouts,
        replays,
        external,
        issues: issues.length,
        first: issues.slice(0, 2),
      }),
    );
    assert.equal(issues.length, 0);
  } finally {
    await b.close();
  }
}
main().catch((err) => {
  console.error(err);
  process.exitCode = 1;
});
