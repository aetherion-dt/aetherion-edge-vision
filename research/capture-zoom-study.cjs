// Native screenshots of the final comparison and the browser's independent count check.
"use strict";
const { chromium } = require("playwright-core");
const fs = require("node:fs"),
  path = require("node:path");
const { createHash } = require("node:crypto");
const assert = require("node:assert/strict");
const root = new URL(process.argv[2] || "http://127.0.0.1:8787/");
assert(/^http:\/\/127\.0\.0\.1:\d+\/$/.test(root.href));
const out = path.resolve(__dirname, "../work/zoom/screens");
const results = require("../outputs/zoom-results.json");
const proposals = require("../outputs/zoom-proposals.json");
const audit = require("../zoom-counts.js");
assert.equal(results.population.references, 7260);
assert.equal(results.runs, 2);
assert(!("layoutTest" in results) && !("layoutTest" in proposals));
assert.equal(audit.audit(proposals.rows, results), 80);
const digest = (bytes) => createHash("sha256").update(bytes).digest("hex");
const official = digest(
  fs.readFileSync(require.resolve("../outputs/zoom-results.json")),
);
fs.mkdirSync(out, { recursive: true });
(async () => {
  const browser = await chromium.launch({ channel: "chrome" });
  try {
    for (const [lang, suffix] of [
      ["en", ""],
      ["ko", ".ko"],
      ["ja", ".ja"],
    ]) {
      for (const [key, pane] of [
        ["study", "parts"],
        ["narrow", "parts"],
        ["recount", "verify"],
        ["tiles", "maps"],
      ]) {
        const phone = key === "narrow",
          compact = key === "narrow" || key === "study";
        const p = await browser.newPage({
          viewport: { width: phone ? 390 : 1520, height: phone ? 2600 : 2150 },
          deviceScaleFactor: phone ? 2 : 1,
          colorScheme: compact ? "light" : "dark",
        });
        const errors = [];
        p.on("pageerror", (e) => errors.push(e.message));
        const reply = p.waitForResponse(
          (r) =>
            r.url().split("?")[0] ===
            new URL("outputs/zoom-results.json", root).href,
        );
        await p.goto(
          new URL(
            "zoom.html?lang=" + lang + "&study=1&detail=" + pane + "#zStudy",
            root,
          ).href,
        );
        await p.waitForSelector("#zStudy[data-ready=yes]");
        assert.equal(digest(await (await reply).body()), official);
        assert(!(await p.locator("body").innerText()).includes("LAYOUT TEST"));
        if (pane === "verify") {
          await p.locator("#zsAudit button").click();
          await p.waitForSelector("#zsMap");
        }
        await p.evaluate(async () => {
          await document.fonts.ready;
          await new Promise((done) =>
            requestAnimationFrame(() => requestAnimationFrame(done)),
          );
        });
        const clip = await p.evaluate(
          ({ phone, compact, pane }) => {
            const el = (q) => document.querySelector(q).getBoundingClientRect();
            const card = el("#zStudy"),
              section = el(compact ? "#zStudy" : ".zs-more");
            const top = compact ? card.top : section.top;
            const bottom = phone
              ? el(".zs-sub").bottom + 5
              : compact
                ? el(".zs-pair").bottom
                : section.bottom;
            const pad = phone ? 8 : 16;
            const y = Math.max(0, Math.floor(top + scrollY) - pad);
            const x = Math.max(0, Math.floor(card.left) - pad);
            if (document.documentElement.scrollWidth > innerWidth + 1)
              throw Error("width overflow");
            return {
              x,
              y,
              width: Math.min(innerWidth - x, Math.ceil(card.right) + pad - x),
              height: Math.ceil(bottom + scrollY + pad - y),
            };
          },
          { phone, compact, pane },
        );
        assert.deepEqual(errors, []);
        const filename = key + suffix + ".jpg";
        await p.screenshot({
          type: "jpeg",
          quality: 92,
          path: path.join(out, filename),
          fullPage: true,
          clip,
        });
        console.log(filename, clip.width, clip.height);
        await p.close();
      }
    }
  } finally {
    await browser.close();
  }
})().catch((err) => {
  console.error(err);
  process.exitCode = 1;
});
