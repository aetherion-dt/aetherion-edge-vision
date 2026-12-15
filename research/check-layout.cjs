// Mobile/desktop screenshot matrix for the three main workflows plus all page entry points.
const { chromium } = require("playwright-core"),
  assert = require("node:assert/strict"),
  fs = require("node:fs"),
  path = require("node:path");
const base = process.argv[2] || "http://127.0.0.1:8787/";
const output = process.argv[3] || "work/evidence/after";
const pages = JSON.parse(fs.readFileSync("public-files.json")).filter((x) =>
  x.endsWith(".html"),
);
const core = [
  ["home", "?clip=tipper&frame=112", "#gapMap .current"],
  ["evidence", "evidence.html?frame=112", "#paint rect"],
  ["monitor", "dispatch.html?clip=tipper", "#healthCards div"],
];
fs.mkdirSync(output, { recursive: true });
(async () => {
  const browser = await chromium.launch({ channel: "chrome" });
  const result = [],
    errors = [];
  try {
    const ctx = await browser.newContext({
      locale: "en-US",
      reducedMotion: "reduce",
      serviceWorkers: "block",
    });
    const p = await ctx.newPage();
    p.setDefaultTimeout(10000);
    p.on("response", (r) => {
      if (r.status() >= 400)
        errors.push([
          new URL(p.url()).pathname,
          r.status(),
          new URL(r.url()).pathname,
        ]);
    });
    p.on("pageerror", (e) =>
      errors.push([new URL(p.url()).pathname, e.message.slice(0, 120)]),
    );
    await ctx.route("**/*", (route) => {
      const req = route.request(),
        u = new URL(req.url());
      if (["data:", "blob:"].includes(u.protocol)) return route.continue();
      if (
        u.origin !== new URL(base).origin ||
        !["GET", "HEAD"].includes(req.method())
      ) {
        errors.push([new URL(p.url()).pathname, req.method(), u.hostname]);
        return route.abort();
      }
      return route.continue();
    });
    await p.setViewportSize({ width: 1366, height: 930 });
    for (const file of pages) {
      const response = await p.goto(base + file, {
        waitUntil: "domcontentloaded",
      });
      assert.equal(response.status(), 200, file);
      if (file.startsWith("findings") || file.startsWith("fall-study")) {
        const lang = await p.getAttribute("html", "lang");
        assert.equal(
          await p.getAttribute('nav [aria-current="page"]', "href"),
          file,
        );
        assert.equal(
          await p.locator("table tbody tr").count(),
          file.startsWith("fall-study") ? 4 : 3,
        );
        const meta = JSON.parse(
          await p.textContent('script[type="application/ld+json"]'),
        );
        assert.equal(lang, meta.inLanguage);
        result.push({ file, ok: true, static: true, lang });
        continue;
      }
      await p.waitForSelector("#locale", { state: "attached" });
      await p.waitForFunction(() =>
        document
          .querySelector("#demo-menu")
          ?.shadowRoot?.querySelector('nav [aria-current="page"]'),
      );
      const active = await p
        .locator("#demo-menu nav [aria-current]")
        .getAttribute("href");
      const activeURL = new URL(active, base);
      assert.equal(
        activeURL.pathname,
        new URL(file === "index.html" ? "./" : file, base).pathname,
        file,
      );
      await p.waitForFunction(
        () =>
          window.visionText &&
          document.documentElement.lang ===
            new URL(
              document
                .querySelector("#demo-menu")
                .shadowRoot.querySelector("nav [aria-current]").href,
            ).searchParams.get("lang"),
      );
      await p.waitForTimeout(190);
      result.push({
        file,
        ok: true,
        links: await p.locator("#demo-menu nav a[aria-current]").count(),
      });
    }
    for (const [id, file, ready] of core) {
      await p.goto(base + file, { waitUntil: "domcontentloaded" });
      await p.waitForSelector(ready, { state: "attached" });
      for (const lang of ["ko", "en", "ja"]) {
        await p.selectOption("#locale", lang);
        for (const light of [true, false]) {
          if (
            (await p.evaluate(() =>
              document.documentElement.classList.contains("day"),
            )) !== light
          )
            await p.click("#theme");
          for (let width of [1440, 768, 390]) {
            await p.setViewportSize({
              width,
              height: width === 390 ? 844 : 1000,
            });
            await p.waitForTimeout(210);
            const audit = await p.evaluate(() => {
              const text = document.body.innerText;
              const issues = [
                ...document.querySelectorAll("button:not([hidden]),a,select"),
              ]
                .filter((el) => {
                  const rect = el.getBoundingClientRect();
                  return (
                    rect.width > 1 &&
                    (rect.right > innerWidth + 1 || rect.left < -1) &&
                    !el.closest(".scroll, [hidden]") &&
                    getComputedStyle(el).visibility !== "hidden"
                  );
                })
                .map((el) => el.id || el.textContent.trim().slice(0, 24));
              return {
                overflow: document.documentElement.scrollWidth - innerWidth,
                issues,
                lang: document.documentElement.lang,
                hangul: text.match(/[가-힣][가-힣 ]{1,25}/g)?.slice(0, 3) || [],
              };
            });
            const fileName =
              id +
              "-" +
              lang +
              "-" +
              (light ? "light" : "dark") +
              "-" +
              width +
              ".jpg";
            result.push({ id, width, light, lang, fileName, audit });
            await p.screenshot({
              path: path.join(output, fileName),
              quality: 83,
              animations: "disabled",
            });
          }
        }
      }
    }
    const bad = result.filter(
      (r) =>
        r.audit &&
        (r.audit.overflow > 1 ||
          r.audit.issues.length ||
          r.audit.lang !== r.lang ||
          (r.lang !== "ko" && r.audit.hangul.length)),
    );
    console.log(
      pages.length +
        " pages, " +
        (result.length - pages.length) +
        " responsive checks, " +
        bad.length +
        " issues, " +
        errors.length +
        " exceptions",
    );
    if (bad.length) console.log(bad.slice(0, 3));
    assert.deepEqual(errors, []);
    assert.equal(bad.length, 0);
  } finally {
    fs.writeFileSync(
      path.join(output, "audit.json"),
      JSON.stringify({ result, errors }, null, 2) + "\n",
    );
    await browser.close();
  }
})().catch((e) => {
  console.error(e);
  process.exitCode = 1;
});
