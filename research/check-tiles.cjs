// No network unless a demo URL is passed. The optional live check requires
// the offline pack and uses a public still, a public excerpt and a virtual
// camera. No test reads a real camera, microphone or personal file.
"use strict";
const fs = require("node:fs"),
  path = require("node:path"),
  crypto = require("node:crypto");
const assert = require("node:assert/strict");
const root = path.resolve(__dirname, "..");
const sha = (p) =>
  crypto
    .createHash("sha256")
    .update(fs.readFileSync(path.join(root, p)))
    .digest("hex");
const H = require("../tiles-core.js"),
  F = require("../tiles-fusion.js"),
  B = require("../tiles-bounds.js");
const examples = require("../outputs/tiles-frames.json"),
  clusters = require("../outputs/tiles-clusters.json"),
  data = require("../outputs/tiles.json");
require("../tiles-copy.js");
function unit() {
  for (const [k, f] of Object.entries({
    frames: "outputs/tiles-frames.json",
    results: "outputs/tiles.json",
    clusters: "outputs/tiles-clusters.json",
    plan: "research/tiles-plan.json",
    support: "research/support-plan.json",
    parity: "outputs/tiles-parity.json",
  }))
    assert.equal(sha(f), H.pins[k]);
  H.validate(examples, clusters);
  H.validateStudy(data);
  assert.equal(
    H.canonical(H.read("?view=local&model=vehicle&name=test.jpg&box=2"), "ko"),
    "?lang=ko&view=local",
  );
  assert.deepEqual(
    H.read("?box=-1&left=n/a&model=old&view=none&cap=5&iou=0&site=us"),
    H.read(""),
  );
  assert.throws(() => H.validate({ ...examples, plan: "--" }, clusters));
  assert.throws(() => H.validateStudy({ ...data, plan: "--" }));
  const frame = H.read("");
  for (const cam of H.cameras) {
    const f = examples.frames[cam];
    assert.equal(sha(f.file), f.sha256);
    for (const model of H.models) {
      const boxes = H.extra(f.rankings[model], clusters.cases[cam][model]);
      for (const k of H.choices)
        for (const cap of H.limits)
          for (const cut of H.cuts) {
            const a = H.assess(f.boxes, boxes, k, cap, cut);
            assert(a.count <= a.rows.length && a.count <= f.boxes.length);
            assert.equal(
              new Set(a.assignment.filter((i) => i >= 0)).size,
              a.count,
            );
            assert.equal(H.localTargets(a, a).length, a.rows.length * 2);
            for (const [j, b] of f.boxes.entries()) {
              const r = H.detail(a, b, j, cut);
              if (r.matched) assert(r.overlap >= cut / 100 && r.position >= 0);
              else if (r.elsewhere) assert(a.assignment.includes(r.position));
              const [x, y, w, h] = H.focus(b, f.width, f.height, 1.42);
              assert(
                x >= 0 &&
                  y >= 0 &&
                  x + w <= f.width + 1e-6 &&
                  y + h <= f.height + 1e-6,
              );
            }
          }
    }
  }
  assert.equal(H.nearest([], [0, 0, 1, 1]).index, -1);
  for (const [model, expect] of [
    ["scale", [75, 30, -44]],
    ["vehicle", [52, 8, -68]],
  ]) {
    const deltas = H.limits.map((cap) => {
      const c = H.count(data, { ...frame, model, cap });
      return c.F2 - c.nms;
    });
    assert.deepEqual(deltas, expect);
    for (const site of ["all", ...H.cameras]) {
      const state = { ...frame, model, site },
        counts = H.count(data, state);
      const parts = Array.from({ length: 10 }, (_, i) =>
        H.count(data, state, "b" + i),
      );
      for (const [k, v] of Object.entries(H.total(parts)))
        assert.equal(v, counts[k]);
      assert.equal(counts.F2 - counts.nms, counts.F2Gain - counts.F2Loss);
      for (const pool of ["nms", "whole"])
        for (const group of H.strata) {
          const all = H.rates.map((rate) =>
            H.motion(data, { ...state, pool, group, rate }),
          );
          for (const c of all) {
            assert.equal(c.eligible, all[0].eligible);
            assert.equal(c.opportunities, all[0].opportunities);
            assert(c.eligible <= c.opportunities);
          }
        }
    }
  }
  const V = require("../tiles-audit.js"),
    audit = require("../outputs/tiles-support.json");
  assert.equal(sha("outputs/tiles-support.json"), H.pins.audit);
  V.verify(audit);
  assert.deepEqual(
    [
      V.record(audit, frame, V.sites.MEVA).diff,
      V.record(audit, frame, V.sites.MEVA).lead,
    ],
    [17, 139],
  );
  assert.throws(() => V.record(audit, frame, ["G340", "G340"]));
  assert.throws(() => V.record(audit, frame, ["F2C17", "G424"]));
  assert.throws(() => V.verify({ ...audit, plan: "bad" }));
  assert.equal(H.read("?view=audit&camera=none&period=-1").auditCam, "G424");
  for (const model of H.models)
    for (const condition of ["aligned", "floor", "omit"])
      for (const cap of H.limits)
        for (const cut of H.cuts) {
          for (const cameras of Object.values(V.sites)) {
            const test = {
              ...frame,
              view: "audit",
              model,
              condition,
              cap,
              cut,
              auditCam: cameras.at(-1),
              period: "6",
            };
            assert.deepEqual(H.read(H.canonical(test, "ja")), test);
            const all = V.record(audit, test, cameras);
            assert.equal(
              all.diff,
              cameras.reduce(
                (sum, c) => sum + V.record(audit, test, [c]).diff,
                0,
              ),
            );
            assert.equal(
              all.scores.frames,
              cameras.reduce((sum, c) => sum + audit.sources[c].seconds, 0),
            );
            assert.equal(
              V.blocks(audit, test).at(-1).end,
              audit.sources[test.auditCam].seconds,
            );
          }
        }
  const reported = H.motion(data, { ...frame, rate: "sparse" });
  assert.deepEqual(
    [
      reported.series.oc.same,
      reported.series.arc.same,
      reported.series.oc.other,
      reported.series.arc.other,
    ],
    [593, 690, 6, 23],
  );
  assert.deepEqual(H.schedule("sparse"), [
    "image",
    "skip",
    "skip",
    "image",
    "skip",
    "skip",
    "image",
  ]);
  assert.equal(H.schedule("gap").filter((k) => k === "empty").length, 2);
  const ex = H.scoreCase(clusters, "aligned");
  assert.equal(ex.order, 27);
  assert.equal(ex.lead, 1);
  assert.equal(H.scoreCase(clusters, "floor").order, 37);
  assert.equal(H.scoreCase(clusters, "omit").order, 0);
  const altered = structuredClone(clusters);
  altered.cases.G424.scale[0].row[0] = 1;
  assert.throws(() => H.validate(examples, altered));
  for (let tick = 180; tick <= 360; tick++) {
    const a = tick / 40,
      evidence = {};
    F.rank(
      1920,
      1080,
      [[], [[0.7, 441 - a, 310 - a, 441 + a, 310 + a]], [], [], []],
      evidence,
    );
    if (tick <= 200) assert.equal(evidence.F3.length, 0);
    else {
      const m = B.scores(evidence.F3[0]);
      assert(m.floor <= m.aligned && m.aligned <= 0.7);
      if (tick === 210) assert(m.F3 > 10000 && m.omit === null);
    }
  }
  for (const v of Object.values(TileWords)) {
    assert.equal(v.length, 3);
    assert(!/[가-힣]/.test(v[0] + v[2]));
    const names = v.map((s) => (s.match(/\{\w+\}/g) || []).sort());
    assert.deepEqual(names[0], names[1]);
    assert.deepEqual(names[0], names[2]);
  }
}
unit();
async function virtual(page) {
  await page.evaluate(async () => {
    const image = new Image();
    image.src = "media/tiles/g424.png";
    await image.decode();
    const canvas = document.createElement("canvas");
    canvas.width = 960;
    canvas.height = 540;
    const g = canvas.getContext("2d");
    let tick = 0,
      interval = 0;
    window.fakeState = { feeds: [], want: "ok" };
    const camera = async (params) => {
      if (params?.audio !== false) throw Error("Wrong request");
      if (fakeState.want === "reject") throw Error("Unavailable");
      const stream = canvas.captureStream(15);
      fakeState.feeds.push(stream);
      clearInterval(interval);
      interval = setInterval(() => {
        if (!stream.active) return clearInterval(interval);
        g.drawImage(image, 0, 0, 960, 540);
        g.fillStyle = ++tick % 2 ? "red" : "green";
        g.fillRect(0, 0, 1, 1);
      }, 55);
      if (fakeState.want === "late")
        await new Promise((r) => (fakeState.finish = r));
      return stream;
    };
    Object.defineProperty(navigator, "mediaDevices", {
      value: { getUserMedia: camera },
    });
    if (navigator.mediaDevices.getUserMedia !== camera)
      throw Error("No virtual camera");
  });
}

async function browser(url) {
  const base = new URL(url);
  const { webkit, chromium } = require("playwright-core");
  const wk = process.env.ENGINE === "webkit";
  const app = wk
    ? await webkit.launch()
    : await chromium.launch({ channel: "chrome" });
  const errors = [],
    reqs = [],
    layouts = [];
  try {
    const p = await app.newPage({
      viewport: { width: 390, height: 844 },
      locale: "en-US",
      reducedMotion: "reduce",
      serviceWorkers: "block",
      permissions: [],
    });
    p.setDefaultTimeout(26000);
    p.on("pageerror", (e) => errors.push(e.message));
    p.on("response", (r) => {
      if (r.status() >= 400) errors.push(r.status());
    });
    await p.route("**/*", (r) => {
      const request = r.request(),
        u = new URL(request.url());
      if (["blob:", "data:"].includes(u.protocol)) return r.continue();
      if (
        u.origin !== base.origin ||
        request.method() !== "GET" ||
        request.postData() !== null
      ) {
        errors.push("Unexpected network request");
        return r.abort();
      }
      // The browser asks for the tab icon whenever it likes.
      if (u.pathname !== "/favicon.svg") reqs.push(u.pathname);
      return r.continue();
    });
    const click = (q) => p.locator(q).click(),
      select = (k, v) => p.selectOption("#t" + k, v);
    const wait = async (id) => {
      await p.waitForFunction(
        (k) =>
          window.visionText &&
          (!tFail.hidden ||
            (tStatus.hidden && !document.getElementById("t" + k).hidden)),
        id,
      );
      assert(await p.locator("#tFail").isHidden());
    };
    const to = async (view, id) => {
      await click("[data-view=" + view + "]");
      await wait(id);
    };
    const goto = async (options) =>
      p.goto(new URL("tiles.html?" + options, base).href);
    const text = (id) => p.textContent("#t" + id);
    const lang = async (code) => {
      await p.locator("#demo-menu #locale").selectOption(code);
      await p.waitForFunction((v) => document.documentElement.lang === v, code);
    };
    const check = async (id, width, height) => {
      await p.setViewportSize({ width, height });
      const seen = await p.evaluate(async () => {
        await new Promise((r) =>
          requestAnimationFrame(() => requestAnimationFrame(r)),
        );
        const wrong = [];
        if (document.documentElement.scrollWidth > innerWidth + 1)
          wrong.push("page");
        if (
          document.documentElement.lang !== "ko" &&
          /[가-힣]/.test(document.getElementById("tiles").innerText)
        )
          wrong.push("language");
        for (const label of document.querySelectorAll("#tTabs .t-mini")) {
          const box = label.getBoundingClientRect();
          if (box.height > parseFloat(getComputedStyle(label).lineHeight) + 1)
            wrong.push("wrapped " + label.textContent);
        }
        for (const canvas of document.querySelectorAll(".t-feed canvas")) {
          const img = canvas.getBoundingClientRect();
          if (!img.width) continue;
          const panel = canvas.closest(".t-feed"),
            title = panel.querySelector(".t-top").getBoundingClientRect(),
            base = panel.querySelector(".t-base").getBoundingClientRect();
          if (
            img.top < title.bottom - 1 ||
            img.bottom > base.top + 1 ||
            img.height < 50 ||
            canvas.width < 2
          )
            wrong.push(canvas.id);
        }
        for (const item of document.querySelectorAll(
          "#tiles :is(button,h1,h2,h3,p,strong,output,a)",
        )) {
          const rect = item.getBoundingClientRect();
          if (!rect.width || item.closest(".t-reportTable")) continue;
          if (
            rect.right > innerWidth + 1 ||
            rect.left < 0 ||
            (item.clientWidth && item.scrollWidth > item.clientWidth + 2)
          )
            wrong.push(
              (item.id || item.tagName) + " " + item.textContent.slice(0, 24),
            );
        }
        return wrong;
      });
      assert.deepEqual(seen, [], id + " " + width + " " + JSON.stringify(seen));
      layouts.push([id, width, height]);
    };
    await goto("lang=ko&cam=G424&box=4");
    await wait("Work");
    assert.equal(
      await p.locator("#tBoards").getAttribute("data-source"),
      "cpu",
    );
    assert.match(await text("Meta"), /1.*4/);
    assert.equal(await text("TagB"), TileWords.matches[1]);
    assert.equal(
      await p.locator("#demo-menu #tiles-link").getAttribute("aria-current"),
      "page",
    );
    await click("#tNext");
    assert.equal(await p.locator("#tBoards").getAttribute("data-box"), "5");
    await p.locator("#tStrip button").nth(4).press("ArrowLeft");
    assert.equal(await p.locator("#tBoards").getAttribute("data-box"), "4");
    await click("#tGrid");
    assert.equal(await p.getAttribute("#tGrid", "aria-pressed"), "true");
    for (const cam of H.cameras) {
      await click("[data-camera=" + cam + "]");
      await p.waitForFunction(
        (k) => !tWork.hidden && tStamp.textContent.startsWith(k),
        cam,
      );
      assert.equal(await p.locator("#tStrip button").count(), H.totals[cam]);
    }
    for (const code of ["ko", "en", "ja"]) {
      await lang(code);
      if (code === "en") await click("#demo-menu #theme");
      for (const [view, id] of [
        ["frame", "Work"],
        ["study", "Study"],
        ["motion", "Motion"],
        ["score", "Score"],
        ["audit", "Audit"],
        ["local", "Personal"],
      ]) {
        await to(view, id);
        const sizes = [
          [320, 568],
          [344, 650],
          [390, 844],
          [844, 390],
          [1170, 790],
          [1440, 1000],
        ];
        for (const [w, h] of sizes) await check(code + " " + view, w, h);
      }
    }
    await lang("en");
    await to("study", "Study");
    await click("[data-limit='24']");
    assert.match(await text("Headline"), /44 fewer/);
    await click("#tSwap [data-budget='4']");
    assert.match(await text("Headline"), /75 more/);
    await click("[data-site=G424]");
    assert.equal(await p.inputValue("#tSite"), "G424");
    await select("Site", "all");
    await select("StudyModel", "vehicle");
    await click("[data-cut='70']");
    await click("#tBreakDetails summary");
    assert.equal(await p.locator("#tSplit tbody tr").count(), 16);
    await check("expanded", 320, 568);
    await to("motion", "Motion");
    await select("StudyModel", "scale");
    await click("[data-rate=sparse]");
    assert.match(await text("Links"), /593.*690/);
    await select("Subset", "overlap");
    await select("Feed", "whole");
    await click("[data-rate=gap]");
    assert.equal(await p.locator("[data-tick=empty]").count(), 2);
    await to("audit", "Audit");
    await select("AuditModel", "scale");
    await select("Method", "aligned");
    await select("AuditCap", "12");
    await select("AuditCut", "50");
    assert.match(await text("Sites"), /\+17/);
    assert.equal(await p.locator("#tByView button").count(), 8);
    await click("#tAudit details summary");
    for (const cam of H.auditCams) {
      await click("[data-subset=" + cam + "]");
      assert((await text("WhichCamera")).startsWith(cam));
    }
    await select("Method", "floor");
    await select("AuditModel", "vehicle");
    await select("AuditCap", "4");
    await select("AuditCut", "70");
    await click("#tBlocks button:last-child");
    await p.waitForFunction(
      () => new URL(location.href).searchParams.get("period") === "9",
    );
    assert.match(await text("BlockDetails"), /270/);
    assert(!(await text("ScoreAudit")).match(/NaN|undefined/));
    await check("audit details", 320, 650);
    await select("Method", "aligned");
    await to("score", "Score");
    for (const [k, word] of [
      ["aligned", "27"],
      ["floor", "37"],
      ["omit", "Omitted"],
    ]) {
      await click("[data-variant=" + k + "]");
      assert((await text("OldScore")).includes(word));
    }
    await click("#tProof summary");
    const square = async (v) =>
      p.evaluate((n) => {
        tSquare.value = n;
        tSquare.dispatchEvent(new Event("input"));
      }, v);
    await square(9);
    assert.equal(await text("Synthetic"), TileWords.noPeak[0]);
    await square(10.5);
    assert.match(await text("Synthetic"), /12189.87/);
    await check("synthetic", 320, 568);
    await click("[data-go=trigger]");
    await wait("Work");
    assert.equal(await p.inputValue("#tRight"), "omit");
    await p.goBack();
    await wait("Score");
    assert.equal(
      await p.getAttribute("[data-variant=omit]", "aria-pressed"),
      "true",
    );
    await p.goForward();
    await wait("Work");
    await select("Limit", "12");
    await select("Cut", "50");
    await select("Left", "nms");
    await select("Right", "F2");
    assert(
      !reqs.some((f) => /tiles-worker|browser-models|\\.onnx|ort-wasm/.test(f)),
    );

    const live = process.env.TILES_LIVE === "1";
    if (live)
      assert(
        await p.locator('meta[name="edge-local"]').count(),
        "Start offline.py with the offsets profile",
      );
    const engines = [];
    const analyze = async (model, gpu) => {
      await select("Detector", model);
      await p.locator("#tGPU").setChecked(gpu);
      await click("#tRun");
      await p.waitForFunction(() => tCancel.hidden, undefined, {
        timeout: 120000,
      });
      const status = await text("Progress");
      assert.equal(
        await p.getAttribute("#tBoards", "data-source"),
        "browser",
        status,
      );
      assert.match(status, /WASM/);
      assert.equal(await p.locator("#tWorkSteps [data-ok=true]").count(), 5);
      engines.push(await text("Mode"));
    };
    if (live) {
      await click("#tRun");
      await click("#tCancel");
      assert.equal(await text("Progress"), TileWords.stopped[0]);
      await analyze("scale", false);
      assert.match(await text("Perf"), /0 annotation/);
      await click("#tAgain");
      assert.equal(await p.getAttribute("#tBoards", "data-source"), "cpu");
      if (!wk) await analyze("scale", true);
      await select("Detector", "vehicle");
      assert.equal(await p.getAttribute("#tBoards", "data-source"), "cpu");
    }
    await to("local", "Personal");
    const localSize = reqs.length;
    await p.setInputFiles("#tFile", {
      name: "private.png",
      mimeType: "image/png",
      buffer: Buffer.from("unsupported"),
    });
    await p.waitForFunction(
      (message) => tFileState.textContent === message,
      TileWords.fileError[0],
    );
    assert(await p.locator("#tWork").isHidden());
    const file = async (f) => p.setInputFiles("#tFile", path.join(root, f));
    await file(examples.frames.G340.file);
    await wait("Work");
    assert.equal(await p.getAttribute("#tBoards", "data-source"), "local");
    assert.equal(await p.locator("#tStrip button").count(), 0);
    assert.equal(reqs.length, localSize);
    if (live) {
      await analyze("vehicle", false);
      await check("local candidates", 1440, 950);
      await check("local candidates", 390, 844);
      assert.match(await text("Description"), /labels/);
      await click("#tBackResult");
      await select("Detector", "scale");
      assert.equal(await p.locator("#tStrip button").count(), 0);
    }
    await click("#tClear");
    assert.equal(await p.evaluate(() => tWide.width), 1);
    assert(!p.url().includes("g340"));
    await file("media/offsets/a.mp4");
    await p.waitForFunction(() => !tFreeze.disabled);
    await p.evaluate(() => {
      tVideo.currentTime = 4.8;
    });
    await p.waitForFunction(() => !tVideo.seeking && !tFreeze.disabled);
    await click("#tFreeze");
    await wait("Work");
    assert.match(await text("Stamp"), /4\.80/);
    assert(await p.evaluate(() => !tVideo.hasAttribute("src") && !tFile.value));
    if (live) {
      await analyze("scale", !wk);
      await click("#tRun");
    }
    await click("#tClear");
    assert(
      await p.evaluate(
        () =>
          tWork.hidden &&
          tRun.disabled &&
          tCancel.hidden &&
          !tStrip.children.length,
      ),
    );
    await virtual(p);
    const cameraOn = async () => {
      await click("#tCamera");
      await p.waitForFunction(() => !tFreeze.disabled);
      assert(
        await p.evaluate(
          () =>
            tVideo.srcObject.active &&
            !tVideo.srcObject.getAudioTracks().length,
        ),
      );
    };
    const off = async () =>
      p.waitForFunction(
        () => !tVideo.srcObject && fakeState.feeds.every((x) => !x.active),
      );
    await cameraOn();
    await click("#tFreeze");
    await off();
    await wait("Work");
    if (live) await analyze("scale", !wk);
    await click("#tClear");
    await p.evaluate(() => (fakeState.want = "late"));
    await click("#tCamera");
    await p.waitForFunction(() => !!fakeState.finish);
    await to("motion", "Motion");
    await p.evaluate(() => fakeState.finish());
    await off();
    await to("local", "Personal");
    await p.evaluate(() => (fakeState.want = "reject"));
    await click("#tCamera");
    await p.waitForFunction(
      (msg) => tFileState.textContent === msg,
      TileWords.cameraError[0],
    );
    await p.evaluate(() => (fakeState.want = "ok"));
    await cameraOn();
    await p.evaluate(() => {
      Object.defineProperty(document, "hidden", {
        get: () => true,
        configurable: true,
      });
      document.dispatchEvent(new Event("visibilitychange"));
      delete document.hidden;
    });
    await off();
    assert(await p.evaluate(() => tWork.hidden && tSource.hidden));
    assert(
      await p.evaluate(
        () =>
          Object.keys(localStorage).every((k) => /language|theme/.test(k)) &&
          !sessionStorage.length,
      ),
    );
    // A corrupt local response must never silently become a replay.
    const corrupt = "**/outputs/tiles-clusters.json";
    await p.route(corrupt, (route) =>
      route.fulfill({
        status: 200,
        body: "{}",
        contentType: "application/json",
      }),
    );
    await goto("lang=en");
    await p.waitForFunction(() => !tFail.hidden);
    assert(await p.locator("#tWork").isHidden());
    await p.unroute(corrupt);
    await click("#tRetry");
    await wait("Work");
    assert.deepEqual(errors, []);
    console.log(
      JSON.stringify({
        browser: app.version(),
        layouts: layouts.length,
        localMedia: true,
        virtualCamera: true,
        engines,
        errors,
      }),
    );
  } finally {
    await app.close();
  }
}
if (process.argv[2])
  browser(process.argv[2]).catch((e) => {
    console.error(e);
    process.exitCode = 1;
  });
else console.log("Detection, tracking, score bounds and three locales passed");
