// Exercise public replay, accessibility and aggregate cases with no inference.
"use strict";
const assert = require("node:assert/strict");
const pw = require("playwright-core");
const results = require("../outputs/torso-check.json");
const preview = require("../outputs/torso-preview.json");
const site = new URL(process.argv[2] || "http://127.0.0.1:8787/");
assert(
  site.href === "https://aetherion-dt.github.io/aetherion-edge-vision/" ||
    /^http:\/\/127\.0\.0\.1:\d+\/$/.test(site.href),
);
const WK = process.env.ENGINE === "webkit";
const languages = ["ko", "ja", "en"];
async function main() {
  const browser = await (WK
    ? pw.webkit.launch()
    : pw.chromium.launch({ channel: "chrome" }));
  const issues = [];
  let widths = 0,
    comparisons = 0,
    scenes = 0;
  try {
    const p = await browser.newPage({
      viewport: { width: 1280, height: 880 },
      reducedMotion: "reduce",
      serviceWorkers: "block",
    });
    p.on("request", (r) => {
      const u = new URL(r.url());
      if (["data:", "blob:"].includes(u.protocol)) return;
      if (
        u.origin !== site.origin ||
        !["GET", "HEAD"].includes(r.method()) ||
        /\.(onnx|mp4|safetensors|wasm)$/.test(u.pathname)
      )
        issues.push(r.method() + " " + u.pathname);
    });
    p.on("pageerror", (e) => issues.push(e.message.slice(0, 110)));
    p.on("response", (r) => {
      if (r.status() >= 400) issues.push(new URL(r.url()).pathname);
    });
    await p.addInitScript(() => {
      Object.defineProperty(navigator, "mediaDevices", {
        value: {
          getUserMedia: () => {
            throw Error("Camera request");
          },
        },
      });
      window.Worker = class {
        constructor() {
          throw Error("Unexpected worker");
        }
      };
      Object.defineProperty(window, "localStorage", {
        configurable: true,
        get() {
          throw new DOMException("Disabled", "SecurityError");
        },
      });
    });
    async function dims(tag, lang) {
      const state = await p.evaluate(() => {
        const lab = document.getElementById("poseLab");
        const cut = [];
        for (const e of lab.querySelectorAll(
          "div,button,a,p,label,small,summary,h1,h2,b,span,output",
        )) {
          if (
            !e.clientWidth ||
            e.classList.contains("ptBar") ||
            e.id === "ptRail" ||
            e.classList.contains("ptCi")
          )
            continue;
          if (
            e.scrollWidth > e.clientWidth + 2 ||
            (e.scrollHeight > e.clientHeight + 3 &&
              e.clientHeight > 0 &&
              getComputedStyle(e).overflowY === "hidden")
          )
            cut.push([
              e.id || e.className || e.tagName,
              e.innerText?.slice(0, 32),
              e.scrollWidth,
              e.clientWidth,
            ]);
        }
        return {
          over: document.documentElement.scrollWidth - innerWidth,
          width: innerWidth,
          cut: cut.slice(0, 5),
          lang: document.documentElement.lang,
          leak: /[가-힣]/.test(lab.innerText),
          untranslated: /undefined|\bNaN\b|\{\d+\}/.test(lab.innerText),
        };
      });
      if (
        state.over > 1 ||
        state.cut.length ||
        state.lang !== lang ||
        state.leak !== (lang === "ko") ||
        state.untranslated
      )
        issues.push([tag, state]);
      widths++;
    }
    const layout = async (tag, lang, sizes) => {
      for (const width of sizes) {
        await p.setViewportSize({ width, height: width <= 460 ? 710 : 940 });
        await p.evaluate(
          () =>
            new Promise((done) =>
              requestAnimationFrame(() => requestAnimationFrame(done)),
            ),
        );
        await dims(tag, lang);
      }
    };
    const ready = async (lang, view) => {
      await p.waitForSelector(
        view === "demo" ? "#ptStatus[data-tone=saved]" : "#ptAudit h2",
      );
      await p.waitForFunction(
        (l) =>
          document.documentElement.lang === l &&
          document
            .querySelector("#demo-menu")
            ?.shadowRoot?.querySelector("#locale")?.value === l,
        lang,
      );
    };
    const all = [
      320, 360, 375, 390, 414, 480, 548, 610, 725, 768, 880, 1024, 1101, 1209,
      1310, 1440, 1600,
    ];
    for (const lang of languages) {
      await p.goto(new URL("browser.html?study=torso&lang=" + lang, site).href);
      await ready(lang, "demo");
      const count = () => p.locator("#ptRows .ptNum").allTextContents();
      for (const [photo, scene] of Object.entries(preview.scenes)) {
        await p.click('[data-scene="' + photo + '"]');
        await ready(lang, "demo");
        assert.deepEqual(
          await count(),
          Object.values(scene.models).map(
            (m) => `${m.bins[3] + m.bins[4]} / ${m.strong}`,
          ),
        );
        scenes++;
      }
      await p.click("[data-scene=hall]");
      await ready(lang, "demo");
      await p.locator("#ptDivider").focus();
      await p.keyboard.press("ArrowRight");
      assert.equal(await p.inputValue("#ptDivider"), "35");
      await p.click("#ptLens");
      assert.equal(await p.getAttribute("#ptLens", "aria-pressed"), "true");
      await p.click("#ptSwap");
      assert.equal(await p.inputValue("#ptA"), "multi");
      await p.selectOption("#ptB", "fall");
      await p.click("#ptSettings summary");
      await p.click("#ptMethod summary");
      await p.click("#demo-menu #theme");
      for (const mode of ["split", "trio", "single"]) {
        await p.click("#ptMode [data-val=" + mode + "]");
        await p.click(
          "#ptLayers [data-val=" +
            (mode === "single" ? "bones" : "overlay") +
            "]",
        );
        await layout(mode, lang, all);
      }
      await p.click("#ptLayers [data-val=original]");
      assert(await p.isHidden("#ptDivider"));
      for (const src of ["file", "camera", "clip"]) {
        await p.click("#ptSource [data-val=" + src + "]");
        await layout(src, lang, [320, 390, 768, 1101, 1440]);
      }
      await p.click("#ptSource [data-val=still]");
      await ready(lang, "demo");
      await p.click("#ptCheck");
      await ready(lang, "labels");
      await p.click("#ptAudit summary");
      await layout("labels", lang, all);
      for (const [key, name] of Object.entries({
        fall: "YOLO11n",
        multi: "YOLO26n",
        rf: "RF-DETR",
      })) {
        await p.click('[data-param=m][data-choice="' + key + '"]');
        for (const res of ["native", "half"]) {
          await p.click('[data-param=res][data-choice="' + res + '"]');
          for (const level of [0, 1]) {
            await p.click('[data-param=level][data-choice="' + level + '"]');
            const row = results.results[res][key];
            for (const choice of Object.keys(row.paired)) {
              await p.selectOption("select[data-param=rule]", choice);
              const field = level ? "strict" : "good";
              const delta = row.paired[choice].delta[level];
              assert.equal(
                Number(
                  (await p.textContent(".ptEffectMain>b")).replace("−", "-"),
                ),
                delta,
              );
              const hits = await p
                .locator(".ptList span:first-child b")
                .allTextContents();
              assert.deepEqual(
                hits,
                ["all", "repeat", choice].map((m) =>
                  String(row.methods[m][field]),
                ),
              );
              assert.equal(delta, Number(hits[1]) - Number(hits[2]));
              assert.equal(await p.locator(".ptGroups .ptMark").count(), 8);
              assert.equal(await p.locator(".ptBins>div").count(), 5);
              comparisons++;
            }
          }
        }
      }
      await p.click("[data-restore]");
      assert.equal(await p.inputValue("select[data-param=rule]"), "score");
      await p.locator("#ptFooter").scrollIntoViewIfNeeded();
      assert(
        await p
          .locator("#ptFooter small")
          .evaluate(
            (el) => el.getBoundingClientRect().bottom <= innerHeight + 1,
          ),
      );
      await p.goBack();
      await ready(lang, "demo");
    }
    await p.selectOption("#demo-menu #locale", "ko");
    await ready("ko", "demo");
    await p.goto(
      new URL(
        "browser.html?study=torso&lang=ja&photo=invalid&layout=unknown&clip=__proto__",
        site,
      ).href,
    );
    await p.waitForSelector("#ptClipsPick");
    assert.equal(await p.inputValue("#ptClipsPick"), "hall");
    console.log(
      JSON.stringify({
        engine: browser.version(),
        widths,
        comparisons,
        scenes,
        issues: issues.length,
        first: issues.slice(0, 4),
      }),
    );
    assert.equal(issues.length, 0);
  } finally {
    await browser.close();
  }
}
main().catch((e) => {
  console.error(e);
  process.exitCode = 1;
});
