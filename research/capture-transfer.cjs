// Capture the current teaching photos, an image-free recount and a real two-model run.
// Use the local zoom profile. No camera access, imported files or external requests.
"use strict";
const pw = require("playwright-core"),
  fs = require("node:fs"),
  path = require("node:path"),
  crypto = require("node:crypto"),
  assert = require("node:assert/strict");
const root = new URL(process.argv[2] || "http://127.0.0.1:8787/");
assert(/^http:\/\/127\.0\.0\.1:\d+\/$/.test(root.href));
const home = path.resolve(__dirname, ".."),
  out = path.join(home, "work/transfer/screens");
const sha = (b) => crypto.createHash("sha256").update(b).digest("hex");
const read = (f) => fs.readFileSync(path.join(home, f));
const files = [
  "outputs/zoom-transfer.json",
  "outputs/zoom-transfer-seconds.json",
  "outputs/zoom-transfer-examples.json",
];
const [summary, seconds, photos] = files.map((file) => JSON.parse(read(file)));
const pins = Object.fromEntries(files.map((file) => [file, sha(read(file))]));
assert.equal(summary.runs, 2);
assert.equal(summary.callsEach, 28704);
assert.equal(summary.secondsSHA256, pins[files[1]]);
assert.equal(photos.reference, sha(read("outputs/tiles-frames.json")));
assert.equal(photos.seconds, summary.secondsSHA256);
for (const file of [summary, seconds, photos]) {
  assert(!("layoutTest" in file));
  assert.equal(file.plan, sha(read("research/zoom-transfer-plan.json")));
}
const go = "&camera=G340&choice=tap&region=01";
const photoset = {
  camera: [go, "#tfTop", ".tf-attrib"],
  phone: [go, "#tfLens", "#tfLens"],
  run: [
    "&camera=G423&choice=tap&region=08&pair=1#tfPair",
    "#tfPair",
    ".tf-attrib",
  ],
  study: ["&study=1#tfStudy", "#tfStudy", "#tfCameras"],
  detail: ["&study=1&trace=G424&sec=113#tfLine", "#tfLine", "#tfMaps"],
};
async function shot(p, key, name) {
  await p.evaluate(async () => {
    await document.fonts.ready;
    await new Promise((done) =>
      requestAnimationFrame(() => requestAnimationFrame(done)),
    );
  });
  const [a, b] = photoset[key].slice(1);
  assert(!(await p.innerText("body")).includes("LAYOUT TEST"));
  const clip = await p.evaluate(
    ([a, b, key]) => {
      const r = document.querySelector(a).getBoundingClientRect(),
        s = document.querySelector(b).getBoundingClientRect();
      if (innerWidth < document.documentElement.scrollWidth - 1)
        throw Error("overflow");
      const margin = key === "phone" ? 6 : 14;
      const x = Math.max(0, Math.floor(r.left) - margin),
        y = Math.max(0, Math.floor(r.top + scrollY) - margin);
      return {
        x,
        y,
        width: Math.min(innerWidth, Math.ceil(r.right) + margin) - x,
        height: Math.ceil(s.bottom + scrollY + margin) - y,
      };
    },
    [a, b, key],
  );
  const file = path.join(out, name + ".jpg");
  if (key === "phone") {
    const el = p.locator("#tfLens");
    assert(
      await el.evaluate((x) => x.open && x.clientHeight >= x.scrollHeight - 1),
    );
    await el.screenshot({ type: "jpeg", quality: 93, path: file });
  } else
    await p.screenshot({
      fullPage: true,
      clip,
      type: "jpeg",
      quality: 93,
      path: file,
    });
  console.log(path.basename(file), clip.width, clip.height);
  return sha(fs.readFileSync(file));
}
async function main() {
  fs.mkdirSync(out, { recursive: true });
  const browser = await pw.chromium.launch({ channel: "chrome" });
  const cases = [];
  try {
    for (const lang of ["en", "ko", "ja"]) {
      const ext = lang === "en" ? "" : "." + lang;
      for (const key of Object.keys(photoset)) {
        const phone = key === "phone",
          query = photoset[key][0];
        const page = await browser.newPage({
          viewport: { width: phone ? 390 : 1480, height: phone ? 1260 : 1900 },
          deviceScaleFactor: phone ? 2 : 1,
          colorScheme: ["phone", "run", "detail"].includes(key)
            ? "dark"
            : "light",
          reducedMotion: "reduce",
        });
        page.setDefaultTimeout(60000);
        const errors = [],
          requested = [];
        page.on("pageerror", (e) => errors.push(e.message));
        page.on("request", (r) => {
          const u = new URL(r.url());
          if (["data:", "blob:"].includes(u.protocol)) return;
          if (u.origin !== root.origin || r.method() !== "GET")
            errors.push(u.pathname);
          requested.push(u.pathname);
        });
        const url = "transfer.html?lang=" + lang + query;
        const fetched = page.waitForResponse((r) =>
          new URL(r.url()).pathname.endsWith("/" + files[0]),
        );
        await page.goto(new URL(url, root).href);
        await page.waitForSelector("#tfWorkspace[data-ready=yes]");
        assert.equal(await page.getAttribute("html", "lang"), lang);
        assert.equal(sha(await (await fetched).body()), pins[files[0]]);
        let engine = null;
        if (query.includes("study=1")) {
          // The parser (transfer-examples.js) is static code. An aggregate
          // link must never load a photo, weight file or example data.
          assert.deepEqual(
            requested.filter((f) =>
              /\.(png|webp|jpe?g|mp4|onnx|wasm)$|\/(media|weights)\/|(?:weights|examples)\.json$/i.test(
                f,
              ),
            ),
            [],
          );
          const expected = summary.tables[0][0].overall.values;
          const delta = (expected.full[0] - expected.residual[0]) / 15;
          assert.equal(
            Number(
              (await page.locator("#tfScorecard .tf-stat b").nth(2).innerText())
                .replace("−", "-")
                .replaceAll(",", ""),
            ),
            delta,
          );
          if (key === "detail") {
            assert.equal(await page.inputValue("#tfSeries"), "1");
            assert.equal(await page.inputValue("#tfTick"), "113");
          }
        } else {
          await page.waitForSelector("#tfRun:enabled");
          if (key === "run") {
            await page.selectOption("#tfDevice", "wasm");
            await page.click("#tfRunPair");
            await page.waitForSelector("#tfPairOrigin[data-live]", {
              timeout: 372000,
            });
            engine = await page
              .locator("#tfPair [id^=tfExec]")
              .allTextContents();
            assert.deepEqual(engine, ["WASM", "WASM"]);
            assert.equal(
              await page.getAttribute("#tfTile7", "aria-pressed"),
              "true",
            );
          } else {
            assert.equal(
              await page.getAttribute("#tfTile0", "aria-pressed"),
              "true",
            );
            assert(!(await page.isVisible("#tfOrigin[data-live]")));
            if (phone) await page.click("#tfInspect");
          }
        }
        const pic = await shot(page, key, key + ext);
        assert.deepEqual(errors, []);
        cases.push({ lang, key, url, engine, pic });
        await page.close();
      }
    }
    fs.writeFileSync(
      path.join(out, "evidence.json"),
      JSON.stringify({ pins, version: browser.version(), cases }, null, 2) +
        "\n",
    );
  } finally {
    await browser.close();
  }
}
main().catch((e) => {
  console.error(e);
  process.exitCode = 1;
});
