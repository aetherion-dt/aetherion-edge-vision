// Capture the real, allowlisted web app in Chrome. No browser request outside
// the local origin, no modified responses, no camera and no model download.
const { chromium } = require("playwright-core");
const fs = require("node:fs");
const assert = require("node:assert/strict");
const base = new URL(process.argv[2] || "http://127.0.0.1:8787/");
assert.equal(base.hostname, "127.0.0.1");
const out = "docs/images/cadence";
const targets = process.argv.slice(3);
const shots = {
  alerts: [
    "inputs.html?view=alerts&method=trend&iou=0.3",
    "#alertDetail .alGrid:first-of-type",
    false,
    true,
  ],
  actions: [
    "inputs.html?view=actions&dataset=cauca&method=trend",
    "#actionDetail",
    true,
    true,
  ],
  scale: [
    "inputs.html?view=scale&width=640&limit=8&object=helmet",
    ".sensitivity",
    true,
    true,
  ],
  video: [
    "inputs.html?view=video&clip=works&tick=40&net=scale35&pair=direct-shipped",
    "#comparison[data-frame=ready]",
    false,
    false,
  ],
  timing: [
    "timing.html?layout=four&provider=WASM&repeat=1",
    ".comparison",
    false,
    true,
  ],
  sustained: [
    "timing.html?provider=WASM&repeat=1&metric=coverage&minute=11",
    "#long",
    true,
    false,
  ],
  swap: ["timing.html?provider=WebGPU&repeat=1", "#swap", false, false],
};
(async () => {
  const b = await chromium.launch({ channel: "chrome" });
  try {
    const p = await b.newPage({
      locale: "en-US",
      viewport: { width: 1490, height: 1200 },
      deviceScaleFactor: 1,
      reducedMotion: "reduce",
      serviceWorkers: "block",
    });
    const errors = [];
    p.setDefaultTimeout(12000);
    p.on("pageerror", (e) => errors.push(e.message));
    p.on("response", (r) => {
      if (r.status() >= 400) errors.push(r.url());
    });
    await p.context().route("**/*", (r) => {
      const u = new URL(r.request().url());
      if (
        u.origin !== base.origin ||
        !["GET", "HEAD"].includes(r.request().method()) ||
        /\.(onnx|wasm)$/.test(u.pathname)
      ) {
        errors.push(u.origin + u.pathname);
        return r.abort();
      }
      return r.continue();
    });
    fs.mkdirSync(out, { recursive: true });
    for (const key of targets.length ? targets : Object.keys(shots)) {
      assert(Object.hasOwn(shots, key));
      const [url, until, light, top] = shots[key];
      for (const lang of ["en", "ko", "ja"]) {
        await p.setViewportSize({ width: 1490, height: 1200 });
        await p.goto(new URL(url + "&lang=" + lang, base).href);
        await p.waitForFunction(
          (l) => window.visionText && document.documentElement.lang === l,
          lang,
        );
        await p.waitForSelector(until);
        if (
          (await p.evaluate(() =>
            document.documentElement.classList.contains("day"),
          )) !== light
        )
          await p.click("#theme");
        await p.mouse.move(3, 3);
        if (key === "alerts")
          assert.equal(await p.locator(".alTiles span").count(), 61);
        if (key === "scale")
          assert.equal(await p.innerText("#belowCount strong"), "50.9%");
        if (key === "actions")
          assert.equal(
            await p.innerText("[data-method=trend] .methodValue b"),
            "73.0%",
          );
        if (key === "video")
          assert.equal(
            await p.getAttribute("#comparison", "data-pts"),
            "2000000",
          );
        if (url.startsWith("timing")) {
          await p.waitForSelector("#longData #minuteInput");
          await p.waitForSelector("[data-swap]");
          assert.equal(await p.locator("[data-block]").count(), 4);
          assert.equal(await p.locator("[data-swap]").count(), 8);
        }
        await p.evaluate(async () => {
          await document.fonts.ready;
          await Promise.all(
            Array.from(document.images)
              .filter((i) => i.loading !== "lazy")
              .map((i) => i.decode()),
          );
          await new Promise((r) =>
            requestAnimationFrame(() => requestAnimationFrame(r)),
          );
        });
        assert(!/undefined|NaN|Infinity/.test(await p.innerText("main")));
        assert.deepEqual(errors, []);
        const path =
          out + "/" + key + (lang === "en" ? "" : "." + lang) + ".jpg";
        const settings = { path, quality: 92, animations: "disabled" };
        if (top) {
          const h = await p
            .locator(until)
            .evaluate((n) => Math.ceil(n.getBoundingClientRect().bottom) + 9);
          assert(h > 570 && h < 1800);
          await p.setViewportSize({ width: 1490, height: h });
          await p.screenshot(settings);
        } else {
          const h = await p.locator(until).evaluate((n) => n.clientHeight);
          await p.setViewportSize({
            width: 1490,
            height: Math.max(1200, h + 200),
          });
          await p.locator(until).screenshot(settings);
        }
        console.log(path, fs.statSync(path).size);
      }
    }
    assert.deepEqual(errors, []);
  } finally {
    await b.close();
  }
})().catch((e) => {
  console.error(e);
  process.exitCode = 1;
});
