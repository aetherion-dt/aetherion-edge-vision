// Saved counts vs real browser inference. No private video or camera access.
// Run with CHECK_SEEKS=1 to compare every displayed frame with its neighbors.
"use strict";
const { webkit, chromium } = require("playwright-core");
const { execFileSync } = require("node:child_process");
const path = require("node:path");
const assert = require("node:assert/strict");
const log = require("../outputs/crop-stability.json");
const source = require("../outputs/site-excerpt.json");
const apple = process.env.ENGINE === "webkit";
const live = process.env.CAMERA_RUNS === "1";
const base = new URL(process.argv[2] || "http://127.0.0.1:8787/");
const online =
  base.href === "https://aetherion-dt.github.io/aetherion-edge-vision/";
assert(
  online ||
    (base.hostname === "127.0.0.1" &&
      base.protocol === "http:" &&
      base.href === base.origin + "/"),
);
const testPath = (lang, p = "") =>
  new URL("browser.html?study=crop&lang=" + lang + p, base).href;
const frameCount = source.ptsMS.length;
function probes() {
  // Test the nearest-neighbor hypothesis on changing luma values, away
  // from our input outline. This is a seek check, not RGB equality.
  const step = 960 * 540;
  const plane = execFileSync(
    "ffmpeg",
    [
      "-nostdin",
      "-loglevel",
      "error",
      "-i",
      path.resolve(__dirname, "../media/field/slab.mp4"),
      "-vf",
      "extractplanes=y",
      "-f",
      "rawvideo",
      "-",
    ],
    { maxBuffer: step * (frameCount + 1) },
  );
  assert.equal(plane.length, frameCount * step);
  const checks = Array.from({ length: frameCount }, () => []);
  for (let j = 1; j < frameCount; j++) {
    const start = step * j;
    const before = [],
      after = [];
    for (let at = 0; at < step; at++) {
      const a = plane[start - step + at],
        b = plane[start + at];
      if (Math.abs(a - b) < 27) continue;
      const x = at % 960,
        y = Math.floor(at / 960);
      if (
        x > 328 &&
        x < 632 &&
        y > 191 &&
        y < 349 &&
        (x < 343 || x > 617 || y < 205 || y > 335)
      )
        continue;
      before.push([at, a, b]);
      after.push([at, b, a]);
    }
    assert(before.length >= 8);
    checks[j - 1].push(
      before.filter((_, i) => i % Math.ceil(before.length / 120) === 0),
    );
    checks[j].push(
      after.filter((_, i) => i % Math.ceil(after.length / 120) === 0),
    );
  }
  return checks;
}
async function compareFrames(p) {
  const checks = probes();
  const verdict = await p.evaluate(async (checks) => {
    const e = document.getElementById("cSelect"),
      root = document.getElementById("cropStudy");
    const ctx = document
      .getElementById("photowide")
      .getContext("2d", { willReadFrequently: true });
    const count = checks.length;
    const bad = [];
    let weakest = 1;
    for (let index = 0; index < count; index++) {
      // Use a coprime step to force nonsequential decoder seeks in both directions.
      const frame = (index * 73) % count;
      e.value = String(frame);
      e.dispatchEvent(new Event("input", { bubbles: true }));
      const start = performance.now();
      while (
        root.dataset.frame !== String(frame) ||
        root.getAttribute("aria-busy") === "true"
      ) {
        if (root.hidden || performance.now() - start > 8000)
          throw Error("Frame unavailable " + frame);
        await new Promise(requestAnimationFrame);
      }
      const rgba = ctx.getImageData(0, 0, 960, 540).data;
      for (const points of checks[frame]) {
        let votes = 0;
        for (const [k, source, neighbor] of points) {
          const i = k * 4;
          const y =
            16 +
            (219 / 255) *
              (0.299 * rgba[i] + 0.587 * rgba[i + 1] + 0.114 * rgba[i + 2]);
          if (Math.abs(y - source) < Math.abs(y - neighbor)) votes++;
        }
        if (votes * 2 <= points.length) bad.push([frame, votes, points.length]);
        weakest = Math.min(weakest, votes / points.length);
      }
    }
    return { bad, weakest, count };
  }, checks);
  assert.deepEqual(verdict.bad, [], JSON.stringify(verdict.bad.slice(0, 10)));
  console.log(
    apple ? "WebKit" : "Chrome",
    verdict.count,
    "nonsequential frame checks passed",
  );
}
async function run() {
  const browser = await (apple
    ? webkit.launch()
    : chromium.launch({ channel: "chrome" }));
  let invalid = "",
    requests = 0,
    layouts = 0;
  const errors = [];
  try {
    const ctx = await browser.newContext({
      colorScheme: "dark",
      locale: "en-US",
      serviceWorkers: "block",
      reducedMotion: "reduce",
    });
    const p = await ctx.newPage();
    p.setDefaultTimeout(online ? 65000 : 33000);
    p.on("pageerror", (err) => errors.push(err.message));
    await ctx.route("**/*", (r) => {
      const req = r.request(),
        u = new URL(req.url());
      if (["blob:", "data:"].includes(u.protocol)) return r.continue();
      const provider =
        u.protocol === "https:" &&
        [
          "cdn.jsdelivr.net",
          "huggingface.co",
          "cas-bridge.xethub.hf.co",
        ].includes(u.hostname);
      if (
        (u.origin !== base.origin && !(live && online && provider)) ||
        req.method() !== "GET" ||
        req.postDataBuffer()
      ) {
        errors.push("Unexpected request " + u.hostname);
        return r.abort();
      }
      if (provider || /^\/(runtime|weights)\//.test(u.pathname)) requests++;
      if (invalid && u.pathname.endsWith(invalid)) {
        invalid = "";
        return r.fulfill({ status: 200, body: "test corruption" });
      }
      return r.continue();
    });
    const frame = async (n) => {
      await p.waitForFunction((n) => {
        const a = document.getElementById("cropStudy");
        return (
          (a.dataset.frame === String(n) &&
            a.getAttribute("aria-busy") === "false" &&
            !a.hidden) ||
          document.getElementById("camSplash").dataset.error
        );
      }, n);
      assert.equal(await p.getAttribute("#cropStudy", "data-frame"), String(n));
      assert(await p.isVisible("#cropStudy"));
      assert.equal(
        await p.innerText("#cCurrent"),
        "#" +
          String(n).padStart(3, "0") +
          " · " +
          (source.ptsMS[n] / 1000).toFixed(3) +
          " s",
      );
      const url = new URL(await p.getAttribute("#sCrop", "href"), base);
      assert.equal(
        +url.searchParams.get("at"),
        (source.ptsMS[n] + (source.ptsMS[n + 1] ?? source.durationMS)) / 2000,
      );
    };
    await p.goto(testPath("en", "&frame=101"));
    await frame(101);
    assert.equal(await p.innerText("#ccropfall"), "4 / 4");
    assert.equal(await p.innerText("#ccropmulti"), "3 / 4");
    if (process.env.CHECK_SEEKS === "1") await compareFrames(p);
    assert.equal(requests, 0);

    await p.goto(testPath("ko", "&frame=9e3&shift=bad&metric=%3Cimg%3E"));
    await frame(101);
    assert.equal(await p.getAttribute("#cropStudy", "data-shift"), "zero");
    await p.click("#readTest");
    await p.waitForFunction(() => document.getElementById("shiftMethod").open);
    for (const language of ["ko", "ja", "en"]) {
      await p.selectOption("#demo-menu #locale", language);
      await p.waitForFunction(
        (language) => document.documentElement.lang === language,
        language,
      );
      for (const theme of ["dark", "light"]) {
        for (const width of [
          320, 350, 360, 375, 390, 412, 480, 610, 700, 701, 768, 872, 1024,
          1100, 1101, 1280, 1440, 1620,
        ]) {
          await p.setViewportSize({ width, height: 839 });
          const problems = await p.evaluate(async (language) => {
            await new Promise(requestAnimationFrame);
            const root = document.getElementById("cropStudy"),
              bad = [];
            if (document.documentElement.scrollWidth > innerWidth + 1)
              bad.push("width");
            for (const node of root.querySelectorAll("*")) {
              if (!node.getClientRects().length) continue;
              const r = node.getBoundingClientRect();
              if (
                r.left < -1 ||
                r.right > innerWidth + 1 ||
                (node.clientWidth && node.scrollWidth > node.clientWidth + 3)
              )
                bad.push([
                  node.tagName,
                  node.id,
                  node.className,
                  node.clientWidth,
                  node.scrollWidth,
                ]);
            }
            if (language !== "ko" && /[가-힣]/.test(root.innerText))
              bad.push("translation");
            if (/undefined|NaN|\{\w+\}/.test(root.innerText)) bad.push("key");
            return bad;
          }, language);
          assert.deepEqual(
            problems,
            [],
            JSON.stringify({ language, theme, width, problems }),
          );
          layouts++;
        }
        await p.click("#demo-menu #theme");
      }
    }
    for (const metric of Object.keys(log.metrics)) {
      await p.click('[data-metric="' + metric + '"]');
      for (const k of ["fall", "multi"])
        for (const view of ["wide", "crop"]) {
          assert.equal(
            await p.innerText("#count" + k + view),
            log.models[k][metric][view] + " / 250",
          );
        }
    }
    for (const d of [0, 1, 2, 3]) {
      await p.click("#shiftPad [data-shift='" + (d + 1) + "']");
      const a = log.models.multi.byShift.crop.matches[101][d];
      assert.equal(await p.innerText("#ccropmulti"), a + " matched");
      assert(await p.isVisible(".cPic:first-child .sim"));
    }
    await p.click("#shiftPad [data-shift='0']");
    assert(await p.isHidden(".cPic:first-child .sim"));
    await p.click('[data-metric="repeat"]');
    await p.click("#cPrev");
    await frame(100);
    await p.click("#cNext");
    await frame(101);
    await p.click("#cJump");
    await frame(102);
    await p.locator("#cSelect").fill("249");
    await frame(249);
    assert(await p.isDisabled("#cNext"));
    await p.click("[data-block='0']");
    await frame(0);
    assert(await p.isDisabled("#cPrev"));
    await p.evaluate(() => {
      const r = document.querySelector("#cSelect");
      for (const n of [9, 0, 248, 5, 200, 0]) {
        r.value = String(n);
        r.dispatchEvent(new Event("input"));
      }
    });
    await frame(0);
    await p.click("[data-direction='1']");
    assert.equal(await p.getAttribute("#cropStudy", "data-shift"), "left");
    await p.locator("#cSelect").fill("149");
    await frame(149);
    await p.click("#shiftPad [data-shift='0']");
    assert.equal(await p.innerText("#ccropfall"), "No box");
    assert.equal(await p.innerText("#ccropmulti"), "3 / 4");
    await p.click("#sCopy");
    await p.waitForFunction(
      () => new URL(location.href).searchParams.get("frame") === "149",
    );
    assert.equal(requests, 0);
    console.log(
      layouts,
      "layouts, all measures, directions, endpoint and cancellation checks passed",
    );
    for (const target of [
      "crop-stability.json",
      "site-excerpt.json",
      "slab.mp4",
    ]) {
      invalid = target;
      await p.goto(testPath("ja"));
      await p.waitForSelector("#camSplash[data-error]");
      assert(await p.isHidden("#cropStudy"));
    }
    assert.equal(requests, 0);
    if (live) {
      // A plain link visit above fetched no model. Only an intentional click launches inference.
      for (const [selector, zoom] of [
        ["#sCrop", 3],
        ["#sWide", 1],
      ]) {
        const start = requests;
        await p.goto(testPath("ko", "&frame=101&metric=repeat&shift=up"));
        await frame(101);
        await p.click(selector);
        await p.waitForFunction(() =>
          ["inspectState", "error"].includes(
            document.getElementById("signal")?.dataset.state,
          ),
        );
        assert.equal(
          await p.getAttribute("#signal", "data-state"),
          "inspectState",
          await p.innerText("#state"),
        );
        assert.equal(await p.locator(".modelReport").count(), 2);
        assert.equal(
          await p.getAttribute("[data-zoom='" + zoom + "']", "aria-pressed"),
          "true",
        );
        assert.equal(await p.getAttribute("#camReady", "hidden"), null);
        assert.equal(await p.getAttribute("#surface", "data-panels"), "across");
        assert(await p.isHidden("#divider"));
        assert(await p.isHidden("#cropStudy"));
        assert.match(await p.innerText("#timecode"), /^4\.07/);
        const context = new URL(
          await p.getAttribute("#camStudy", "href"),
          base,
        );
        assert.equal(context.searchParams.get("shift"), "up");
        assert.equal(context.searchParams.get("frame"), "101");
        assert(requests > start);
        await p.goBack();
        await frame(101);
        assert.equal(await p.getAttribute("#cropStudy", "data-shift"), "up");
        assert(await p.isHidden("#camReady"));
      }
      console.log(
        "Same-frame live runs from both views and browser back passed",
      );
    }
    assert.deepEqual(errors, []);
  } finally {
    await browser.close();
  }
}
run().catch((e) => {
  console.error(e);
  process.exitCode = 1;
});
