// Build the localized research PDFs and social previews from the reviewable
// HTML and the fixed score policies. Run after python3 research/render_findings.py.
// Requires Chrome and playwright-core. Network and media requests are disabled.
const { chromium } = require("playwright-core");
const { pathToFileURL } = require("node:url");
const fs = require("node:fs");
const path = require("node:path");
const assert = require("node:assert/strict");

const root = path.resolve(__dirname, "..");
const out = path.join(root, "docs", "research");
const variants = require("../outputs/detector-stress.json");
const totals = (key) =>
  variants.summary
    .find((s) => s.key === key)
    .cells.slice(0, 2)
    .map((v) => v.counts[2]);
const original = totals("original");
const jpeg = totals("jpeg");
const policies = variants.policies.slice(0, 2);
const labels = {
  en: [
    "Original photos",
    "JPEG quality 30",
    "Correct detections out of 697 small person boxes",
    "300 COCO images",
  ],
  ko: [
    "원본 사진",
    "JPEG 품질 30",
    "작게 찍힌 사람의 기준 상자 697개 중 검출한 수",
    "COCO 사진 300장",
  ],
  ja: [
    "元の写真",
    "JPEG 品質30",
    "小さく写る人物の正解枠697件のうち、検出できた件数",
    "COCOの写真300枚",
  ],
};

async function cover(page, lang, title, filename) {
  const [left, right, caption, sample] = labels[lang];
  const data = [original, jpeg]
    .map(
      (counts, i) =>
        '<div class="sample"><h2>' +
        [left, right][i] +
        "</h2>" +
        counts
          .map(
            (v, j) =>
              '<div class="number"><span>' +
              policies[j][0] +
              "　" +
              policies[j][1].toFixed(2) +
              '</span><div class="bar"><i style="width:' +
              (100 * v) / variants.truth[1] +
              '%"></i></div><strong>' +
              v +
              "</strong></div>",
          )
          .join("") +
        "</div>",
    )
    .join("");
  await page.emulateMedia({ media: "screen" });
  await page.setViewportSize({ width: 1200, height: 630 });
  await page.setContent(
    '<!doctype html><html lang="' +
      lang +
      '"><meta charset="utf-8"><style>' +
      "body{background:#0b1c31;color:#f5fbff;font:500 22px/1.3 system-ui,sans-serif;margin:0;padding:50px 56px;letter-spacing:-.015em}" +
      "header,footer{display:flex;align-items:center;justify-content:space-between}header{color:#68eed3;font-weight:680;letter-spacing:.02em}header b{font-size:26px;letter-spacing:-.03em;color:white}" +
      "h1{font-size:53px;letter-spacing:-.04em;line-height:1.14;margin:34px 0;min-height:122px;text-wrap:balance;display:flex;align-items:center}html:lang(ko) h1{word-break:keep-all}" +
      "main{display:grid;grid-template-columns:1fr 1fr;gap:20px}" +
      ".sample{border:1px solid #34516e;background:#122d47;padding:23px 27px 27px;border-radius:18px}h2{font-size:26px;margin:0 0 14px}" +
      ".number{display:grid;align-items:center;grid-template-columns:220px 1fr 61px;gap:12px;color:#6ef0d8;margin-top:10px;font-variant-numeric:tabular-nums}" +
      ".number+.number{color:#ffc476}.bar{background:#29435e;height:13px;border-radius:3px;overflow:hidden}i{height:100%;display:block;background:currentColor}" +
      "strong{font-size:31px;text-align:right}footer{margin-top:32px;color:#c5d6e8;font-size:20px}" +
      "</style><body><header><b>Aetherion　/　Edge Vision</b><span>" +
      sample +
      "</span></header><h1></h1>" +
      "<main>" +
      data +
      "</main><footer><span>" +
      caption +
      "</span><b>atrn.ai</b></footer></body></html>",
  );
  await page.locator("h1").evaluate((el, text) => {
    el.textContent = text;
  }, title);
  const layout = await page.evaluate(async () => {
    await document.fonts.ready;
    return {
      width: document.documentElement.scrollWidth,
      bottom: document.querySelector("footer").getBoundingClientRect().bottom,
    };
  });
  assert.equal(layout.width, 1200);
  assert.ok(layout.bottom <= 610, "Preview is too tall");
  await page.screenshot({ path: filename });
}

(async () => {
  fs.mkdirSync(out, { recursive: true });
  const browser = await chromium.launch({ channel: "chrome" });
  try {
    for (const lang of ["en", "ko", "ja"]) {
      const base = "Edge-Vision-Study-" + lang.toUpperCase();
      const input = "findings" + (lang === "en" ? "" : "." + lang) + ".html";
      const page = await browser.newPage({
        colorScheme: "light",
        locale: lang,
        deviceScaleFactor: 1,
      });
      const allowed = [input, "findings.css"].map(
        (f) => pathToFileURL(path.join(root, f)).href,
      );
      const blocked = [];
      await page.route("**/*", (route) => {
        if (allowed.includes(route.request().url())) return route.continue();
        blocked.push(route.request().url());
        return route.abort();
      });
      await page.goto(allowed[0]);
      await page.emulateMedia({ media: "print" });
      await page.evaluate(async () => {
        const canonical = document.querySelector('link[rel="canonical"]').href;
        const brand = document.querySelector(".brand");
        brand.textContent = "Aetherion Edge Vision";
        brand.href = canonical;
        for (const a of document.querySelectorAll("a[href]")) {
          const destination = new URL(a.getAttribute("href"), canonical);
          if (destination.protocol !== "https:")
            throw new Error("Expected a public link");
          a.href = destination.href;
        }
        await document.fonts.ready;
      });
      assert.equal(await page.getAttribute("html", "lang"), lang);
      const title = await page.innerText("h1");
      await page.pdf({
        path: path.join(out, base + ".pdf"),
        format: "A4",
        tagged: true,
        outline: true,
        preferCSSPageSize: true,
        printBackground: true,
      });
      await cover(page, lang, title, path.join(out, base + ".png"));
      assert.deepEqual(blocked, []);
      await page.close();
      console.log(base);
    }
  } finally {
    await browser.close();
  }
})().catch((e) => {
  console.error(e);
  process.exitCode = 1;
});
