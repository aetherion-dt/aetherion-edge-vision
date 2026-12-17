// Pure checks by default. With a URL use Playwright and no camera.
// CLOCKS_LIVE=1 runs two detectors with the optional local offsets pack.
"use strict";
const assert = require("node:assert/strict"),
  fs = require("node:fs"),
  path = require("node:path"),
  crypto = require("node:crypto");
const root = path.resolve(__dirname, ".."),
  H = require("../clocks-core.js");
const data = require("../outputs/site-clock.json"),
  photos = require("../outputs/site-stills.json");
require("../clocks-copy.js");
require("../tiles-copy.js");
function unit() {
  const digest = (p) =>
    crypto
      .createHash("sha256")
      .update(fs.readFileSync(path.join(root, p)))
      .digest("hex");
  assert.equal(H.pins.inputs, digest("research/site-clock-inputs.json"));
  assert.equal(H.pins.timeline, digest("outputs/site-clock.json"));
  assert.equal(H.pins.stills, digest("outputs/site-stills.json"));
  const byKey = H.prepare(data);
  const examples = H.images(photos, byKey);
  assert.equal(Object.keys(byKey).length, 11);
  for (const [k, r] of Object.entries(byKey)) {
    const query = "?view=trace&sample=" + k;
    assert.equal(H.read(query, byKey).packet, r.missingRuns[0]?.[0] ?? 0);
    for (const [i, t] of r.packetMS.entries()) {
      const state = { view: "trace", sample: k, packet: i };
      assert.deepEqual(H.read(H.canonical(state, "ko"), byKey), state);
      assert.equal(H.at(r, t), i);
      assert.equal(H.at(r, (r.packetMS[i + 1] ?? r.durationMS) - 1), i);
      const v = H.inspect(r, i);
      if (v.frame === -1) {
        assert(v.from <= t && v.until > t);
        assert(!("nominal" in v));
      } else {
        assert.equal(r.frames[v.frame], t);
        assert.equal(r.pos[v.frame], i);
      }
    }
  }
  for (const [k, group] of Object.entries(examples)) {
    for (const [i, shot] of group.shots.entries()) {
      const state = { view: "read", sample: k, step: i };
      const token = H.keyOf(state);
      assert.deepEqual(H.read(H.canonical(state, "ja"), byKey), state);
      assert.deepEqual(H.stillKey(token), token === "s04-3" ? null : state);
      assert.equal(shot.sha256, digest(shot.file));
    }
  }
  const def = H.read("", byKey);
  assert.equal(H.canonical(def, "ko"), "?lang=ko&view=read&sample=S04&step=4");
  assert.deepEqual(H.read("?view=other&sample=S01&step=5", byKey), def);
  for (const token of [
    "s04-3",
    "s03-0",
    "s04-9",
    "../../s09-2",
    "S09-2",
    "s09-22",
    null,
    "",
  ])
    assert.equal(H.stillKey(token), null);
  assert.equal(H.advance(byKey.S04, 1079), 1080);
  assert.equal(H.advance(byKey.S04, 1080), 195);
  assert.equal(H.inspect(byKey.S04, 1079).pts, 43315);
  assert.equal(H.inspect(byKey.S04, 1079).delta.toFixed(2), "9717.16");
  for (const mutate of [
    (x) => x.samples[3].missingRuns.push([3, 1]),
    (x) => x.samples[1].packetMS.reverse(),
    (x) => x.samples[2].summary.peakIndex++,
    (x) => x.totals.decoded++,
  ]) {
    const clone = JSON.parse(JSON.stringify(data));
    mutate(clone);
    assert.throws(() => H.prepare(clone));
  }
  for (const mutate of [
    (x) => (x.file = "media/x.jpg"),
    (x) => (x.display = "11:99:00"),
    (x) => x.ptsMS++,
    (x) => (x.bytes = -1),
  ]) {
    const copy = JSON.parse(JSON.stringify(photos));
    mutate(copy.samples.S04.shots[0]);
    assert.throws(() => H.images(copy, byKey));
  }
  for (const labels of Object.values(ClockWords)) {
    assert.equal(labels.length, 3);
    const names = (x) => (x.match(/\{\w+\}/g) || []).sort();
    assert(!/[가-힣]/.test(labels[0] + labels[2]));
    labels.forEach((x) => {
      assert(x);
      assert.deepEqual(names(x), names(labels[0]));
    });
  }
  for (const name of ["clocks.html", "tiles.html"]) {
    const html = fs.readFileSync(path.join(root, name), "utf8");
    const ids = [...html.matchAll(/\bid="([^"]+)"/g)].map((m) => m[1]);
    assert.equal(ids.length, new Set(ids).size);
    const words = name === "clocks.html" ? ClockWords : TileWords;
    for (const row of html.matchAll(/data-(?:t|label)="(\w+)"/g))
      assert(words[row[1]], row[1]);
  }
}
async function run(url) {
  const base = new URL(url),
    pw = require("playwright-core"),
    wk = process.env.ENGINE === "webkit";
  const browser = wk
    ? await pw.webkit.launch()
    : await pw.chromium.launch({ channel: "chrome" });
  try {
    const p = await browser.newPage({
      locale: "en-US",
      serviceWorkers: "block",
      permissions: [],
      reducedMotion: "reduce",
    });
    p.setDefaultTimeout(20000);
    const issues = [],
      calls = [],
      engines = [];
    let layouts = 0;
    p.on("pageerror", (e) => issues.push(e.message));
    p.on("response", (r) => {
      if (r.status() >= 400) issues.push(r.status());
    });
    await p.route("**/*", (r) => {
      const q = r.request(),
        u = new URL(q.url());
      if (["blob:", "data:"].includes(u.protocol)) return r.continue();
      if (
        u.origin !== base.origin ||
        q.method() !== "GET" ||
        q.postData() !== null
      ) {
        issues.push("Unexpected request");
        return r.abort();
      }
      calls.push(u.pathname);
      return r.continue();
    });
    const go = (q = "", name = "clocks") =>
      p.goto(new URL(name + ".html?" + q, base).href);
    const text = (name) => p.textContent("#" + name);
    const click = (s) => p.locator(s).click();
    const load = async (key = "s04-3") => {
      await p.waitForFunction(
        (k) =>
          window.visionText &&
          cPicture.dataset.file === "media/clock-" + k + ".jpg",
        key,
      );
      assert(await p.locator("#cError").isHidden());
    };
    const viewport = async (w, h) => {
      await p.setViewportSize({ width: w, height: h });
      const wrong = await p.evaluate(async () => {
        await new Promise((resolve) =>
          requestAnimationFrame(() => requestAnimationFrame(resolve)),
        );
        const errors = [],
          area = document.querySelector("#clocks,#tiles");
        if (document.documentElement.scrollWidth > innerWidth + 1)
          errors.push("wide page");
        if (
          document.documentElement.lang !== "ko" &&
          /[가-힣]/.test(area.innerText)
        )
          errors.push("language");
        if (/\bundefined\b|NaN|\{\w+\}/.test(area.innerText))
          errors.push("substitution");
        for (const node of area.querySelectorAll(
          "button,a,input,select,.cc-unit b,#cDetail strong",
        )) {
          const rect = node.getBoundingClientRect();
          if (
            rect.width &&
            (rect.left < -1 ||
              rect.right > innerWidth + 1 ||
              (node.scrollWidth > node.clientWidth + 2 &&
                node.tagName === "BUTTON"))
          )
            errors.push(node.id || node.textContent.slice(0, 48));
        }
        if (
          document.getElementById("cTrace") &&
          !cTrace.hidden &&
          getComputedStyle(cCursor).backgroundColor !== "rgba(0, 0, 0, 0)"
        )
          errors.push("obscured timeline");
        return errors;
      });
      assert.deepEqual(
        wrong,
        [],
        w + " x " + h + " " + p.url() + " " + wrong.join(","),
      );
      layouts++;
    };
    const mobile = [320, 568],
      other = [
        [344, 741],
        [390, 844],
        [844, 390],
        [768, 1024],
        [1101, 810],
        [1440, 960],
      ];
    await go("lang=ko");
    await load();
    assert.equal(await text("cPts"), "43.315초");
    assert.equal(await text("cNom"), "33.598초");
    assert.equal(await text("cWall"), "170초");
    assert(await p.locator("#cAI").isHidden());
    for (const code of ["ko", "en", "ja"]) {
      await p.locator("#demo-menu #locale").selectOption(code);
      await p.waitForFunction((x) => document.documentElement.lang === x, code);
      for (let theme = 0; theme < 2; theme++) {
        if (theme === 1) await click("#demo-menu #theme");
        const test = async () => {
          for (const size of [mobile, ...other]) await viewport(...size);
        };
        await test();
        await click("#cZoom");
        assert.equal(await p.getAttribute("#cZoom", "aria-pressed"), "true");
        await click("#cZoom");
        await click("#cInspect");
        await p.waitForFunction(() => !cTrace.hidden);
        assert.equal(new URL(p.url()).searchParams.get("packet"), "1080");
        await click("#cGap");
        assert.equal(new URL(p.url()).searchParams.get("packet"), "1081");
        assert.equal(
          await text("cQuality"),
          ClockWords.noFrame[["en", "ko", "ja"].indexOf(code)],
        );
        await test();
        await p.focus("#cCursor");
        await p.keyboard.press("ArrowLeft");
        assert.equal(
          await p.locator("#cDetail strong").textContent(),
          await text("cPts"),
        );
        await p.keyboard.press("Home");
        assert.equal(await p.inputValue("#cCursor"), "0");
        await p.keyboard.press("End");
        assert.equal(await p.inputValue("#cCursor"), "45440");
        await click("#cPeak");
        await click("#cToRead");
        await load();
        await click("#cInstead");
        await load("s09-3");
        assert.equal(
          new URL(
            await p.locator("#cAI").getAttribute("href"),
            base,
          ).searchParams.get("still"),
          "s09-3",
        );
        await viewport(...mobile);
        await click("[data-case=S04]");
        await load();
        if (theme === 1) await click("#demo-menu #theme");
      }
    }
    await click("#cInspect");
    for (const key of H.samples) {
      await p.selectOption("#cSelect", key);
      const row = data.samples.find((x) => x.key === key);
      assert.equal(
        await p.locator("#cGap").isDisabled(),
        row.missingRuns.length < 2,
      );
      assert.equal(
        await p.inputValue("#cCursor"),
        String(row.packetMS[row.missingRuns[0]?.[0] ?? 0]),
      );
      assert.equal(
        await p.locator("#cTrack i").count(),
        row.missingRuns.length,
      );
    }
    await go("lang=ja&view=read&sample=S09&step=3");
    await load("s09-2");
    await click("#cInspect");
    await p.goBack();
    await load("s09-2");
    await p.goForward();
    await p.waitForFunction(() => !cTrace.hidden);
    await click("#cToRead");
    await load("s09-2");
    await p.locator("#clocks footer").scrollIntoViewIfNeeded();
    assert(
      await p
        .locator("#clocks footer")
        .evaluate((f) => f.getBoundingClientRect().bottom <= innerHeight + 1),
    );
    await click("#cAI");
    await p.waitForFunction(
      () => window.visionText && !tBuilding.hidden && !tWork.hidden,
    );
    assert.equal(new URL(p.url()).searchParams.get("still"), "s09-2");
    await viewport(...mobile);
    await viewport(1440, 900);
    await click("#tOwn");
    assert(
      await p.evaluate(
        () =>
          tWork.hidden &&
          tBuilding.hidden &&
          !tPersonal.hidden &&
          !tBoards.dataset.source,
      ),
    );
    assert.equal(new URL(p.url()).search, "?lang=ja&view=local");
    await click("#tSiteTry");
    await p.waitForFunction(() => !tWork.hidden && !tBuilding.hidden);
    assert.equal(new URL(p.url()).searchParams.get("still"), "s09-3");
    assert(
      !calls.some((x) => /ort-wasm|tiles-worker|\.onnx|browser-models/.test(x)),
    );
    if (process.env.CLOCKS_LIVE === "1") {
      assert.equal(await p.locator("meta[name=edge-local]").count(), 1);
      for (const [k, gpu] of [
        ["scale", !wk],
        ["vehicle", false],
      ]) {
        await p.selectOption("#tDetector", k);
        await p.locator("#tGPU").setChecked(gpu);
        await click("#tRun");
        await p.waitForFunction(() => tCancel.hidden, null, {
          timeout: 180000,
        });
        assert.equal(
          await p.getAttribute("#tBoards", "data-source"),
          "browser",
        );
        assert.equal(await p.getAttribute("#tBoards", "data-model"), k);
        const pair = await p.evaluate(() => [
          tMetricA.innerText,
          tMetricB.innerText,
        ]);
        assert(pair.some((x) => x.includes(TileWords.anchorBox[2])));
        engines.push(await text("tMode"));
        await click("#tBackResult");
        assert(await p.evaluate(() => document.activeElement === tExample));
        await viewport(...mobile);
        await viewport(1240, 840);
      }
    }
    await click("#tClock");
    await load("s09-3");
    await go("lang=en&view=local&still=s04-3&file=test", "tiles");
    await p.waitForFunction(
      () =>
        window.visionText &&
        !tPersonal.hidden &&
        tWork.hidden &&
        !location.search.includes("still"),
    );
    assert(await p.locator("#tBuilding").isHidden());
    const bad = (r) =>
      r.fulfill({ contentType: "application/json", status: 200, body: "{}" });
    for (const artifact of ["site-clock", "site-stills"]) {
      const pat = "**/outputs/" + artifact + ".json";
      await p.route(pat, bad);
      await go("lang=en");
      await p.waitForFunction(() => !cError.hidden);
      assert(
        await p.evaluate(() => cRead.hidden && cTrace.hidden && cShare.hidden),
      );
      await p.unroute(pat);
      await click("#cRetry");
      await load();
    }
    const jpg = "**/media/clock-s09-3.jpg";
    await p.route(jpg, bad);
    await click("[data-case=S09]");
    await p.waitForFunction(() => !cImageError.hidden);
    assert(
      await p.evaluate(
        () => !cPicture.dataset.file && cAI.hidden && cZoom.disabled,
      ),
    );
    await go("lang=en&view=local&still=s09-3", "tiles");
    await p.waitForFunction(() => !tFail.hidden);
    assert(
      await p.evaluate(
        () => tPersonal.hidden && tBuilding.hidden && tWork.hidden,
      ),
    );
    await p.unroute(jpg);
    await click("#tRetry");
    await p.waitForFunction(() => !tWork.hidden && !tBuilding.hidden);
    assert.deepEqual(issues, []);
    console.log(
      JSON.stringify({ version: browser.version(), layouts, engines, issues }),
    );
  } finally {
    await browser.close();
  }
}
unit();
if (process.argv[2])
  run(process.argv[2]).catch((e) => {
    console.error(e);
    process.exitCode = 1;
  });
else
  console.log(
    "Presentations, omissions, crops, links and translations verified",
  );
