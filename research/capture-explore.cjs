// Capture public previews and filters in Chrome. Never selects a file or opens
// a camera. Run from a checkout with quickstart.py on the loopback interface.
"use strict";
const assert = require("node:assert/strict");
const fs = require("node:fs");
const path = require("node:path");
const { chromium } = require("playwright-core");
const root = new URL(process.argv[2] || "http://127.0.0.1:8787/");
assert.match(root.href, /^http:\/\/127\.0\.0\.1:\d+\/$/);
const work = path.resolve(__dirname, "..", "work");
fs.mkdirSync(work, { recursive: true, mode: 0o700 });
assert.equal(fs.realpathSync(work), work);
const target = path.join(work, "explore-captures");
fs.mkdirSync(target, { mode: 0o700 });
(async () => {
  const b = await chromium.launch({ channel: "chrome" });
  const errors = [];
  try {
    for (const language of ["en", "ko", "ja"])
      for (const [name, width, theme, suffix, anchor] of [
        ["gallery", 1480, "light", "", "#xGrid .xShowcase"],
        ["phone", 390, "light", "", "#xTopics"],
        [
          "camera",
          1240,
          "dark",
          "&input=camera&mode=run",
          "#xGrid .xRow:nth-child(6)",
        ],
      ]) {
        const p = await b.newPage({
          viewport: { width, height: 1640 },
          locale: "en-US",
          reducedMotion: "reduce",
          colorScheme: theme,
          serviceWorkers: "block",
        });
        p.on("pageerror", (e) => errors.push(e.message));
        p.on("response", (r) => {
          if (r.status() >= 400) errors.push([r.status(), r.url()]);
        });
        await p.route("**/*", (r) => {
          const req = r.request(),
            u = new URL(req.url());
          if (
            u.origin === root.origin &&
            req.method() === "GET" &&
            !/\.(mp4|onnx|wasm)$/.test(u.pathname)
          )
            return r.continue();
          errors.push(u.pathname);
          return r.abort();
        });
        await p.goto(
          new URL("explore.html?lang=" + language + suffix, root).href,
        );
        await p.waitForSelector(anchor);
        await p.waitForFunction(async (l) => {
          await document.fonts.ready;
          return (
            window.visionText &&
            document.documentElement.lang === l &&
            Array.from(
              document.images,
              (i) => i.complete && i.naturalWidth,
            ).every(Boolean)
          );
        }, language);
        const view = await p.evaluate(
          ({ anchor, theme }) => {
            const card = document.querySelector(anchor),
              rect = card.getBoundingClientRect();
            if (
              document.documentElement.classList.contains("day") !==
                (theme === "light") ||
              document.documentElement.scrollWidth > innerWidth ||
              document.querySelector(".xMissing")
            )
              throw Error("Incomplete capture");
            return { width: innerWidth, height: Math.ceil(rect.bottom) + 7 };
          },
          { anchor, theme },
        );
        await p.setViewportSize(view);
        await p.evaluate(() => new Promise((done) =>
          requestAnimationFrame(() => requestAnimationFrame(() => done())),
        ));
        const file = name + (language === "en" ? "" : "." + language) + ".jpg";
        await p.screenshot({
          type: "jpeg",
          quality: 93,
          path: path.join(target, file),
          animations: "disabled",
        });
        console.log(file, view.width, view.height);
        await p.close();
      }
    assert.deepEqual(errors, []);
  } finally {
    await b.close();
  }
})().catch((e) => {
  console.error(e);
  process.exitCode = 1;
});
