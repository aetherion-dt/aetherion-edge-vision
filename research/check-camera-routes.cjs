"use strict";
// Verify the translated public experience, without using a private file or
// requesting camera permission. Optional real runs need the offline all profile.
const { chromium, webkit } = require("playwright-core");
const assert = require("node:assert/strict");
const base = new URL(process.argv[2] || "http://127.0.0.1:8787/");
const publicSite =
  base.href === "https://aetherion-dt.github.io/aetherion-edge-vision/";
assert(
  publicSite ||
    (base.protocol === "http:" &&
      base.hostname === "127.0.0.1" &&
      base.href === base.origin + "/"),
);
const apple = process.env.ENGINE === "webkit";
const path = (args) => new URL("browser.html?" + args, base).href;
async function run() {
  const b = await (apple
    ? webkit.launch()
    : chromium.launch({ channel: "chrome" }));
  const errors = [];
  let layouts = 0,
    tests = 0,
    loads = 0;
  try {
    const ctx = await b.newContext({
      locale: "en-US",
      colorScheme: "light",
      reducedMotion: "reduce",
      serviceWorkers: "block",
    });
    const p = await ctx.newPage();
    p.setDefaultTimeout(publicSite ? 68000 : 32000);
    p.on("pageerror", (e) => errors.push(e.message));
    await ctx.route("**/*", (r) => {
      const req = r.request(),
        u = new URL(req.url());
      if (["blob:", "data:"].includes(u.protocol)) return r.continue();
      const modelHost =
        u.protocol === "https:" &&
        [
          "cdn.jsdelivr.net",
          "huggingface.co",
          "cas-bridge.xethub.hf.co",
        ].includes(u.hostname);
      if (
        (u.origin !== base.origin && !(publicSite && modelHost)) ||
        req.method() !== "GET" ||
        req.postDataBuffer()
      ) {
        errors.push("Unexpected request: " + u.hostname);
        return r.abort();
      }
      if (
        modelHost ||
        /^\/(runtime|weights)\//.test(u.pathname) ||
        u.pathname.endsWith(".mp4")
      )
        loads++;
      return r.continue();
    });
    const ready = async (params) => {
      await p.goto(path(params));
      await p.waitForFunction(
        () =>
          !!window.visionText &&
          document.querySelector("#signal")?.dataset.state === "preview" &&
          document.getElementById("camShade").hidden,
      );
    };
    await ready("model=multi&clip=hall&lang=en");
    const list = await p.evaluate(() => window.cameraClips.map((c) => c.key));
    assert.equal(list.length, 42);
    assert.equal(new Set(list).size, 42);
    assert.equal(loads, 0);
    const visit = async (w, h, lang) => {
      await p.setViewportSize({ width: w, height: h });
      const result = await p.evaluate(async (language) => {
        await new Promise(requestAnimationFrame);
        const get = (id) => document.getElementById(id);
        const issues = [];
        const walk = (node, task) => {
          if (!node.getClientRects().length) return;
          const rect = node.getBoundingClientRect();
          if (rect.right > innerWidth + 1 || rect.left < -1)
            issues.push([task, node.id, node.className, "outside"]);
          if (
            node.tagName !== "SELECT" &&
            node.scrollWidth > node.clientWidth + 3 &&
            node.clientWidth > 0 &&
            node.id !== "seam" &&
            node.id !== "divider"
          )
            issues.push([
              task,
              node.id,
              node.className,
              "scroll",
              node.scrollWidth,
              node.clientWidth,
            ]);
        };
        const choices = new Set();
        for (const group of get("tasks").children) {
          group.click();
          const task = group.dataset.task;
          if (group.getAttribute("aria-pressed") !== "true") issues.push(task);
          for (const option of get("example").options)
            choices.add(option.value);
          const text = get("camReady").innerText;
          if (language !== "ko" && /[가-힣]/.test(text))
            issues.push("untranslated");
          if (/\{\w+\}|undefined|\bNaN\b/.test(text))
            issues.push("placeholder");
          if (!get("pairOption").hidden && !get("pair").checked)
            get("pair").click();
          const scope =
            "#camLab :is(button,a,select,label,#viewer,#surface,#inputs,#board,#methods,#frameMap,.frameFoot,.camCard,.modelReport,.reportTitle,.reportNumbers,.field)";
          for (const node of document.querySelectorAll(scope)) walk(node, task);
          if (document.documentElement.scrollWidth > innerWidth + 1)
            issues.push("page-scroll");
          if (get("pair").checked) get("pair").click();
        }
        return {
          issues,
          choices: choices.size,
          lang: document.documentElement.lang,
        };
      }, lang);
      assert.equal(result.choices, list.length);
      assert.equal(result.lang, lang);
      assert.deepEqual(
        result.issues,
        [],
        lang + " " + w + " " + JSON.stringify(result.issues.slice(0, 4)),
      );
      layouts += 6;
    };
    for (const lang of ["en", "ko", "ja"]) {
      await ready("model=multi&clip=hall&lang=" + lang);
      for (let theme = 0; theme < 2; theme++) {
        for (const w of [
          320, 360, 390, 430, 600, 768, 900, 1024, 1101, 1240, 1536,
        ])
          await visit(w, w < 600 ? 780 : 970, lang);
        await p.click("#demo-menu #theme");
      }
    }
    assert.equal(loads, 0);
    console.log(
      "Checked",
      layouts,
      "task layouts and all 42 samples without model requests",
    );
    if (process.env.CAMERA_RUNS !== "1") {
      assert.deepEqual(errors, []);
      return;
    }
    const testsToRun = [
      ["multi", "slab", "&pair=1&at=4.071&zoom=3&inspect=1&panes=both"],
      ["newcar", "tipper", "&pair=1&at=5.60&panes=both"],
      ["fire", "windsor", "&tiles=two&at=3.10"],
      ["newppe", "bridge", "&pair=1&at=9&panes=both"],
      ["multi", "hall", "&pair=1&at=2.80&line=59&engine=webgpu"],
      ["smoke", "warehouse", "&at=2.00"],
      ["person", "works", "&pair=1&at=1.65"],
      ["fall", "backward", "&at=3.20"],
      ["ppe", "site", "&tiles=grid&at=1.80"],
      ["rf", "docks", "&at=5.12"],
      ["dfine", "railcrew", "&at=2.81"],
      ["multi", "paired", "&at=2.79&motion=1"],
      ["multi", "slab", "&pair=1&at=4.066"],
    ];
    for (const [i, [model, clip, extra]] of testsToRun.entries()) {
      if (publicSite && i >= 6) break;
      await p.setViewportSize({
        width: [390, 1480, 1101, 320][i % 4],
        height: 942,
      });
      await ready(
        "model=" +
          model +
          "&clip=" +
          clip +
          "&lang=" +
          ["ko", "ja", "en"][i % 3] +
          extra,
      );
      assert.equal(await p.inputValue("#mode"), model);
      assert.equal(await p.inputValue("#example"), clip);
      await p.click("#sample");
      await p.waitForFunction(() =>
        /still|inspectState|error/.test(
          document.querySelector("#signal").dataset.state,
        ),
      );
      const summary = await p.evaluate(() => ({
        phase: document.getElementById("signal").dataset.state,
        engine: document.getElementById("engineBadge").innerText,
        msg: document.getElementById("state").innerText.slice(0, 80),
        elapsed: document.getElementById("stats").innerText,
        metrics: [...document.querySelectorAll(".modelReport")].map((r) =>
          [...r.querySelectorAll(".reportNumbers b")].map((n) => n.innerText),
        ),
        over: document.documentElement.scrollWidth - innerWidth,
      }));
      console.log(model, clip, summary.engine, JSON.stringify(summary.metrics));
      assert.equal(
        summary.phase,
        extra.includes("inspect=") ? "inspectState" : "still",
        summary.msg,
      );
      assert(
        summary.metrics.flat().every((n) => /^\d+$/.test(n)) &&
          summary.over <= 1,
      );
      assert.equal(summary.metrics.length, extra.includes("pair=") ? 2 : 1);
      assert.match(summary.elapsed, /\d+ ms/);
      if (extra.includes("panes=both")) {
        const horizontal =
          (await p.locator("#surface").boundingBox()).width >= 680;
        assert.equal(
          await p.getAttribute("#surface", "data-panels"),
          horizontal ? "across" : "stack",
        );
        assert(await p.isHidden("#seam"));
        const overflow = await p
          .locator("#modelView")
          .evaluate((el) => el.scrollWidth - el.clientWidth);
        assert(overflow <= 2);
      }
      if (extra.includes("line=59"))
        assert.equal(await p.inputValue("#divider"), "59");
      await p.click("#stop");
      tests++;
    }
    assert.deepEqual(errors, []);
    console.log(apple ? "WebKit" : "Chrome", tests, "real runs passed");
  } finally {
    await b.close();
  }
}
run().catch((e) => {
  console.error(e);
  process.exitCode = 1;
});
