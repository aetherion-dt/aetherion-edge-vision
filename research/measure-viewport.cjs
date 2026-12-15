// Four public clips in a foreground, loopback-only Chrome session.
// node research/measure-viewport.cjs http://127.0.0.1:8787/ viewport-study
const assert = require("node:assert/strict");
const fs = require("node:fs");
const path = require("node:path");
const { createHash } = require("node:crypto");
const { execFileSync } = require("node:child_process");
const { chromium } = require("playwright-core");
const plan = require("./viewport-plan.json");
const spec = require("./frame-clock-plan.json");
const firstStudy = require("./frame-clock-runs.json");
const models = require("../browser-models.json");
const runtime = require("./ort-web.json");
const site = new URL(process.argv[2] || "http://127.0.0.1:8787/");
assert.equal(site.href, site.origin + "/");
assert.equal(site.protocol, "http:");
assert.equal(site.hostname, "127.0.0.1");
const code = process.argv[3] || "viewport-study";
assert.match(code, /^[a-z][a-z0-9-]{0,39}$/);
const dest = path.resolve("work", code);
const sha = (b) => createHash("sha256").update(b).digest("hex");
const digest = (name) => sha(fs.readFileSync(name));
const dependencies = Object.keys(firstStudy.sourceSHA256);
function checkFiles() {
  assert.equal(digest("research/frame-clock-runs.json"), plan.firstStudySHA256);
  for (const k of dependencies)
    assert.equal(digest(k), firstStudy.sourceSHA256[k], k);
}
const expected = new Map([
  ...Object.entries(runtime).map(([k, h]) => ["/runtime/" + k, h]),
  ...spec.models.map((k) => ["/weights/" + models[k][0], models[k][1]]),
]);

function observer({ plan, spec }) {
  const zero = () => [0, 0, 0, 0];
  const study = (window.viewportTest = {
    seen: zero(),
    hidden: Number(document.hidden),
    wrong: 0,
    stale: 0,
  });
  const lowerBound = zero();
  const prev = zero();
  document.addEventListener("visibilitychange", () => {
    if (document.hidden) study.hidden++;
  });
  function block(t) {
    const m = study.current;
    return m && m.start <= t && t < m.start + plan.blockMS ? m : null;
  }
  addEventListener("vision:boundary", ({ detail: r }) => {
    const m = block(performance.now());
    if (r.reason === "loop") {
      const i = r.channel - 1;
      if (m) m.cuts[i]++;
      lowerBound[i] = Math.max(lowerBound[i], prev[i] + 1);
    } else if (m) study.wrong++;
  });
  addEventListener("vision:discard", ({ detail: r }) => {
    const m = block(performance.now());
    if (m) m.discards[r.channel - 1]++;
  });
  addEventListener("vision:sample", ({ detail: r }) => {
    const m = block(r.shown);
    if (m) m.samples++;
  });
  addEventListener("vision:frameclock", ({ detail: r }) => {
    const i = r.channel - 1;
    if (
      r.policy !== plan.policy ||
      r.provider !== spec.config.provider ||
      r.limited
    )
      study.wrong++;
    if (r.segment < Math.max(prev[i], lowerBound[i])) study.stale++;
    prev[i] = r.segment;
    study.seen[i]++;
    const m = block(r.shown);
    if (!m) return;
    const us = (t) => Math.round((t - m.start) * 1000);
    m.rows.push([
      r.channel,
      r.segment,
      Math.round(r.media * 1e6),
      r.frameUS,
      us(r.captured),
      us(r.completed),
      us(r.received),
      us(r.shown),
      r.kind,
    ]);
    const flags = study.rectangles();
    if (!flags.every((val, i) => val === plan.expectedVisible[m.condition][i]))
      m.geometryErrors++;
    m.checks++;
  });
  study.rectangles = () => {
    const rects = [...document.querySelectorAll("#screens video")].map((el) =>
      el.getBoundingClientRect(),
    );
    if (
      rects.length !== 4 ||
      innerWidth !== plan.viewport[0] ||
      innerHeight !== plan.viewport[1]
    )
      return [-1];
    return rects.map((r) => {
      if (r.height <= 0 || r.width <= 0 || r.left < 0 || r.right > innerWidth)
        return -1;
      if (r.top >= 0 && r.bottom <= innerHeight) return 1;
      return r.bottom <= 0 || r.top >= innerHeight ? 0 : -1;
    });
  };
  study.measure = async (condition) => {
    const delay = (t) => new Promise((resolve) => setTimeout(resolve, t));
    const until = async (t) => {
      while (performance.now() < t)
        await delay(Math.ceil(t - performance.now()));
    };
    const vs = document.querySelectorAll("#screens video");
    const top = vs[0].getBoundingClientRect(),
      bottom = vs[3].getBoundingClientRect();
    const middle = (top.bottom + bottom.top) / 2;
    const target =
      condition === "all"
        ? (top.top + bottom.bottom - innerHeight) / 2
        : condition === "bottom"
          ? middle
          : middle - innerHeight;
    window.scrollBy({ top: target, behavior: "instant" });
    await until(performance.now() + plan.settleMS);
    const visibility = study.rectangles();
    const m = (study.current = {
      condition,
      visibility,
      checks: 0,
      geometryErrors: 0,
      cuts: zero(),
      discards: zero(),
      samples: 0,
      rows: [],
      start: performance.now(),
    });
    await until(m.start + plan.blockMS);
    study.current = null;
    const { start, ...result } = m;
    return result;
  };
}
async function session(slot, order) {
  const b = await chromium.launch({ channel: "chrome" });
  const errors = [],
    assets = new Set();
  try {
    const [width, height] = plan.viewport;
    const p = await b.newPage({
      locale: "en-US",
      viewport: { width, height },
      serviceWorkers: "block",
      reducedMotion: "reduce",
    });
    p.on("pageerror", (e) => errors.push(e.name));
    p.on("response", (r) => {
      if (r.status() >= 400) errors.push("status " + r.status());
    });
    await p.context().route("**/*", (r) => {
      const req = r.request(),
        u = new URL(req.url());
      if (u.origin !== site.origin || !["GET", "HEAD"].includes(req.method())) {
        errors.push("nonlocal request");
        return r.abort();
      }
      if (/^\/(weights|runtime)\//.test(u.pathname)) {
        if (!expected.has(u.pathname)) {
          errors.push("unexpected asset");
          return r.abort();
        }
        assets.add(u.pathname);
      }
      return r.continue();
    });
    await p.addInitScript(observer, { plan, spec });
    await p.goto(
      new URL(
        "dispatch.html?lang=en&clip=cadence&layout=four&clock=1&measure=1&policy=round",
        site,
      ).href,
    );
    await p.waitForSelector("#frameClock[open] button");
    await p.addStyleTag({
      content: `html,body{scroll-behavior:auto!important;overflow-anchor:none!important}#frameClock .fc-display{min-height:${plan.minimumClockPanelHeight}px!important}`,
    });
    for (const k of [
      "gap",
      "adaptive",
      "recover",
      "visual",
      "evidence",
      "metadata",
    ])
      assert.equal(await p.isChecked("#" + k), spec.config[k]);
    assert.equal(await p.inputValue("#policy"), plan.policy);
    assert.equal(await p.isChecked("#gpu"), false);
    assert.equal(await p.isChecked("#normal"), true);
    const assignments = await p
      .locator("#screens article")
      .evaluateAll((cards) =>
        cards.map((c) => {
          const v = c.querySelector("video");
          return [
            c.querySelector(".src").value,
            c.querySelector(".model").value,
            v.playbackRate,
            v.loop,
            v.muted,
          ];
        }),
      );
    assert.deepEqual(
      assignments,
      spec.clips.map((k, i) => [k, spec.models[i], 1, true, true]),
    );
    await p.click("#start");
    await p.waitForFunction(
      (n) =>
        viewportTest.seen.every((c) => c >= n) &&
        document.querySelectorAll('[data-health="fresh"]').length === 4,
      plan.warmupEach,
      { timeout: 90000 },
    );
    assert.equal(
      [...assets].filter((k) => k.startsWith("/weights/")).length,
      4,
    );
    assert([...assets].some((k) => k.endsWith(".wasm")));
    const blocks = [];
    for (const condition of order) {
      console.log("Start", slot, condition);
      const r = await p.evaluate((k) => viewportTest.measure(k), condition);
      assert.deepEqual(r.visibility, plan.expectedVisible[condition]);
      assert.equal(r.checks, r.samples);
      assert.equal(r.geometryErrors, 0, "Viewport classification changed");
      assert.equal(r.rows.length, r.samples);
      assert.equal(new Set(r.rows.map((x) => x[0])).size, 4);
      assert.deepEqual(errors, []);
      blocks.push(r);
      console.log("Checked", slot, condition, r.samples);
    }
    const checks = await p.evaluate(() => ({
      hidden: viewportTest.hidden,
      wrong: viewportTest.wrong,
      stale: viewportTest.stale,
      running:
        document.getElementById("start").disabled &&
        document.getElementById("frameClock").open,
    }));
    assert.deepEqual(checks, { hidden: 0, wrong: 0, stale: 0, running: true });
    await p.click("#stop");
    const cleared = await p.evaluate(
      () =>
        !document.querySelector(
          "#frameClock dd,#events button,.poseScore:not(:empty)",
        ) &&
        [...document.querySelectorAll("#screens video")].every(
          (v) => !v.srcObject && !v.getAttribute("src"),
        ) &&
        !document.getElementById("start").disabled,
    );
    assert(cleared);
    assert.deepEqual(errors, []);
    return {
      slot,
      chrome: b.version(),
      assets: [...assets].sort(),
      ...checks,
      cleared,
      blocks,
    };
  } finally {
    await b.close();
  }
}

async function main() {
  assert.equal(process.cwd(), path.resolve(__dirname, ".."));
  assert.equal(fs.realpathSync("work"), path.resolve("work"));
  if (!fs.existsSync(dest)) fs.mkdirSync(dest, { mode: 0o700 });
  assert.equal(fs.realpathSync(dest), dest);
  const listed = [
    "research/viewport-plan.json",
    "research/measure-viewport.cjs",
  ];
  checkFiles();
  const sourceSHA256 = Object.fromEntries(listed.map((k) => [k, digest(k)]));
  let revision = null;
  if (fs.existsSync(".git")) {
    revision = execFileSync("git", ["rev-parse", "HEAD"], {
      encoding: "utf8",
    }).trim();
    assert.match(revision, /^[a-f0-9]{40}$/);
    assert.equal(
      execFileSync("git", ["status", "--porcelain", "--", ...listed], {
        encoding: "utf8",
      }),
      "",
    );
  }
  const manifest = {
    schema: 1,
    revision,
    platform: process.platform,
    arch: process.arch,
    baseStudy: plan.firstStudySHA256,
    sourceSHA256,
  };
  const file = (name) => path.join(dest, name + ".json");
  function load(name) {
    assert.equal(fs.realpathSync(file(name)), file(name));
    return JSON.parse(fs.readFileSync(file(name), "utf8"));
  }
  function save(name, obj) {
    fs.writeFileSync(file(name), JSON.stringify(obj) + "\n", {
      mode: 0o600,
      flag: "wx",
    });
  }
  if (!fs.existsSync(file("manifest"))) save("manifest", manifest);
  assert.deepEqual(load("manifest"), manifest);
  for (const [k, hash] of expected) {
    const response = await fetch(new URL(k, site), { redirect: "error" });
    assert(response.ok, "Check the offline all profile");
    assert.equal(sha(Buffer.from(await response.arrayBuffer())), hash);
  }
  const sessions = [];
  for (const [i, order] of plan.orders.entries()) {
    const name = "session-" + (i + 1);
    if (!fs.existsSync(file(name))) {
      const data = await session(i + 1, order);
      checkFiles();
      for (const k of listed) assert.equal(digest(k), sourceSHA256[k]);
      save(name, data);
    }
    const data = load(name);
    assert.equal(data.slot, i + 1);
    assert.deepEqual(
      data.blocks.map((b) => b.condition),
      order,
    );
    sessions.push(data);
  }
  const report = { ...manifest, sessions };
  if (!fs.existsSync(file("runs"))) save("runs", report);
  assert.deepEqual(load("runs"), report);
  console.log("Completed", sessions.length, "sessions in work/" + code);
}
main().catch((e) => {
  console.error(e.message.slice(0, 500));
  process.exitCode = 1;
});
