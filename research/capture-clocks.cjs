"use strict";
const { chromium } = require("playwright-core"),
  fs = require("node:fs"),
  assert = require("node:assert/strict");
// Start offline.py serve --profile offsets. A new work/clocks-captures
// directory is created. Never loads user media or a physical camera.
const path = require("node:path");
const base = new URL(process.argv[2] || "http://127.0.0.1:8787/");
assert(
  base.protocol === "http:" &&
    base.hostname === "127.0.0.1" &&
    base.pathname === "/" &&
    !base.username &&
    !base.password &&
    !base.hash &&
    !base.search,
);
const ROOT = base.href;
const work = path.resolve(__dirname, "..", "work");
assert.equal(fs.realpathSync(work), work);
const dir = path.join(work, "clocks-captures");
fs.mkdirSync(dir, { mode: 0o700 });
const locs = "en ko ja";
(async () => {
  const errors = [],
    b = await chromium.launch({ channel: "chrome" });
  try {
    for (const code of locs.split(" ")) {
      const suffix = code === "en" ? "" : "." + code;
      const p = await b.newPage({
        viewport: { width: 1456, height: 1240 },
        colorScheme: "dark",
        reducedMotion: "reduce",
        locale: code,
        deviceScaleFactor: 1.5,
        serviceWorkers: "block",
      });
      p.on("pageerror", (e) => errors.push(e.message));
      p.on("response", (r) => {
        if (r.status() >= 400) errors.push(r.status());
      });
      await p.route("**/*", (route) => {
        const req = route.request(),
          u = new URL(req.url());
        if (u.protocol === "blob:" || u.protocol === "data:")
          return route.continue();
        if (
          u.origin !== base.origin ||
          req.method() !== "GET" ||
          req.postData() !== null
        ) {
          errors.push("unexpected request");
          return route.abort();
        }
        return route.continue();
      });
      const shot = async (key, from, to = from, dx = 8, dy = 8) => {
        await p.evaluate(() => scrollTo(0, 0));
        await p.evaluate(async () => {
          await document.fonts.ready;
          await new Promise((r) =>
            requestAnimationFrame(() => requestAnimationFrame(r)),
          );
        });
        const a = await p.locator(from).first().boundingBox(),
          z = await p.locator(to).first().boundingBox();
        let clip = {
          x: Math.floor(a.x - dx),
          y: Math.floor(a.y - dy),
          width: Math.ceil(a.width + dx * 2),
          height: Math.ceil(z.y + z.height - a.y + 2 * dy),
        };
        const dims = await p.evaluate(() => [
          innerWidth,
          document.documentElement.scrollHeight,
        ]);
        assert(
          clip.x >= 0 &&
            clip.x + clip.width <= dims[0] &&
            clip.y >= 0 &&
            clip.y + clip.height <= dims[1],
        );
        const buf = await p.screenshot({
          path: dir + "/" + key + suffix + ".jpg",
          clip,
          type: "jpeg",
          quality: 88,
          animations: "disabled",
          fullPage: true,
        });
        console.log(code, key, clip.width, clip.height, buf.length);
      };
      await p.goto(ROOT + "clocks.html?lang=" + code);
      await p.waitForFunction(
        () =>
          window.visionText &&
          cPicture.dataset.file === "media/clock-s04-3.jpg",
      );
      await shot("read", "#clocks header", "#cRead .cc-grid");
      await p.locator("#cInspect").click();
      await p.locator("#cGap").click();
      await p.locator("#demo-menu #theme").click();
      await p.waitForFunction(() =>
        document.documentElement.classList.contains("day"),
      );
      await shot("gap", "#clocks header", "#cTrace");
      await p.locator("#cToRead").click();
      await p.locator("[data-case=S09]").click();
      await p.waitForFunction(
        () => cPicture.dataset.file === "media/clock-s09-3.jpg",
      );
      await p.setViewportSize({ width: 390, height: 844 });
      await shot("phone", "#clocks header", "#cRead .cc-grid", 8, 6);
      await p.locator("#demo-menu #theme").click();
      await p.setViewportSize({ width: 1456, height: 1240 });
      await p.locator("#cAI").click();
      await p.waitForFunction(
        () => window.visionText && !tBuilding.hidden && !tWork.hidden,
      );
      assert.equal(await p.locator("meta[name=edge-local]").count(), 1);
      await p.locator("#tRun").click();
      await p.waitForFunction(
        () => tCancel.hidden && tBoards.dataset.source === "browser",
        null,
        { timeout: 120000 },
      );
      await p.waitForFunction(
        () => tProgress.textContent.length > 3 && tWide.width > 320,
      );
      assert.equal(
        await p.locator("#tBoards").getAttribute("data-model"),
        "scale",
      );
      await shot("inference", "#tExample", "#tBoards", 8, 9);
      await p.setViewportSize({ width: 390, height: 844 });
      await shot("worker-phone", "#tExample", "#tBoards", 6, 6);
      await p.close();
    }
    console.log("errors", errors);
    assert.deepEqual(errors, []);
  } finally {
    await b.close();
  }
})().catch((e) => {
  console.error(e);
  process.exitCode = 1;
});
