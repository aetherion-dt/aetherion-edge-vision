// Match the UI against every recorded pair. The optional inference check
// accepts only a local study server. No external request or camera is allowed.
const { chromium } = require("playwright-core");
const assert = require("node:assert/strict");
const fs = require("node:fs");
const base = new URL(process.argv[2] || "http://127.0.0.1:8787/");
assert.equal(base.hostname, "127.0.0.1");
const infer = process.argv.includes("--offline-inference");
const report = require("../outputs/video-agreement.json");
const data = require("../outputs/video-inputs.json");
const spec = require("./video-input-plan.json");
const pct = (v) => (100 * v).toFixed(1) + "%";
(async () => {
  const browser = await chromium.launch({ channel: "chrome" });
  try {
    const p = await browser.newPage({
      locale: "en-US",
      reducedMotion: "reduce",
      viewport: { width: 1370, height: 980 },
      serviceWorkers: "block",
    });
    const errors = [],
      modelRequests = [];
    let fault = "";
    p.on("pageerror", (e) => errors.push(e.message));
    p.setDefaultTimeout(9000);
    await p.context().route("**/*", (r) => {
      const u = new URL(r.request().url());
      if (["data:", "blob:"].includes(u.protocol)) return r.continue();
      if (
        u.origin !== base.origin ||
        !["GET", "HEAD"].includes(r.request().method())
      ) {
        errors.push(u.origin);
        return r.abort();
      }
      if (
        /^\/(runtime|weights)\//.test(u.pathname) ||
        u.pathname.endsWith("/dispatch-worker.js")
      ) {
        modelRequests.push(u.pathname);
        if (fault === "worker" && u.pathname.endsWith("dispatch-worker.js"))
          return r.abort();
        if (!infer) {
          errors.push("unexpected execution");
          return r.abort();
        }
      }
      if (fault === "video" && u.pathname.endsWith(".mp4")) return r.abort();
      if (fault === "input" && u.pathname.endsWith("video-inputs.json"))
        return r.fulfill({ body: "{}" });
      if (fault === "report" && u.pathname.endsWith("video-agreement.json")) {
        const copy = structuredClone(report);
        copy.comparisons[0].rows[1].left++;
        return r.fulfill({ json: copy });
      }
      return r.continue();
    });
    await p.addInitScript(() => {
      Object.defineProperty(navigator, "clipboard", {
        value: {
          writeText: async (u) => {
            window.shared = u;
          },
        },
      });
      if (navigator.mediaDevices)
        navigator.mediaDevices.getUserMedia = () => {
          throw Error("camera opened");
        };
      window.activeWorkers = 0;
      window.Worker = class extends Worker {
        constructor(...args) {
          super(...args);
          window.activeWorkers++;
        }
        terminate() {
          window.activeWorkers--;
          return super.terminate();
        }
      };
    });
    const go = (q = "lang=en") =>
      p.goto(new URL("inputs.html?view=video&" + q, base).href);
    const ready = () => p.waitForSelector("#comparison[data-frame=ready]");
    await go(
      "lang=en&clip=../x&tick=21&pair=__proto__&net=evil&private=filename&split=wrong",
    );
    await ready();
    const url = new URL(p.url());
    for (const [k, v] of Object.entries({
      clip: "works",
      tick: "40",
      pair: "direct-shipped",
      net: "scale35",
      layout: "side",
    }))
      assert.equal(url.searchParams.get(k), v);
    for (const key of ["private", "split"]) assert(!url.searchParams.has(key));
    assert.equal(await p.locator("[data-sample]").count(), 12);
    let checked = 0;
    for (const scene of data.scenes)
      for (const row of scene.rows) {
        const id = scene.audit.clip;
        await p.locator(`[data-sample="${id}-${row.tick}"]`).click();
        await ready();
        assert.equal(
          await p.getAttribute("#comparison", "data-pts"),
          String(row.tick * 50000),
        );
        assert.equal(new URL(p.url()).searchParams.get("clip"), id);
        const results = await p.evaluate(() => {
          const field = (id) => document.getElementById(id);
          const change = (id, v) => {
            field(id).value = v;
            field(id).dispatchEvent(new Event("change"));
          };
          const text = (s) => document.querySelector(s)?.textContent;
          const out = [];
          for (const option of Array.from(
            field("inputNet").options,
            (o) => o.value,
          )) {
            change("inputNet", option);
            for (const pair of Array.from(
              field("inputRoute").options,
              (o) => o.value,
            )) {
              change("inputRoute", pair);
              const rec = document.querySelector(
                "[data-sample][aria-pressed=true]",
              );
              out.push({
                option,
                pair,
                a: +text(".boxCaption.a b"),
                b: +text(".boxCaption.b b"),
                paired: +text("#pairsN"),
                onlyA: +text("#justA"),
                onlyB: +text("#justB"),
                detail: document.querySelector(".pairHeadline strong")
                  .className,
                table: rec
                  .querySelector(".recStatus")
                  .className.split(" ")
                  .at(-1),
                entries: document.querySelectorAll(
                  '[data-focus]:not([data-focus=""])',
                ).length,
                rgb: text("#changedRGB"),
                mae: text("#inputMae"),
                canRun: !!field("runFrame"),
              });
            }
          }
          return out;
        });
        assert.equal(results.length, 18);
        for (const [idx, cmp] of report.comparisons.entries()) {
          const r = cmp.rows.find((o) => o.tick === row.tick && o.clip === id);
          const d = row.models[cmp.model].diffs[idx % spec.pairs.length]?.full;
          assert.deepEqual(results[idx], {
            option: cmp.model + Math.round(cmp.cutoff * 100),
            pair: cmp.a + "-" + cmp.b,
            a: r.left,
            b: r.right,
            paired: r.pairs.length,
            onlyA: r.leftOnly.length,
            onlyB: r.rightOnly.length,
            detail: r.outcome,
            table: r.outcome,
            entries: r.leftOnly.length + r.rightOnly.length + r.pairs.length,
            rgb: d ? pct(d.changed / d.pixels) : undefined,
            mae: d ? (d.l1 / (3 * d.pixels)).toFixed(3) + " / 255" : undefined,
            canRun: infer || cmp.model === "scale",
          });
          checked++;
        }
      }
    assert.equal(checked, 216);
    await p.selectOption("#inputRoute", "direct-shipped");
    await p.selectOption("#inputNet", "scale35");
    const obs = report.comparisons[4].rows.find((r) => r.left + r.right > 0);
    await p.click(`[data-sample="${obs.clip}-${obs.tick}"]`);
    await ready();
    const chosenScene = data.scenes.find((s) => s.audit.clip === obs.clip);
    const mask = chosenScene.rows.find((x) => x.tick === obs.tick).models.scale
      .diffs[4].viewportContent;
    await p.check("#contentOnly");
    assert.equal(
      await p.innerText("#changedRGB"),
      pct(mask.changed / mask.pixels),
    );
    await p.locator('[data-focus]:not([data-focus=""])').first().press("Enter");
    assert((await p.innerText(".focusText")).includes("Score"));
    await p.click("[data-switch=layout][data-value=wipe]");
    await p.locator("#inputDivider").press("ArrowLeft");
    assert.equal(new URL(p.url()).searchParams.get("split"), "49");
    await p.click("#copySelection");
    assert.equal(await p.evaluate(() => window.shared), p.url());
    assert.equal(new URL(p.url()).searchParams.get("area"), "content");
    const pending = p.waitForEvent("download");
    await p.click("#saveBoxes");
    const csv = fs
      .readFileSync(await (await pending).path(), "utf8")
      .trim()
      .split(/\r?\n/);
    assert.equal(csv.length, 13);
    for (const [i, row] of report.comparisons[4].rows.entries())
      assert(
        csv[i + 1].includes(
          `"${row.left}","${row.right}","${row.pairs.length}","${row.leftOnly.length}","${row.rightOnly.length}","${row.outcome}"`,
        ),
      );
    for (const lang of ["ko", "ja", "en"]) {
      await p.selectOption("#locale", lang);
      assert.equal(new URL(p.url()).searchParams.get("lang"), lang);
      assert.equal(await p.inputValue("#inputDivider"), "49");
      const content = await p.innerText("#inputsLab");
      assert(!/undefined|NaN|Infinity/.test(content));
      if (lang !== "ko") assert(!/[가-힣]/.test(content));
      for (const width of [320, 375, 410, 650, 828, 1055, 1190, 1510]) {
        await p.setViewportSize({ width, height: 930 });
        assert(
          await p.evaluate(() => document.body.scrollWidth <= innerWidth + 1),
          lang + " " + width,
        );
      }
    }
    // Rapid changes must invalidate stale media callbacks.
    await p.evaluate(() => {
      for (const node of ["works", "parking", "warehouse", "hall"])
        document.querySelector('[data-clip="' + node + '"]').click();
    });
    await ready();
    assert.equal(
      await p.getAttribute("[data-clip][aria-pressed=true]", "data-clip"),
      "hall",
    );
    assert.equal(modelRequests.length, 0);
    fault = "worker";
    await p.click("#runFrame");
    await p.waitForFunction(() =>
      document.querySelector(".runNotes").textContent.includes("Could not run"),
    );
    assert.equal(await p.evaluate(() => window.activeWorkers), 0);
    assert.equal(await p.locator(".onDevice").count(), 0);
    fault = "";
    if (infer) {
      for (const [id, net] of [
        ["works", "scale35"],
        ["warehouse", "rtv451"],
        ["parking", "rtv435"],
      ]) {
        await p.click(`[data-clip="${id}"]`);
        await ready();
        await p.selectOption("#inputNet", net);
        const prior = p.url();
        const table = await p.innerText(".observations");
        await p.click("#runFrame");
        await p.waitForSelector(".onDevice", { timeout: 95000 });
        assert((await p.innerText(".runNotes")).includes("WASM"));
        assert.equal(await p.innerText(".observations"), table);
        assert.equal(await p.evaluate(() => window.activeWorkers), 0);
        await p.click("#copySelection");
        assert.equal(await p.evaluate(() => window.shared), prior);
        console.log(
          "Local worker",
          id,
          net,
          await p.innerText(".boxCaption.b b"),
          await p.innerText(".runNotes"),
        );
        await p.click("#runFrame");
        assert.equal(await p.locator(".onDevice").count(), 0);
      }
      assert(modelRequests.some((v) => v.endsWith("rtv4-s.onnx")));
      assert(modelRequests.some((v) => v.endsWith("yolo26s_detect.onnx")));
    }
    for (const type of ["input", "report"]) {
      fault = type;
      await go();
      await p.waitForSelector("#retryLab");
      assert.equal(await p.locator("#viewA").count(), 0);
      fault = "";
      await p.click("#retryLab");
      await ready();
    }
    fault = "video";
    await go();
    await p.waitForSelector("#retryStill");
    assert.equal(await p.locator("[data-sample]").count(), 12);
    assert.equal(await p.isDisabled("#runFrame"), true);
    fault = "";
    await p.click("#retryStill");
    await ready();
    assert.deepEqual(errors, []);
    console.log(
      "12 decoded timestamps, 216 comparisons, CSV, zoom, wipe, links, 3 locales, 8 widths, failure recovery",
      [infer ? "study" : "public"].join(""),
    );
  } finally {
    await browser.close();
  }
})().catch((e) => {
  console.error(e);
  process.exitCode = 1;
});
