// Film and charts come from the demo. Use the verified local "plume" profile.
"use strict";
const fs = require("node:fs");
const path = require("node:path");
const assert = require("node:assert/strict");
const pw = require("playwright-core");
const site = new URL(process.argv[2] || "http://127.0.0.1:8787/");
assert(/^http:\/\/127\.0\.0\.1:\d+\/$/.test(site.href));
async function main() {
  const out = path.resolve(__dirname, "../work/indoor/captures");
  fs.mkdirSync(out, { recursive: true, mode: 0o700 });
  assert.equal(fs.realpathSync(out), out);
  const browser = await pw.chromium.launch({ channel: "chrome" });
  const errors = [];
  try {
    for (const lang of ["ko", "en", "ja"]) {
      const p = await browser.newPage({
        viewport: { width: 1550, height: 4350 },
        colorScheme: "light",
        deviceScaleFactor: 1.5,
        reducedMotion: "reduce",
        serviceWorkers: "block",
      });
      p.on("pageerror", (e) => errors.push(e.message));
      p.on("request", (r) => {
        const url = new URL(r.url());
        if (
          !["blob:", "data:"].includes(url.protocol) &&
          (url.origin !== site.origin || r.method() !== "GET")
        )
          errors.push("Unexpected network request");
      });
      await p.goto(
        new URL("plume.html?view=indoor&take=R22&frame=275&lang=" + lang, site)
          .href,
      );
      await p.waitForSelector("#inQuickRun:not(:disabled)");
      assert.equal(await p.locator("meta[name=edge-local]").count(), 1);
      async function snap(name, id) {
        const file = name + (lang === "en" ? "" : "." + lang) + ".jpg";
        await p.mouse.move(1, 1);
        await p.evaluate(async () => {
          await document.fonts.ready;
          await Promise.all(
            [...document.querySelectorAll("#inClips img")].map((i) =>
              i.decode(),
            ),
          );
          document.activeElement.blur();
          window.scrollTo({ top: 0, behavior: "instant" });
          await new Promise((resolve) =>
            requestAnimationFrame(() => requestAnimationFrame(resolve)),
          );
        });
        const box = await p.locator(id).boundingBox();
        const pad = name === "phone" ? 8 : 14;
        const x = Math.floor(box.x) - pad,
          y = Math.floor(box.y) - pad;
        const width = Math.ceil(box.x + box.width) - x + pad,
          height = Math.ceil(box.y + box.height) - y + pad;
        assert(
          x >= 0 &&
            y >= 0 &&
            width > 320 &&
            x + width <= p.viewportSize().width &&
            y + height <= p.viewportSize().height,
        );
        await p.screenshot({
          type: "jpeg",
          path: path.join(out, file),
          quality: 92,
          clip: { x, y, width, height },
          animations: "disabled",
        });
        console.log(file, width, height);
      }
      async function run(id, frame) {
        await p.waitForSelector("#inQuickRun:not(:disabled)");
        assert.match(await p.textContent("#inSceneTitle"), new RegExp(id));
        assert.equal(await p.inputValue("#inFilmTime"), String(frame));
        await p.selectOption("#inEngine", "cpu");
        await p.click("#inQuickRun");
        await p.waitForSelector("#inResults strong", { timeout: 125000 });
        const a = await p.locator("#inResults strong").allTextContents();
        assert.equal(a.length, 4);
        assert(a.some((v) => +v >= 0.25));
        console.log(lang, id, frame, a.join(" "));
      }
      await run("R22", 275);
      await p.click("#inMagnify");
      await snap("replay", "#inReplay");
      await p.click('#inPresets [data-fit="C"]');
      await p.click('#inTable button[data-win="lower"]');
      await snap("pairs", "#inCompare");
      await p.click("#demo-menu #theme");
      await p.click("#inGap");
      assert(await p.isVisible("#inWarn"));
      await snap("gap", "#inExplore");
      await p.click("#demo-menu #theme");
      await p.setViewportSize({ width: 406, height: 2300 });
      await p.click('#inClips [data-take="2"]');
      await p.waitForSelector("#inQuickRun:not(:disabled)");
      await p.selectOption("#inModels", "1");
      await run("R15", 175);
      await p.click("#inMagnify");
      await snap("phone", "#inVideoCard");
      await p.close();
    }
    assert.deepEqual(errors, []);
    console.log("Chrome", browser.version(), "WASM, 12 captures");
  } finally {
    await browser.close();
  }
}
main().catch((e) => {
  console.error(e);
  process.exitCode = 1;
});
