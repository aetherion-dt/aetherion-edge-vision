// Capture the Field desk pictures used in the README and the guides. Reads
// public pages only. Run from a checkout with quickstart.py on this machine.
// JPEG files go to work/watch-captures.
"use strict";
const assert = require("node:assert/strict");
const fs = require("node:fs");
const path = require("node:path");
const { chromium } = require("playwright-core");
const root = new URL(process.argv[2] || "http://127.0.0.1:8787/");
assert.match(root.href, /^http:\/\/127\.0\.0\.1:\d+\/$/);
const target = path.resolve(process.argv[3] || path.join(__dirname, "..", "work", "watch-captures"));
fs.mkdirSync(target, { recursive: true, mode: 0o700 });
const runs = Object.values(require("../outputs/watch-device.json").runs);

(async () => {
  const b = await chromium.launch({ channel: "chrome" });
  const errors = [];
  try {
    for (const lang of ["en", "ko", "ja"]) {
      const open = async (theme, width, height) => {
        const p = await b.newPage({
          viewport: { width, height },
          locale: "en-US",
          reducedMotion: "reduce",
          colorScheme: theme,
          serviceWorkers: "block",
        });
        p.on("pageerror", (e) => errors.push(e.message));
        await p.goto(new URL("watch.html?lang=" + lang, root).href);
        await p.waitForSelector("#device", { state: "attached" });
        await p.waitForSelector("#paths", { state: "attached" });
        await p.waitForFunction(() => document.querySelector("video").readyState > 2);
        await p.evaluate(() => document.fonts.ready);
        await p.waitForTimeout(500);
        return p;
      };
      const save = (area, name, clip) =>
        area.screenshot({
          path: path.join(target, name + (lang === "en" ? "" : "." + lang) + ".jpg"),
          type: "jpeg",
          quality: 88,
          clip,
        });
      // The whole page at the moment described next to the picture.
      let p = await open("dark", 1536, 998);
      assert.deepEqual(await p.locator("#layers b").allTextContents(), ["2", "4"]);
      await save(p, "watch");
      await p.close();
      // Every fifth frame is skipped and motion prediction joins the paths.
      p = await open("light", 1382, 1000);
      await p.click("#paths summary");
      await p.click("#drop");
      await p.mouse.move(0, 0);
      await save(p.locator("#paths"), "watch-study");
      await p.close();
      // A second machine's measurement next to the reference.
      p = await open("dark", 1382, 1000);
      await p.click("#device summary");
      await p.locator("#device .controls button").nth(1).click();
      await p.locator("#device .controls button").nth(3).click();
      await p.locator("#device input[type=file]").setInputFiles({
        name: "device-benchmark.json",
        mimeType: "application/json",
        buffer: Buffer.from(JSON.stringify(runs[0])),
      });
      await p.waitForFunction(() => document.querySelectorAll("#device strong").length === 2);
      await p.mouse.move(0, 0);
      await save(p.locator("#device"), "watch-bench");
      await p.close();
    }
    assert.deepEqual(errors, []);
    console.log("Saved " + fs.readdirSync(target).length + " pictures in " + path.basename(target));
  } finally {
    await b.close();
  }
})().catch((e) => {
  console.error(e);
  process.exitCode = 1;
});
