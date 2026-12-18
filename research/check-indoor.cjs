// Exercise real excerpt decoding and replay, in-tab fits, and optional ONNX runs.
"use strict";
const assert = require("node:assert/strict");
const pw = require("playwright-core");
const study = require("../outputs/indoor-study.json");
const clips = require("../outputs/indoor-media.json").clips;
const traces = require("../outputs/indoor-traces.json");
const report = study.passes[0];
const site = new URL(process.argv[2] || "http://127.0.0.1:8787/");
const local = /^http:\/\/127\.0\.0\.1:\d+\/$/.test(site.href);
assert(
  local ||
    site.href === "https://aetherion-dt.github.io/aetherion-edge-vision/",
);
const WK = process.env.ENGINE === "webkit",
  infer = process.env.INFER === "1",
  gpu = process.env.GPU === "1" && !WK;
const quick = process.env.QUICK === "1" || !local;
const here = (part) =>
  new URL("plume.html?view=indoor&lang=ko" + part, site).href;
const metrics = {
  layouts: 0,
  anchors: 0,
  models: 0,
  rows: 0,
  comparisons: 0,
  subsets: 0,
};
const issues = [];
async function loaded(p) {
  await p.waitForFunction(() =>
    document.querySelector(
      "#inPlay:not(:disabled),#plBoot button,#inMediaStatus button",
    ),
  );
  assert.equal(
    await p.locator("#plBoot button,#inMediaStatus button").count(),
    0,
  );
  await p.waitForSelector("#inImage");
}
async function readyFrame(p, n) {
  await p.waitForFunction((v) => {
    const play = document.getElementById("inPlay"),
      input = document.getElementById("inFilmTime");
    return play && !play.disabled && +input.value === v;
  }, n);
}
async function geometry(p, lang, tag) {
  const result = await p.evaluate(() => {
    const lab = document.querySelector("#inLab");
    const cut = [];
    const text = lab.innerText;
    const nodes = document.querySelectorAll(
      "#plume :is(div,button,a,label,summary,h1,h2,h3,p,span,strong,b,output,small,section)",
    );
    for (const el of nodes) {
      if (
        !el.clientWidth ||
        !el.clientHeight ||
        el.classList.contains("inTrack")
      )
        continue;
      const box = el.getBoundingClientRect();
      if (
        el.scrollWidth > el.clientWidth + 2 ||
        box.left < -1 ||
        box.right > innerWidth + 1 ||
        (el.scrollHeight > el.clientHeight + 2 &&
          getComputedStyle(el).overflowY === "hidden")
      )
        cut.push([
          el.id || el.className || el.tagName,
          el.scrollWidth - el.clientWidth,
          el.innerText?.slice(0, 20),
        ]);
    }
    const overlap = (a, b) => {
      const x = lab.querySelector(a),
        y = lab.querySelector(b);
      if (!x.offsetWidth || !y.offsetWidth) return false;
      const A = x.getBoundingClientRect(),
        B = y.getBoundingClientRect();
      return (
        A.right > B.left + 1 &&
        A.bottom > B.top + 1 &&
        A.left < B.right - 1 &&
        A.top < B.bottom - 1
      );
    };
    if (
      overlap("#inSceneTitle", "#inMagnify") ||
      overlap("#inVideoMode", "#inBoxes") ||
      overlap("#inQuickScores", ".inQuickMenu")
    )
      cut.push("overlap");
    return {
      lang: document.documentElement.lang,
      leak: /[가-힣]/.test(text),
      invalid: /undefined|NaN|\{\d+\}|\bInfinity\b/.test(text),
      width: innerWidth,
      over: document.documentElement.scrollWidth - innerWidth,
      cut: cut.slice(0, 4),
    };
  });
  if (
    result.lang !== lang ||
    result.leak !== (lang === "ko") ||
    result.invalid ||
    result.over > 1 ||
    result.cut.length
  )
    issues.push([tag, result]);
  metrics.layouts++;
}
async function layouts(p, tag) {
  const sizes = quick
    ? [375, 1380]
    : [
        320, 345, 360, 375, 390, 414, 442, 512, 620, 680, 753, 800, 880, 930,
        990, 1030, 1100, 1101, 1153, 1192, 1240, 1280, 1366, 1440, 1520, 1664,
        1920,
      ];
  for (const lang of ["ja", "en", "ko"]) {
    await p.selectOption("#demo-menu #locale", lang);
    await p.waitForFunction((x) => document.documentElement.lang === x, lang);
    for (const width of sizes) {
      await p.setViewportSize({ width, height: width < 640 ? 760 : 922 });
      await p.evaluate(
        () =>
          new Promise((resolve) =>
            requestAnimationFrame(() => requestAnimationFrame(resolve)),
          ),
      );
      await geometry(p, lang, tag);
    }
  }
  await p.setViewportSize({ width: 1400, height: 950 });
}
async function charts(p) {
  const out = await p.evaluate(() => {
    const get = (id) => document.getElementById("in" + id);
    function select(id, value) {
      const n = get(id);
      n.value = value;
      n.dispatchEvent(new Event("change", { bubbles: true }));
    }
    const results = [];
    for (const cutoff of [1000, 2500, 5000]) {
      select("Cut", cutoff);
      for (const option of get("Method").options) {
        select("Method", option.value);
        for (const i of [0, 1]) {
          select("Rule", i);
          const read = (key) => Number.parseInt(get(key).textContent);
          results.push({
            cutoff,
            method: option.value,
            rule: i,
            counts: [read("Pos"), read("Neg")],
            values: Array.from(
              get("Choices").querySelectorAll("button"),
              (b) => [+b.dataset.index, +b.dataset.on],
            ),
          });
        }
      }
    }
    select("Method", "viewer");
    select("Rule", 1);
    select("Cut", 2500);
    const sessions = [];
    for (const b of get("Choices").querySelectorAll("button")) {
      b.click();
      sessions.push([
        +b.dataset.index,
        get("RecordTitle").textContent,
        get("Slot").max,
        get("ToClip").hidden,
      ]);
    }
    get("Gap").click();
    const missing = [...get("LogSignals").querySelectorAll("strong")].map(
      (v) => v.textContent,
    );
    return { results, sessions, missing, slot: get("Slot").value };
  });
  for (const v of out.results) {
    const agg = report.presence[v.cutoff][v.method];
    assert.deepEqual(
      v.counts,
      ["material", "control"].map((g) => agg[g][v.rule].marked),
    );
    assert.equal(v.values.length, 33);
    for (const [i, m] of v.values)
      assert.equal(m, report.sessions[i].marks[v.cutoff][v.method][v.rule]);
  }
  assert.equal(out.results.length, 30);
  metrics.comparisons = out.results.length;
  assert.deepEqual(out.missing, Array(6).fill("—"));
  assert.equal(out.slot, "51");
  assert.equal(out.sessions.length, 33);
  for (const [j, title, max, hidden] of out.sessions) {
    const row = report.sessions[j];
    assert(title.includes(row.id));
    assert.equal(+max + 1, row.scheduled);
    assert.equal(hidden, !clips.some((k) => k.id === row.id));
  }
  metrics.rows = out.sessions.length;
  await p.click("#inBack");
  assert(await p.locator("#inWarn").isHidden());
  await p.click("#inNext");
  assert(await p.locator("#inWarn").isVisible());
  await p.click("#inTiming summary");
  for (let k = 0; k < 6; k++) {
    await p.selectOption("#inChannel", String(k));
    assert(!/undefined|NaN/.test(await p.textContent("#inCorrelations")));
  }
  await p.click("#inCompare summary");
  assert.match(await p.textContent("#inParity"), /132/);
  await p.click("#inPresets button[data-fit=C]");
  assert.equal(await p.locator("#inTable [data-win=lower]").count(), 4);
  await p.click("#inDays [data-date='4']");
  assert.equal(await p.locator("#inTable button").count(), 4);
  await p.click("#inDays [data-date='10']");
  await p.click("#inBlank");
  assert.equal(await p.locator("#inTable button").count(), 24);
  await p.click("#inRevert");
  const count = await p.evaluate(() => {
    const byID = (id) => document.getElementById("in" + id);
    const inputs = Array.from(byID("Inputs").querySelectorAll("input"));
    if (inputs.length !== 7) throw Error("Input count");
    let n = 0;
    // Gray codes change one input at a time. Never cross the all-off state.
    byID("Presets").querySelector('[data-fit="C"]').click();
    let last = 1;
    for (let i = 1; i < 128; i++) {
      const mask = i ^ (i >> 1),
        bit = mask ^ last;
      if (bit) inputs[Math.log2(bit)].click();
      const now = inputs.reduce((a, b, k) => a + (b.checked ? 1 << k : 0), 0);
      if (
        now !== mask ||
        byID("Table").querySelectorAll("button").length !== 30 ||
        byID("Metrics").innerText.includes("NaN")
      )
        throw Error("Subset " + i);
      if ((mask & (mask - 1)) === 0 && !inputs[Math.log2(mask)].disabled)
        throw Error("Empty inputs allowed");
      last = mask;
      n++;
    }
    byID("Revert").click();
    return n;
  });
  assert.equal(count, 127);
  metrics.subsets = count;
  assert.equal(await p.locator("#inTable [data-win=higher]").count(), 30);
  assert.match(await p.textContent("#inSchedule"), /28/);
  await p.locator("#inTable button").last().click();
  await p.locator("#inPairDetails button").first().click();
  assert.match(await p.textContent("#inRecordTitle"), /R33/);
  await p.click("#inGap");
  await p.click("#inToClip");
  await readyFrame(p, clips[0].samples[2].frame);
  await p.click("#inFullLog");
  assert.equal(await p.inputValue("#inSlot"), "51");
  await p.click("#inToClip");
  await readyFrame(p, clips[0].samples[2].frame);
}
async function preview(p) {
  for (const [i, c] of clips.entries()) {
    if (quick && i > 1) break;
    await p.click(`#inClips [data-take="${i}"]`);
    await loaded(p);
    const trace = traces.records.find((k) => k.id === c.id);
    for (const [k, a] of c.samples.entries()) {
      await p.click(`#inFilmAnchors button[data-index="${k}"]`);
      await readyFrame(p, a.frame);
      const d = await p.evaluate(() => {
        const read = (id) =>
          [...document.querySelectorAll(id + " strong")].map((z) =>
            z.textContent.replaceAll(",", ""),
          );
        return [
          document.getElementById("inSceneTitle").textContent,
          read("#inSensorRows"),
          read("#inScores"),
        ];
      });
      assert(d[0].includes(c.id));
      assert.deepEqual(
        d[1],
        trace.sensor[a.slot]?.map(String) || Array(6).fill("—"),
      );
      assert.deepEqual(
        d[2],
        trace.camera[a.slot].slice(6, 8).map((n) => (n / 1e4).toFixed(3)),
      );
      metrics.anchors++;
    }
  }
  await p.click('#inClips [data-take="0"]');
  await readyFrame(p, clips[0].samples[1].frame);
  const mark = +(await p.inputValue("#inFilmTime"));
  await p.click("#inPlay");
  await p.waitForFunction(
    (n) => +document.getElementById("inFilmTime").value > n + 1,
    mark,
  );
  await p.click("#inPlay");
  await p.evaluate(() => {
    const el = document.getElementById("inFilmTime");
    for (const n of [8, 14, 252, 20, 126, 3, 109, 300]) {
      el.value = n;
      el.dispatchEvent(new Event("input"));
    }
  });
  await readyFrame(p, 300);
  await p.click("#inPlay");
  await p.waitForFunction(() => {
    const v = +document.getElementById("inFilmTime").value;
    return v > 0 && v < 300;
  });
  await p.click("#inPlay");
  await p.click('#inFilmAnchors [data-index="1"]');
  await readyFrame(p, 175);
  await p.click("#inMagnify");
  assert.equal(await p.getAttribute("#inMagnify", "aria-pressed"), "true");
  await p.click("#inMagnify");
}
async function actual(p) {
  await p.selectOption("#inEngine", gpu ? "gpu" : "cpu");
  async function run() {
    await p.click("#inQuickRun");
    await p.waitForFunction(
      () =>
        !document.getElementById("inResults").hidden ||
        document.getElementById("inProgress").dataset.error === "true",
      null,
      { timeout: 160000 },
    );
    assert(
      await p.locator("#inResults").isVisible(),
      await p.textContent("#inProgress"),
    );
    const values = await p.locator("#inResults strong").allTextContents();
    assert.equal(values.length, 4);
    assert(values.every((n) => /^[01]\.\d{4}$/.test(n) && Number(n) <= 1));
    const devices = await p
      .locator("#inResults button small")
      .allTextContents();
    assert(
      devices.every((v) => v === "WASM" || (gpu && v === "WebGPU + WASM")),
    );
    console.log(
      (await p.textContent("#inSceneTitle")).slice(0, 3),
      await p.inputValue("#inModels"),
      values.join(" "),
      Array.from(new Set(devices)).join("/"),
    );
    const scores = async () => p.locator("#inQuickScores b").allTextContents();
    assert.deepEqual(await scores(), [values[0], values[2]]);
    const image = async () =>
      p.evaluate(() => {
        const canvas = document.getElementById("inImage");
        return window.PlumeCore.sha(
          canvas.getContext("2d").getImageData(0, 0, 1280, 720).data,
        );
      });
    const painted = await image();
    await p.click("#inBoxes");
    if ([values[0], values[2]].some((x) => +x >= 0.25))
      assert.notEqual(painted, await image());
    else assert.equal(painted, await image());
    await p.click("#inBoxes");
    assert.equal(painted, await image());
    await p.click("#inMagnify");
    assert.deepEqual(await scores(), [values[1], values[3]]);
    assert.notEqual(painted, await image());
    metrics.models += 4;
  }
  await run();
  if (!quick) {
    await p.click("#demo-menu #theme");
    await layouts(p, "results");
    await p.click("#demo-menu #theme");
  }
  await p.click('#inResults button[data-view="full"]');
  assert.equal(await p.getAttribute("#inMagnify", "aria-pressed"), "false");
  await p.click("#inPlay");
  await p.waitForFunction(() => document.getElementById("inResults").hidden);
  await p.click("#inPlay");
  if (quick) return;
  for (const [i, c] of clips.entries()) {
    if (i === 0) continue;
    await p.click(`#inClips [data-take="${i}"]`);
    await readyFrame(p, c.samples[c.focus].frame);
    await p.selectOption("#inModels", String(i === 2 ? 1 : i === 4 ? 2 : 0));
    await run();
  }
  await p.click("#inAnalyze");
  await p.click("#inCancel");
  await p.click('#inClips [data-take="0"]');
  await readyFrame(p, 175);
  assert(await p.locator("#inResults").isHidden());
}
async function failure(p) {
  const clip = "**/media/indoor/r15.mp4";
  const damage = (route) => route.fulfill({ status: 200, body: "incomplete" });
  await p.route(clip, damage);
  await p.click('#inClips [data-take="2"]');
  await p.waitForSelector("#inMediaStatus button");
  assert(await p.isDisabled("#inQuickRun"));
  await p.unroute(clip, damage);
  await p.click("#inMediaStatus button");
  await loaded(p);
  await p.click("#inMagnify");
  await p.waitForFunction(
    () =>
      location.search.includes("zoom=2") &&
      location.search.includes("take=R15"),
  );
  await p.click("#plTabs [data-tab='local']");
  await p.waitForURL("**/plume.html?lang=ko&view=local");
  await p.goBack();
  await loaded(p);
  assert.match(await p.textContent("#inSceneTitle"), /R15/);
  assert.equal(await p.getAttribute("#inMagnify", "aria-pressed"), "true");
  await p.goto(
    here(
      "&record=R22&slot=51&camera=0&sensors=3&day=4&blank=0&secret=omit#inLog",
    ),
  );
  await loaded(p);
  await p.waitForFunction(() => !location.search.includes("secret"));
  assert(await p.isVisible("#inWarn"));
  assert(!(await p.isChecked("#inCamera")));
  assert.equal(await p.locator("#inInputs input:checked").count(), 2);
  assert.equal(await p.locator("#inTable button").count(), 4);
  assert(!(await p.isChecked("#inBlank")));
  await p.selectOption("#demo-menu #locale", "ja");
  assert.match(await p.getAttribute("#inGuide", "href"), /indoor\.ja\.md$/);
  assert.match(await p.getAttribute("#plGuide", "href"), /indoor\.ja\.md$/);
  assert(await p.isVisible("#inWarn"));
  await p.route("**/outputs/indoor-traces.json", damage);
  await p.goto(here(""));
  await p.waitForSelector("#plBoot button");
  assert.equal(await p.locator("#inLab").count(), 0);
}
async function main() {
  const browser = await (WK
    ? pw.webkit.launch()
    : pw.chromium.launch({ channel: "chrome" }));
  try {
    const p = await browser.newPage({
      reducedMotion: "reduce",
      serviceWorkers: "block",
      viewport: { width: 1400, height: 950 },
    });
    p.setDefaultTimeout(16000);
    const hops = [];
    let allowed = false;
    p.on("pageerror", (e) => issues.push(e.message));
    p.on("request", (r) => {
      const x = new URL(r.url());
      if (!["http:", "https:"].includes(x.protocol)) return;
      if (r.method() !== "GET" && r.method() !== "HEAD")
        issues.push(r.method());
      if (
        !allowed &&
        (x.origin !== site.origin ||
          /\.(onnx|wasm)$|plume-worker/.test(x.pathname))
      )
        issues.push(x.pathname);
      if (local && x.origin !== site.origin) issues.push("network escape");
      if (x.pathname.endsWith(".mp4")) hops.push(x.pathname);
    });
    await p.addInitScript(() => {
      Object.defineProperty(navigator, "mediaDevices", {
        value: {
          getUserMedia: () => {
            throw Error("Camera request");
          },
        },
      });
      Object.defineProperty(window, "localStorage", {
        configurable: true,
        get() {
          throw new DOMException("Disabled", "SecurityError");
        },
      });
    });
    await p.goto(here("&play=1&run=1&webcam=1&unknown=yes"));
    await loaded(p);
    assert.equal(hops.length, 1);
    assert(hops[0].endsWith(clips[0].path));
    assert.equal(await p.getAttribute("#plIndoorOpen", "aria-pressed"), "true");
    assert(await p.isHidden("#inResults"));
    console.log("testing", browser.version());
    await preview(p);
    if (!quick) await charts(p);
    await layouts(p, "base");
    if (infer) {
      allowed = true;
      await actual(p);
      allowed = false;
    }
    if (local && !quick) await failure(p);
    if (issues.length) console.log(JSON.stringify(issues.slice(0, 6)));
    assert.equal(issues.length, 0);
    console.log("OK", browser.version(), JSON.stringify(metrics));
  } finally {
    await browser.close();
  }
}
main().catch((e) => {
  console.error(e);
  if (issues.length) console.error(JSON.stringify(issues.slice(0, 4)));
  process.exitCode = 1;
});
