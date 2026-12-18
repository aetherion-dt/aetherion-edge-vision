// Capture the verified comparison, selected moment, fold table and a real WASM run.
// Use the local offline zoom profile. No file inputs or camera permissions.
"use strict";
const pw = require("playwright-core"),
  fs = require("node:fs"),
  path = require("node:path"),
  hash = require("node:crypto"),
  assert = require("node:assert/strict");
const root = new URL(process.argv[2] || "http://127.0.0.1:8787/");
assert(/^http:\/\/127\.0\.0\.1:\d+\/$/.test(root.href));
const home = path.resolve(__dirname, ".."),
  out = path.join(home, "work/selector/screens");
const p = "outputs/zoom-selector.json";
const bytes = fs.readFileSync(path.join(home, p));
const sha = (b) => hash.createHash("sha256").update(b).digest("hex");
const summary = JSON.parse(bytes);
assert(!("layoutTest" in summary));
assert.deepEqual(summary.models[0].overall.refs, [2872, 1998, 2390]);
assert.equal(
  sha(fs.readFileSync(path.join(home, "outputs/zoom-weights.json"))),
  summary.weightsSHA256,
);
fs.mkdirSync(out, { recursive: true });
async function snapshot(page, first, last, name) {
  await page.evaluate(async () => {
    await document.fonts.ready;
    await new Promise((done) =>
      requestAnimationFrame(() => requestAnimationFrame(done)),
    );
  });
  const clip = await page.evaluate(
    ([a, b]) => {
      const start = document.querySelector(a).getBoundingClientRect();
      const end = document.querySelector(b).getBoundingClientRect();
      if (innerWidth < document.documentElement.scrollWidth - 1)
        throw Error("Overflow");
      const margin = innerWidth < 600 ? 9 : 16;
      const x = Math.max(0, Math.floor(start.left) - margin),
        right = Math.min(innerWidth, Math.ceil(start.right) + margin);
      const y = Math.max(0, Math.floor(start.top + scrollY) - margin);
      return {
        x,
        y,
        width: right - x,
        height: Math.ceil(end.bottom + scrollY + margin - y),
      };
    },
    [first, last],
  );
  assert(!(await page.innerText("body")).includes("LAYOUT TEST"));
  const file = path.join(out, name + ".jpg");
  await page.screenshot({
    path: file,
    type: "jpeg",
    quality: 92,
    fullPage: true,
    clip,
  });
  console.log(path.basename(file), clip.width, clip.height);
}
async function main() {
  const browser = await pw.chromium.launch({ channel: "chrome" });
  const cases = [];
  try {
    for (const lang of ["en", "ko", "ja"]) {
      const suffix = lang === "en" ? "" : "." + lang;
      for (const key of ["compare", "folds", "mobile", "run"]) {
        const phone = key === "mobile";
        const page = await browser.newPage({
          viewport: { width: phone ? 390 : 1500, height: phone ? 1800 : 1780 },
          deviceScaleFactor: phone ? 2 : 1,
          colorScheme: key === "folds" || phone ? "dark" : "light",
          reducedMotion: "reduce",
        });
        const issues = [];
        page.setDefaultTimeout(60000);
        page.on("pageerror", (e) => issues.push(e.message));
        page.on("request", (r) => {
          const u = new URL(r.url());
          if (
            !["blob:", "data:"].includes(u.protocol) &&
            (u.origin !== root.origin || r.method() !== "GET")
          )
            issues.push(u.pathname);
        });
        if (key === "run") {
          await page.goto(
            new URL(
              "zoom.html?lang=" + lang + "&policy=learned&model=1&refs=1",
              root,
            ).href,
          );
          await page.waitForSelector("#zScores b");
          await page.waitForFunction(
            (k) => document.documentElement.lang === k,
            lang,
          );
          await page.selectOption("#zDevice", "wasm");
          const before = await page.locator("#zRank .chosen").innerText();
          await page.click("#zRun");
          await page.waitForSelector("#zStatus[data-live]");
          assert.match(await page.innerText("#zRuntime"), /WASM/);
          assert.equal(await page.innerText("#zRank .chosen"), before);
          cases.push({
            key,
            lang,
            chosen: before,
            whole: await page.innerText("#zBase"),
            extra: await page.innerText("#zNext"),
          });
          await snapshot(page, "#zApp", "#zSelection", key + suffix);
        } else {
          const received = page.waitForResponse(
            (r) => r.url() === new URL(p, root).href,
          );
          await page.goto(new URL("selector.html?lang=" + lang, root).href);
          assert.equal(sha(await (await received).body()), sha(bytes));
          await page.waitForSelector("#slStudy[data-ready=yes]");
          await page.waitForFunction(
            (k) => document.documentElement.lang === k,
            lang,
          );
          const first =
            key === "compare"
              ? "#slLead"
              : key === "folds"
                ? "#slFootprint"
                : "#slStudy";
          const last =
            key === "compare"
              ? "#slStudy"
              : key === "folds"
                ? "#slBench"
                : "#slPlot";
          const record = await page.evaluate(() => ({
            keyed: document.getElementById("slLinkMap").getAttribute("href"),
            net: document.querySelector("#slNet b").innerText,
          }));
          assert.equal(
            Number(record.net.replace("−", "-").replaceAll(",", "")),
            (summary.models[0].overall.outcomes.full[0] -
              summary.models[0].overall.outcomes.residual[0]) /
              15,
          );
          cases.push({ key, lang, ...record });
          await snapshot(page, first, last, key + suffix);
        }
        assert.deepEqual(issues, []);
        await page.close();
      }
    }
  } finally {
    await browser.close();
  }
  fs.writeFileSync(
    path.join(out, "evidence.json"),
    JSON.stringify({ results: sha(bytes), cases }, null, 2),
  );
}
main().catch((err) => {
  console.error(err);
  process.exitCode = 1;
});
