// Scope camera access to the generated in-page test stream. Never request a device.
// ZOOM_AI=1 adds real inference, including ephemeral local file and camera inputs.
"use strict";
const assert = require("node:assert/strict");
const path = require("node:path");
const fs = require("node:fs");
const pw = require("playwright-core");
const Z = require("../zoom-core.js");
const R = require("../zoom-route.js");
const coefficients = R.checkRefit(require("../outputs/zoom-weights.json"));
const root = new URL(process.argv[2] || "http://127.0.0.1:8787/"),
  remote =
    root.href === "https://aetherion-dt.github.io/aetherion-edge-vision/";
const kit = process.env.ENGINE === "webkit",
  ai = process.env.ZOOM_AI === "1";
assert(remote || /^http:\/\/127\.0\.0\.1:\d+\/$/.test(root.href));
const online = remote || process.env.ZOOM_NETWORK === "1";
const entry = new URL("zoom.html?lang=en", root);
const home = path.resolve(__dirname, ".."),
  media = path.join(home, "media/warehouse");
const content = JSON.parse(
  fs.readFileSync(path.join(home, "outputs/zoom-examples.json")),
);
const wait = async (p) =>
  p.waitForFunction(
    () =>
      /^\d+$/.test(document.querySelector("#zNext")?.textContent) &&
      document.querySelector("#zLock")?.hidden &&
      !document.querySelector("#zMessage")?.textContent,
  );
const control = (type, value) => "[data-" + type + '="' + value + '"]';
function safeCamera() {
  // Simulated camera frames are distinct from the actual detector output under test.
  let calls = 0;
  const gUM = async (opts) => {
    calls++;
    window.testRequests = calls;
    if (opts.video !== true || opts.audio !== false || !window.armCamera)
      throw new Error("No camera");
    if (window.rejectNext) throw new DOMException("Denied", "NotAllowedError");
    const surface = document.createElement("canvas");
    surface.width = 960;
    surface.height = 540;
    const ctx = surface.getContext("2d"),
      image = new Image();
    image.src = "media/warehouse/c03-75-0.webp";
    await image.decode();
    const stream = surface.captureStream(12);
    window.testStream = stream;
    let i = 0;
    function draw() {
      if (!stream.active) return;
      ctx.drawImage(image, 0, 0, 960, 540);
      ctx.fillStyle = "#fff";
      ctx.fillRect(i % 780, 390, 80, 60);
      i += 7;
      if (!window.freezeStream) setTimeout(draw, 80);
    }
    draw();
    if (window.holdPermission)
      await new Promise((resolve) => {
        window.releasePermission = resolve;
      });
    return stream;
  };
  Object.defineProperty(navigator, "mediaDevices", {
    configurable: true,
    value: { getUserMedia: gUM },
  });
}
async function sizes(p) {
  let count = 0;
  for (const lang of ["ko", "ja", "en"]) {
    await p.selectOption("#demo-menu #locale", lang);
    await p.waitForFunction((s) => document.documentElement.lang === s, lang);
    for (const dark of [true, false]) {
      if (
        (await p.evaluate(() =>
          document.documentElement.classList.contains("day"),
        )) === dark
      )
        await p.click("#demo-menu #theme");
      for (const width of [
        320, 360, 375, 390, 428, 560, 640, 680, 681, 740, 800, 844, 900, 990,
        991, 1024, 1100, 1101, 1190, 1260, 1366, 1440, 1712,
      ]) {
        await p.setViewportSize({ width, height: width === 844 ? 390 : 849 });
        await p.evaluate(
          () =>
            new Promise((r) =>
              requestAnimationFrame(() => requestAnimationFrame(r)),
            ),
        );
        const state = await p.evaluate(() => {
          const $ = (q) => document.querySelector(q);
          const b = (x) => x.getBoundingClientRect(),
            over = [];
          const buttons = document.querySelectorAll(
            "#zoom button,#zoom .z-titlebar,#zoom .z-score,#zoom .z-select,#zoom .z-line,#zoom .z-section-h",
          );
          for (const el of buttons) {
            if (!el.getClientRects().length) continue;
            if (
              el.scrollWidth > el.clientWidth + 2 ||
              b(el).left < 0 ||
              b(el).right > innerWidth + 1
            )
              over.push([
                el.id || el.textContent.slice(0, 12),
                el.scrollWidth - el.clientWidth,
              ]);
          }
          const wide = $("#zWide"),
            z = $("#zDetailView"),
            s = $("#zStatus"),
            all = $("#zoom").innerText;
          return {
            extra: document.documentElement.scrollWidth - innerWidth,
            over,
            covers: Array.from(
              document.querySelectorAll("#zPicker button"),
            ).filter(
              (el) =>
                getComputedStyle(el).backgroundColor !== "rgba(0, 0, 0, 0)",
            ).length,
            bottom: b(s).bottom,
            order: b(s).top < b(wide).top,
            detail: b(z).width,
            aspect: Math.abs(b(wide).width / b(wide).height - 16 / 9),
            ko: /[가-힣]/.test(all),
            ja: /[ぁ-んァ-ン]/.test(all),
          };
        });
        const id = lang + " " + width + " " + (dark ? "dark" : "light");
        assert.equal(state.extra, 0, id);
        assert.deepEqual(state.over, [], id + " " + JSON.stringify(state.over));
        assert.equal(state.covers, 0, id);
        assert(state.aspect < 0.02 && state.detail > 200, id);
        assert.equal(state.ko, lang === "ko", id);
        assert.equal(state.ja, lang === "ja", id);
        if (width <= 680) assert(state.order && state.bottom < 700, id);
        count++;
      }
    }
  }
  await p.setViewportSize({ width: 1280, height: 880 });
  return count;
}
async function around(p) {
  const selected = p.locator("#zNext");
  const toggle = async (target) => p.click("#z" + target);
  await p.click(control("view", "before"));
  assert.equal(
    await p.getAttribute(control("view", "before"), "aria-pressed"),
    "true",
  );
  await p.click(control("view", "after"));
  const frame = async () =>
    p.evaluate(() =>
      document.querySelector("#zDetailView").toDataURL("image/png").slice(-256),
    );
  const original = await frame();
  await toggle("Masks");
  assert.equal(await p.getAttribute("#zMasks", "aria-pressed"), "false");
  await toggle("Masks");
  assert.equal(await frame(), original);
  for (const id of ["Heat", "Refs", "Extent"]) await toggle(id);
  assert(await p.isVisible("#zRefLegend"));
  await p.click(control("policy", "residual"));
  assert.equal(await p.inputValue("#zRegion"), "4");
  await p.click(control("policy", "center"));
  assert.equal(await p.inputValue("#zRegion"), "7");
  await p.click(control("policy", "all"));
  assert.match(await p.innerText("#zLoads"), /16/);
  await toggle("NextTile");
  assert.equal(await p.inputValue("#zRegion"), "8");
  await p.click(control("tile", 3));
  await p.keyboard.press("ArrowDown");
  assert.equal(await p.inputValue("#zRegion"), "8");
  await p.keyboard.press("ArrowUp");
  assert.equal(await p.inputValue("#zRegion"), "3");
  await toggle("Previous");
  await p.click(control("scene", "16-0"));
  await wait(p);
  await p.click(control("sec", "225"));
  await wait(p);
  await p.click(control("policy", "motion"));
  assert.equal(await p.inputValue("#zRegion"), "6");
  assert.equal(await selected.innerText(), "3");
  await p.click(control("policy", "residual"));
  assert.equal(await p.inputValue("#zRegion"), "5");
  assert.equal(await selected.innerText(), "5");
  await p.click("#zData summary");
  await p.locator("#zBoxTable tbody tr").first().waitFor();
  assert.equal(await p.locator("#zBoxTable tbody tr").count(), 6);
  await p.waitForURL(/policy=residual/);
  await p.reload();
  await wait(p);
  assert.equal(await p.inputValue("#zRegion"), "5");
  assert.equal(await selected.innerText(), "5");
  await p.click("#zWarehouse");
  await p.waitForURL(/warehouse\.html/);
  await p.goBack();
  await wait(p);
  assert.equal(await selected.innerText(), "5");
}
async function permutations(p) {
  const current = () =>
    p.evaluate(() => [
      +document.getElementById("zBase").textContent,
      +document.getElementById("zNext").textContent,
      +document.getElementById("zRegion").value,
    ]);
  await p.goto(entry.href);
  await wait(p);
  let count = 0;
  for (const e of content.examples) {
    await p.click(control("scene", e.camera + "-" + e.render));
    await wait(p);
    await p.click(control("sec", e.frame));
    await wait(p);
    assert.match(
      await p.innerText("#zCaption"),
      new RegExp("C" + String(e.camera).padStart(2, "0")),
    );
    for (const m of [0, 1]) {
      await p.selectOption("#zModel", String(m));
      const d = e.methods[m];
      for (const policy of ["center", "motion", "residual", "all", "learned"]) {
        await p.click(control("policy", policy));
        const j =
          policy === "center"
            ? 7
            : policy === "motion"
              ? e.choice
              : policy === "residual"
                ? d.choice
                : policy === "learned"
                  ? R.route(
                      e.motion,
                      d.sums,
                      d.views[0].boxes,
                      m,
                      coefficients[m],
                    ).choice
                  : 15;
        if (policy === "learned") {
          assert.equal(+(await p.innerText("#zRank .chosen")), j + 1);
          assert.equal(await p.locator("#zRank i").count(), 15);
          assert(await p.isVisible("#zScores"));
        }
        const result = Z.run(e.references, d.views, j, m);
        assert.deepEqual(await current(), [
          result.before,
          result.after,
          j === 15 ? d.choice : j,
        ]);
        count++;
      }
      const configs = await p.evaluate(() => {
        const nums = [];
        for (const el of document.querySelectorAll("#zPicker button")) {
          el.click();
          nums.push([
            +document.querySelector("#zBase").textContent,
            +document.querySelector("#zNext").textContent,
          ]);
        }
        return nums;
      });
      assert.equal(configs.length, 15);
      for (const [j, n] of configs.entries()) {
        const r = Z.run(e.references, d.views, j, m);
        assert.deepEqual(n, [r.before, r.after], e.still + " " + m + " " + j);
        count++;
      }
    }
  }
  return count;
}
async function runModels(p) {
  await p.goto(entry.href);
  await wait(p);
  const update = async () =>
    p.waitForFunction(
      () =>
        document.querySelector("#zStatus")?.hasAttribute("data-live") ===
          true ||
        document.querySelector("#zMessage")?.hasAttribute("data-error"),
      null,
      { timeout: 170000 },
    );
  const ok = async () => {
    await update();
    assert.equal(await p.innerText("#zMessage"), "");
    assert.match(await p.innerText("#zRuntime"), /WASM/);
  };
  const samples = [];
  for (const m of [1, 0]) {
    await p.selectOption("#zModel", String(m));
    await p.click("#zRun");
    await ok();
    samples.push([
      await p.innerText("#zBase"),
      await p.innerText("#zNext"),
      await p.innerText("#zRuntime"),
    ]);
    assert.deepEqual(samples.at(-1).slice(0, 2), m ? ["3", "7"] : ["3", "6"]);
    await p.click("#zReset");
    assert.equal(await p.innerText("#zStatus"), "Precomputed");
    await p.click(control("policy", "learned"));
    const field = async () =>
      p.evaluate(() =>
        ["#zRank .chosen", "#zNext", "#zChoice"].map(
          (q) => document.querySelector(q).textContent,
        ),
      );
    const preview = await field();
    await p.click("#zRun");
    await ok();
    assert.deepEqual(await field(), preview);
    await p.click("#zReset");
    await p.selectOption("#zRegion", "3");
    if (
      (await p.getAttribute(control("policy", "manual"), "aria-pressed")) !==
      "true"
    )
      await p.click(control("policy", "manual"));
    assert(await p.isHidden("#zScores"));
  }
  await p.click("#zRun");
  await p.click(control("scene", "0-1"));
  await wait(p);
  assert.equal(await p.innerText("#zStatus"), "Precomputed");
  assert(await p.isHidden("#zReset"));
  await p.click(control("input", "file"));
  assert(await p.isHidden("#zLink"));
  assert.equal(await p.innerText("#zNext"), "—");
  await p.setInputFiles("#zFile", path.join(media, "c03-75-0.webp"));
  await p.waitForFunction(
    () => document.querySelector("#zRun")?.disabled === false,
  );
  assert(await p.isDisabled(control("policy", "motion")));
  assert(await p.isDisabled(control("policy", "learned")));
  await p.click("#zRun");
  await ok();
  assert.equal(await p.innerText("#zNext"), "6");
  assert(!(await p.isVisible("#zRefs")));
  const still = await p.innerText("#zRuntime");
  await p.setInputFiles("#zFile", path.join(media, "c16.mp4"));
  await p.waitForFunction(() => !document.querySelector("#zPlay").hidden);
  assert.equal(await p.innerText("#zNext"), "—");
  await p.click("#zPlay");
  await p.waitForFunction(
    () => !document.querySelector('[data-policy="motion"]').disabled,
  );
  await p.click(control("policy", "learned"));
  await p.click("#zRun");
  await ok();
  assert(await p.isVisible("#zScores"));
  assert.equal(await p.locator("#zRank .chosen").count(), 1);
  const video = await p.innerText("#zRuntime");
  await p.waitForFunction(() =>
    /Gap/.test(document.querySelector("#zRuntime").textContent),
  );
  await p.evaluate(() => {
    let s = document.querySelector("#zSeek");
    s.value = 450;
    s.dispatchEvent(new Event("input"));
  });
  assert.equal(await p.innerText("#zNext"), "—");
  assert(
    !(await p.locator("#zStatus").evaluate((e) => e.hasAttribute("data-live"))),
  );
  await p.waitForFunction(
    () => !document.querySelector("#zLock").hidden === false,
  );
  await p.click("#zHalt");
  assert(
    await p.evaluate(
      () =>
        document.querySelector("#zVideo").srcObject === null &&
        !document.querySelector("#zVideo").getAttribute("src") &&
        !document.querySelector("#zFile").value,
    ),
  );
  assert(!p.url().includes(".mp4"));
  await p.click(control("input", "camera"));
  assert.equal(await p.evaluate(() => window.testRequests), undefined);
  await p.evaluate(() => {
    window.armCamera = true;
    window.rejectNext = true;
  });
  await p.click("#zConnect");
  await p.waitForFunction(() =>
    document.querySelector("#zMessage").hasAttribute("data-error"),
  );
  assert.equal(await p.evaluate(() => window.testRequests), 1);
  assert(await p.isDisabled("#zRun"));
  assert.equal(await p.innerText("#zNext"), "—");
  let camera = "Denied path only";
  if (
    await p.evaluate(
      () => typeof HTMLCanvasElement.prototype.captureStream === "function",
    )
  ) {
    await p.evaluate(() => {
      window.rejectNext = false;
    });
    await p.click("#zConnect");
    await p.waitForFunction(
      () =>
        !document.querySelector("#zRun").disabled ||
        document.querySelector("#zMessage").hasAttribute("data-error"),
    );
    assert.equal(await p.innerText("#zMessage"), "");
    await p.click("#zRun");
    await ok();
    await p.click("#zRun");
    await p.waitForFunction(
      () => !document.querySelector('[data-policy="learned"]').disabled,
    );
    await p.click(control("policy", "learned"));
    await p.click("#zRun");
    await ok();
    assert(await p.isVisible("#zScores"));
    camera = await p.innerText("#zRuntime");
    await p.evaluate(() =>
      window.testStream.getVideoTracks()[0].dispatchEvent(new Event("ended")),
    );
    await p.waitForFunction(
      () => document.getElementById("zNext").textContent === "—",
    );
    assert(
      await p.evaluate(
        () =>
          !window.testStream.active &&
          document.getElementById("zVideo").srcObject === null,
      ),
    );
    assert(await p.isDisabled("#zRun"));
    assert.equal(await p.locator("#zBoxTable tbody tr").count(), 0);
    const isClear = async () => {
      await p.waitForFunction(
        () =>
          document.querySelector("#zVideo").srcObject === null &&
          !window.testStream.active,
      );
      assert.equal(await p.innerText("#zNext"), "—");
      assert(await p.isDisabled("#zRun"));
      assert.equal(await p.locator("#zBoxTable tbody tr").count(), 0);
    };
    const connect = async () => {
      await p.click("#zConnect");
      await p.waitForFunction(() => !document.querySelector("#zRun").disabled);
    };
    await connect();
    await p.evaluate(() =>
      window.testStream.getVideoTracks()[0].dispatchEvent(new Event("mute")),
    );
    await isClear();
    // Simulate a camera that has stopped presenting frames even as currentTime advances.
    if (
      await p.evaluate(
        () =>
          typeof HTMLVideoElement.prototype.requestVideoFrameCallback ===
          "function",
      )
    ) {
      await p.evaluate(() => {
        const video = document.querySelector("#zVideo"),
          original = video.requestVideoFrameCallback.bind(video);
        video.requestVideoFrameCallback = (fn) =>
          original((now, meta) => {
            if (!window.freezeStream) fn(now, meta);
          });
      });
      await connect();
      await p.evaluate(() => {
        window.freezeStream = true;
      });
      await isClear();
      await p.evaluate(() => {
        window.freezeStream = false;
      });
    }
    // Simulate a stalled camera pipeline after permission was granted.
    await p.evaluate(() => {
      const video = document.querySelector("#zVideo");
      video.play = () => new Promise(() => {});
    });
    await p.click("#zConnect");
    await p.waitForFunction(
      () =>
        window.testStream.active &&
        document.querySelector("#zVideo").srcObject === window.testStream,
    );
    await isClear();
    await p.evaluate(() => {
      delete document.querySelector("#zVideo").play;
    });
    // A late grant after cancellation must stop every track, even if the page is still visible.
    await p.evaluate(() => {
      window.holdPermission = true;
    });
    await p.click("#zConnect");
    await p.waitForFunction(
      () => typeof window.releasePermission === "function",
    );
    await p.click("#zHalt");
    await p.evaluate(() => {
      window.holdPermission = false;
      window.releasePermission();
    });
    await isClear();
    await connect();
    await p.click(control("input", "file"));
    await isClear();
  }
  await p.click(control("input", "sample"));
  await wait(p);
  return { samples, still, video, camera };
}
async function main() {
  const b = await (kit
    ? pw.webkit.launch()
    : pw.chromium.launch({ channel: "chrome" }));
  const p = await b.newPage({
    viewport: { width: 1370, height: 920 },
    colorScheme: "light",
  });
  const errors = [],
    outside = [],
    assets = new Set();
  p.setDefaultTimeout(18000);
  p.on("pageerror", (e) => errors.push(e.message.slice(0, 170)));
  p.on("request", (r) => {
    const u = new URL(r.url());
    if (["data:", "blob:"].includes(u.protocol)) return;
    const extra =
      online &&
      (u.origin === "https://huggingface.co" ||
        u.origin === "https://cdn.jsdelivr.net" ||
        u.hostname.endsWith(".hf.co") ||
        u.hostname.endsWith(".huggingface.co"));
    if (r.method() !== "GET" || (!extra && root.origin !== u.origin))
      outside.push(u.origin);
    assets.add(u.pathname);
  });
  try {
    await p.addInitScript(safeCamera);
    await p.goto(entry.href);
    await wait(p);
    assert.equal(await p.innerText("#zBase"), "3");
    assert.equal(await p.innerText("#zNext"), "7");
    assert.equal(
      await p.locator("#demo-menu #zoom-link").getAttribute("aria-current"),
      "page",
    );
    const layouts = remote ? 1 : await sizes(p);
    if (!remote) await around(p);
    const choices = remote ? 0 : await permutations(p);
    assert(![...assets].some((r) => /\.(wasm|onnx)$/.test(r)));
    assert.equal(await p.evaluate(() => window.testRequests), undefined);
    const direct = ai ? await runModels(p) : null;
    if (!remote) {
      // A link to the learner never opens input files or starts a camera.
      const local = new URL(
        "zoom.html?lang=en&view=local&input=file&start=learned&model=0",
        root,
      );
      const trained = control("policy", "learned");
      await p.goto(local.href);
      await p.waitForSelector("#zFile", { state: "attached" });
      assert(await p.isDisabled(trained));
      assert.equal(await p.evaluate(() => window.testRequests), undefined);
      await p.setInputFiles("#zFile", path.join(media, "c16.mp4"));
      await p.waitForFunction(() => !document.querySelector("#zPlay").hidden);
      await p.click("#zPlay");
      await p.waitForFunction(
        () =>
          document
            .querySelector('[data-policy="learned"]')
            .getAttribute("aria-pressed") === "true",
      );
      assert(await p.isHidden("#zScores"));
      assert(!(await p.isDisabled("#zRun")));
      await p.click(control("policy", "center"));
      assert.equal(await p.getAttribute(trained, "aria-pressed"), "false");
      const broken = "**/outputs/zoom-weights.json*";
      await p.route(broken, (r) =>
        r.fulfill({ status: 200, body: "{}", contentType: "application/json" }),
      );
      await p.goto(entry.href + "&policy=learned");
      await p.waitForFunction(() =>
        document
          .querySelector("#zWhy")
          .textContent.includes("Could not verify"),
      );
      assert(await p.isDisabled("#zRun"));
      assert.equal(await p.innerText("#zNext"), "—");
      await p.click(control("policy", "center"));
      await wait(p);
      await p.unroute(broken);
    }
    for (const source of ["camera", "file"]) {
      const u = new URL(entry);
      u.searchParams.set("view", "local");
      u.searchParams.set("input", source);
      const offset = outside.length;
      await p.goto(u.href);
      await p.waitForSelector(source === "camera" ? "#zConnect" : "#zBrowse");
      assert.equal(await p.evaluate(() => window.testRequests), undefined);
      assert.equal(await p.innerText("#zNext"), "—");
      assert.equal(outside.length, offset);
    }
    assert.deepEqual(errors, []);
    assert.deepEqual(outside, []);
    console.log(
      JSON.stringify({ engine: b.version(), layouts, choices, direct }),
    );
  } finally {
    await b.close();
  }
}
main().catch((e) => {
  console.error((e.stack || e.message).slice(0, 801));
  process.exitCode = 1;
});
