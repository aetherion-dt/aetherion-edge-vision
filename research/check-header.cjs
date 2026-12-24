// Every page starts the same way: one tab icon, one name for the project, one way
// back to the demo list, equal margins and controls large enough to touch. Opens public
// pages only. No camera, file picker or model download.
"use strict";
const assert = require("node:assert/strict");
const pw = require("playwright-core");
const base = new URL(process.argv[2] || "http://127.0.0.1:8787/");
assert.match(base.href, /^http:\/\/127\.0\.0\.1:\d+\/$/);
const webkit = process.env.ENGINE === "webkit";
const pages = [
  ...new Set(
    require("../public-files.json").filter(
      (file) => /^[a-z-]+\.html$/.test(file) && !/^(findings|fall-study)\./.test(file),
    ),
  ),
];
// Demos that open on another page's address, such as browser.html?study=torso.
global.window = {};
require("../explore-tasks.js");
const demos = window.demoTasks.map(({ to }) => to).filter((to) => to.includes("?"));
const project = {
  en: "← Aetherion Open Source",
  ko: "← 에테리온 오픈소스",
  ja: "← エテリオンのオープンソース",
};
const icons = ["favicon.ico", "favicon.svg", "apple-touch-icon.png"];
const label = { en: "Explore demos", ko: "데모 찾기", ja: "デモを探す" };
const views = [
  [320, 640, "en"],
  [390, 844, "ko"],
  [820, 1180, "ja"],
  [1440, 900, "en"],
];

(async () => {
  const b = await (webkit
    ? pw.webkit.launch()
    : pw.chromium.launch({ channel: "chrome" }));
  const errors = [],
    empty = new Set();
  let looked = 0;
  for (const file of icons) assert((await fetch(new URL(file, base))).ok, file);
  try {
    await Promise.all(
      [views.slice(0, 2), views.slice(2)].map(async (half) => {
        const p = await b.newPage({
          reducedMotion: "reduce",
          serviceWorkers: "block",
        });
        p.setDefaultTimeout(17000);
        p.on("pageerror", (e) => errors.push([p.url(), e.message]));
        await p.route(/\.(onnx|mp4|webm)(\?|$)/, (r) => r.abort());
        for (const [width, height, lang] of half) {
          await p.setViewportSize({ width, height });
          let margin;
          for (const to of [...pages, ...(width === 390 || width === 1440 ? demos : [])]) {
            const url = new URL(to, base),
              file = url.pathname.slice(1) || "index.html",
              at = to + " " + width + " " + lang;
            url.searchParams.set("lang", lang);
            await p.goto(url.href, { waitUntil: "domcontentloaded" });
            await p.waitForFunction(
              (lang) =>
                window.visionText &&
                document.documentElement.lang === lang &&
                document.querySelector("#demo-menu")?.shadowRoot.querySelector("#labs")
                  ?.textContent,
              lang,
            );
            // Demos are built after their data arrives. A few wait for the video,
            // which is not loaded here, and show nothing below the header.
            const start = await p
              .waitForFunction(
                () => {
                  const from = document.querySelector("#demo-menu").getBoundingClientRect().left;
                  const seen = [...document.querySelectorAll("body > :not(#demo-menu) *")]
                    .filter(
                      (n) =>
                        n.offsetWidth > 200 &&
                        n.offsetHeight > 30 &&
                        getComputedStyle(n).position !== "fixed",
                    )
                    .map((n) => n.getBoundingClientRect().left - from);
                  return seen.length && { edge: Math.round(Math.min(...seen)) };
                },
                undefined,
                { timeout: 3000 },
              )
              .then((v) => v.jsonValue())
              .catch(() => empty.add(file) && undefined);
            const got = await p.evaluate(() => {
              const area = document.querySelector("#demo-menu"),
                top = area.shadowRoot.querySelector(".top"),
                box = area.getBoundingClientRect(),
                nav = area.shadowRoot.querySelector("nav").getBoundingClientRect(),
                shown = (n) => n.getClientRects().length > 0;
              const back = top.querySelector(".discover"),
                hub = top.querySelector("#labs");
              return {
                hub: [hub.textContent, hub.href],
                parent: top.querySelector("#parent")?.getAttribute("href"),
                back: back && [back.textContent.trim(), back.pathname.split("/").pop()],
                icons: [...document.querySelectorAll("link[rel~=icon],link[rel=apple-touch-icon]")].map(
                  (n) => n.getAttribute("href"),
                ),
                text: top.innerText + " " + document.title,
                left: Math.round(box.left - Math.max(0, nav.right)),
                right: Math.round(document.documentElement.clientWidth - box.right),
                height: top.offsetHeight,
                targets: [...top.querySelectorAll("button,select,.discover")]
                  .filter(shown)
                  .map((n) => {
                    const r = n.getBoundingClientRect();
                    return [n.id || n.className, r.width, r.height, r.left, r.right];
                  }),
                // The content below lines up with the header.
                main: [...document.querySelectorAll("body > main")].filter(shown).map((n) => {
                  const r = n.getBoundingClientRect();
                  return [Math.round(r.left - box.left), Math.round(box.right - r.right)];
                }),
                spill: document.documentElement.scrollWidth - innerWidth,
              };
            });
            assert.deepEqual(got.hub, [project[lang], "https://labs.atrn.ai/"], at);
            assert.deepEqual(got.icons, icons, at);
            assert.doesNotMatch(got.text, /\bLabs\b/, at);
            if (file === "explore.html") assert.equal(got.back, null, at);
            else assert.deepEqual(got.back, [label[lang], "explore.html"], at);
            if (file === "index.html") assert.equal(got.parent, undefined, at);
            else assert.equal(got.parent, "./?lang=" + lang, at);
            assert.equal(got.left, got.right, at);
            margin ??= got.left;
            assert.equal(got.left, margin, at);
            assert(margin >= 14, at);
            for (const [left, right] of got.main)
              assert(Math.abs(left) <= 1 && Math.abs(right) <= 1, at + " " + JSON.stringify(got.main));
            // Nothing adds a second margin of its own.
            if (start) assert(start.edge <= 1, at + " starts " + start.edge + " px inside the header");
            const limit = { 320: 130, 390: 116, 820: 84, 1440: 64 }[width];
            assert(got.height <= limit, at + " header " + got.height);
            for (const [name, w, h, left, right] of got.targets)
              assert(
                w >= 40 && h >= 40 && left >= 0 && right <= width,
                at + " " + JSON.stringify([name, w, h, left, right]),
              );
            assert(got.spill <= 0, at + " " + got.spill);
            looked++;
          }
        }
        await p.close();
      }),
    );
    assert.deepEqual(errors, []);
    assert(empty.size <= 3, [...empty].join());
    console.log(JSON.stringify({ browser: b.version(), pages: pages.length, looked, empty: [...empty] }));
  } finally {
    await b.close();
  }
})().catch((e) => {
  console.error(e);
  process.exitCode = 1;
});
