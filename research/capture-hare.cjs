// Capture the rendered count explorer only. Never draw research footage or keypoints.
"use strict";
const { chromium } = require("playwright-core");
const { createHash } = require("node:crypto");
const path = require("node:path"),
  fs = require("node:fs");
const assert = require("node:assert/strict");
const root = new URL(process.argv[2] || "http://127.0.0.1:8787/");
assert(/^http:\/\/127\.0\.0\.1:\d+\/$/.test(root.href));
const out = path.resolve(__dirname, "../work/hare/screens");
const receipt = require("../outputs/hare-repeats.json");
const data = require("../hare-core.js").validate(
  require("../outputs/hare-results.json"),
);
assert(receipt.equal && !("layoutTest" in data));
fs.mkdirSync(out, { recursive: true });
(async () => {
  const browser = await chromium.launch({ channel: "chrome" });
  try {
    for (const [lang, suffix] of [
      ["en", ""],
      ["ko", ".ko"],
      ["ja", ".ja"],
    ]) {
      for (const view of ["paths", "phone", "coverage"]) {
        const phone = view === "phone",
          detail = view === "coverage";
        const p = await browser.newPage({
          viewport: { width: phone ? 390 : 1480, height: phone ? 1700 : 2160 },
          deviceScaleFactor: phone ? 2 : 1,
          colorScheme: detail ? "dark" : "light",
        });
        const errors = [];
        p.on("pageerror", (e) => errors.push(e.message));
        const received = p.waitForResponse(
          (r) => r.url() === new URL("outputs/hare-results.json", root).href,
        );
        await p.goto(new URL("fall-transfer.html?lang=" + lang, root).href);
        const raw = await (await received).body();
        const digest = createHash("sha256").update(raw).digest("hex");
        assert(
          receipt.cpuRuns.length === 2 &&
            receipt.cpuRuns.every((r) => r.aggregateSHA256 === digest),
        );
        await p.waitForFunction(
          (lang) =>
            document.documentElement.lang === lang &&
            document.querySelector("#hGrid button") &&
            document
              .querySelector("#demo-menu")
              ?.shadowRoot?.querySelector("#locale")?.value === lang,
          lang,
        );
        await p.evaluate(() => document.fonts.ready);
        assert.equal(await p.locator("#hGroup").inputValue(), "all");
        assert.equal(await p.locator("#hModel").inputValue(), "fall");
        assert.equal(await p.locator("#hActivity").inputValue(), "daily");
        assert(!(await p.locator("body").innerText()).includes("LAYOUT TEST"));
        assert.deepEqual(errors, []);
        const clip = await p.evaluate(
          ({ phone, detail }) => {
            const box = (s) =>
              document.querySelector(s).getBoundingClientRect();
            const col = box("#ht");
            const pad = phone ? 8 : 16;
            const y = Math.floor(box(detail ? "#hRecord" : ".hh").top) - pad;
            const bottom = Math.ceil(
              box(detail ? "#hLayers" : ".hBody").bottom,
            );
            if (
              bottom > innerHeight ||
              document.documentElement.scrollWidth > innerWidth + 1
            )
              throw Error("clipping");
            const x = Math.max(0, Math.floor(col.left) - pad);
            return {
              x,
              y,
              width: Math.min(innerWidth - x, Math.ceil(col.right) + pad - x),
              height: bottom - y + pad,
            };
          },
          { phone, detail },
        );
        const file = view + suffix + ".jpg";
        await p.screenshot({
          path: path.join(out, file),
          type: "jpeg",
          quality: 93,
          clip,
        });
        await p.close();
        console.log(file, clip.width, clip.height);
      }
    }
  } finally {
    await browser.close();
  }
})().catch((e) => {
  console.error(e);
  process.exitCode = 1;
});
