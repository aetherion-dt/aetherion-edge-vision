// Print exactly the local reader pages. Keep canonical links in every PDF.
// Run after python3 research/render_fall_brief.py with Chrome and playwright-core.
const assert = require("node:assert/strict");
const fs = require("node:fs");
const path = require("node:path");
const { pathToFileURL } = require("node:url");
const { chromium } = require("playwright-core");
const root = path.join(__dirname, ".."),
  out = path.join(root, "docs", "research");
const link = (f) => pathToFileURL(path.join(root, f)).href;
(async () => {
  fs.mkdirSync(out, { recursive: true });
  const browser = await chromium.launch({
    channel: "chrome",
    args: ["--disable-gpu"],
  });
  try {
    for (const [lang, suffix] of [
      ["en", ""],
      ["ko", ".ko"],
      ["ja", ".ja"],
    ]) {
      const url = link("fall-study" + suffix + ".html"),
        file = path.join(out, "Fall-Study-" + lang.toUpperCase());
      const p = await browser.newPage({
        locale: lang,
        colorScheme: "light",
        viewport: { width: 1200, height: 630 },
        deviceScaleFactor: 1,
        serviceWorkers: "block",
      });
      const blocked = [];
      await p.route("**/*", (r) => {
        const u = r.request().url();
        if ([url, link("fall-study.css")].includes(u)) return r.continue();
        blocked.push(u);
        return r.abort();
      });
      await p.goto(url);
      await p.emulateMedia({ media: "print" });
      await p.evaluate(async () => {
        const origin = document.querySelector('link[rel="canonical"]').href;
        for (const a of document.querySelectorAll("a[href]")) {
          const target = new URL(a.getAttribute("href"), origin);
          if (target.protocol !== "https:")
            throw Error("Expected an HTTPS reference");
          a.href = target.href;
        }
        await document.fonts.ready;
      });
      assert.equal(await p.getAttribute("html", "lang"), lang);
      assert.equal(await p.locator("article").count(), 2);
      const pdf = await p.pdf({
        path: file + ".pdf",
        format: "A4",
        printBackground: true,
        preferCSSPageSize: true,
        tagged: true,
        outline: true,
      });
      assert.equal(
        pdf.toString("latin1").match(/\/Type\s*\/Page\b/g).length,
        2,
        "Unexpected page count",
      );
      await p.emulateMedia({ media: "screen" });
      // The share card uses the actual title, labels and computed values from page one.
      await p.evaluate(() => {
        const sheet = document.querySelector(".sheet");
        const brand = sheet.querySelector("header .name");
        const by = document.querySelector(".overline");
        const title = sheet.querySelector("h1");
        const info = sheet.querySelector(".hero");
        const host = document.createElement("span");
        host.textContent = "atrn.ai";
        by.querySelector("time").replaceWith(host);
        const header = document.createElement("header");
        header.append(brand, by);
        const card = document.createElement("article");
        card.append(header, title, info);
        document.body.replaceChildren(card);
      });
      await p.addStyleTag({
        content:
          "body{background:#0c2034;color:#f2f8ff;margin:0}article{width:1200px;height:630px;padding:48px 62px;display:grid;grid-template-rows:auto 1fr auto}" +
          "header{margin:0;padding-bottom:26px;border-color:#39546b}header .name{display:flex;visibility:visible;font-size:28px;color:white}header{justify-content:space-between}header .name span{border-color:#6de7ce}header .name span:after{background:#6de7ce}" +
          ".overline{color:#6de7ce;font-size:19px;gap:22px}.overline span{padding-left:22px;border-left:1px solid #638196;color:#f5fbff}h1{font-size:64px;align-self:center;max-width:1050px;margin:0;line-height:1.16}" +
          ".hero{padding:32px 36px;gap:34px;margin:0;border:1px solid #43637c;background:#123047}.caption{max-width:520px}.caption strong{font-size:27px}.caption span{font-size:19px}" +
          ".score{gap:32px}.score div{min-width:172px;gap:13px}.score div+div{padding-left:30px}.score span{font-size:21px}.score b{font-size:76px}",
      });
      const layout = await p.evaluate(async () => {
        await document.fonts.ready;
        const [a, b, c] = [...document.querySelector("article").children].map(
          (n) => n.getBoundingClientRect(),
        );
        return [
          document.body.scrollWidth,
          document.body.scrollHeight,
          b.top - a.bottom,
          c.top - b.bottom,
        ];
      });
      assert(
        layout[0] === 1200 &&
          layout[1] === 630 &&
          layout[2] >= 12 &&
          layout[3] >= 12,
        layout,
      );
      await p.screenshot({ path: file + ".png" });
      assert.deepEqual(blocked, []);
      console.log(lang, "2 pages,", pdf.length, "bytes, card", layout);
      await p.close();
    }
  } finally {
    await browser.close();
  }
})().catch((e) => {
  console.error(e);
  process.exitCode = 1;
});
