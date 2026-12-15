// Official input is the all-profile loopback server. No camera or user files.
// node research/measure-workers.cjs http://127.0.0.1:8787/ my-run
const assert = require("node:assert/strict");
const fs = require("node:fs");
const path = require("node:path");
const { createHash } = require("node:crypto");
const { execFileSync } = require("node:child_process");
const { chromium } = require("playwright-core");
const plan = require("./worker-plan.json");
// Add --endurance after the work directory name to run four 30-minute sessions.
if (require.main === module) {
  assert(
    process.argv.length <= 5 &&
      (!process.argv[4] || process.argv[4] === "--endurance"),
  );
}
const endurance =
  process.argv[4] === "--endurance"
    ? require("./worker-endurance-plan.json")
    : null;
if (endurance) {
  assert.equal(endurance.durationMS, 1800000);
  assert.equal(endurance.windowMS, plan.durationMS);
  assert.deepEqual(
    endurance.assignments.map(({ block, feeds, workers }) => [
      block,
      feeds,
      workers,
    ]),
    [
      [1, "1234", 1],
      [1, "1234", 2],
      [2, "1234", 2],
      [2, "1234", 1],
    ],
  );
}
const schedule = endurance
  ? endurance.assignments
  : plan.blocks.flatMap((block, i) =>
      block.flatMap((pair) => {
        const [feeds, sequence] = pair.split(":");
        assert(plan.feeds.includes(feeds) && ["12", "21"].includes(sequence));
        return Array.from(sequence, (n) => ({
          feeds,
          workers: Number(n),
          block: i + 1,
        }));
      }),
    );
assert.equal(schedule.length, endurance ? 4 : 56);
const ids = schedule.map(({ feeds, workers }) => feeds + "-" + workers);
assert.deepEqual(ids, ids.slice().reverse());
const spec = {
  ...require("./frame-clock-plan.json"),
  durationMS: endurance ? endurance.durationMS : plan.durationMS,
  warmupEach: plan.warmupEach,
};
assert.deepEqual(spec.models, plan.channels);
const models = require("../browser-models.json");
const runtime = require("./ort-web.json");
const root = new URL(process.argv[2] || "http://127.0.0.1:8787/");
assert.equal(root.href, root.origin + "/");
assert.equal(root.protocol, "http:");
assert.equal(root.hostname, "127.0.0.1");
const run = process.argv[3] || "worker-study";
assert.match(run, /^[a-z][a-z0-9-]{0,39}$/);
const dest = path.resolve("work", run);
const names = [
  "research/frame-clock-plan.json",
  "research/measure-workers.cjs",
  ...(endurance ? ["research/worker-endurance-plan.json"] : []),
  "research/slot-plan.json",
  "research/worker-plan.json",
  "research/slot_windows.py",
  "worker-test.js",
  "worker-test.css",
  "research/opportunity-plan.json",
  "research/ort-web.json",
  "slot-order.js",
  "slot-order.css",
  "quickstart.py",
  "offline.py",
  "browser-models.json",
  "dispatch.html",
  "dispatch.js",
  "dispatch-worker.js",
  "dispatch-review.js",
  "frame-clock.js",
  "frame-clock.css",
  "navigation.js",
  "studio.css",
  "i18n.js",
  "translations.js",
  "fall-player.js",
  "fall-review-labels.js",
  "fall-review.css",
  "track.js",
  "visual-live.js",
  "telemetry.js",
  "onnx-common.js",
  "scene-policy.js",
  "cadence.js",
  "cadence-ui.js",
  "cadence.css",
  "gap.js",
  "gap-head.json",
  "expanded-head.json",
  "gap-summary.json",
  "expanded-report.json",
  "outputs/dispatch.json",
  "media/dispatch.json",
  "media/scenes.json",
  "media/industrial.json",
  "media/roads.json",
  "media/fire-distance.json",
  "media/distance.json",
  ...spec.clips.map((k) => "media/" + k + ".mp4"),
  ...spec.clips.map((k) => "media/" + k + ".jpg"),
].sort();
const hash = (data) => createHash("sha256").update(data).digest("hex");
const sources = () =>
  Object.fromEntries(names.map((n) => [n, hash(fs.readFileSync(n))]));
const expected = new Map([
  ...Object.entries(runtime).map(([k, v]) => ["/runtime/" + k, v]),
  ...spec.models.map((k) => ["/weights/" + models[k][0], models[k][1]]),
]);

function observe({ spec, feeds, workers }) {
  const enabled = (n) => feeds.includes(String(n));
  const zero = [0, 0, 0, 0];
  const trial = {
    ready: zero.slice(),
    rows: [],
    cuts: zero.slice(),
    discards: zero.slice(),
    samples: 0,
    stale: 0,
    wrong: 0,
    hidden: Number(document.hidden),
    start: null,
  };
  const minimum = zero.slice(),
    seen = zero.slice();
  if (spec.durationMS > 60000) {
    trial.minutes = Array.from({ length: spec.durationMS / 60000 }, () => ({
      cuts: zero.slice(),
      discards: zero.slice(),
    }));
  }
  function observed(kind, index) {
    const now = performance.now();
    if (!active(now)) return;
    trial[kind][index]++;
    if (trial.minutes) {
      trial.minutes[Math.floor((now - trial.start) / 60000)][kind][index]++;
    }
  }
  window.clockTrial = trial;
  for (const method of ["enumerateDevices", "getUserMedia"]) {
    if (navigator.mediaDevices)
      navigator.mediaDevices[method] = async () => {
        trial.wrong++;
        throw new Error("No camera in a public-clip measurement");
      };
  }
  const active = (t) =>
    trial.start !== null &&
    t >= trial.start &&
    t < trial.start + spec.durationMS;
  const us = (t) => Math.round((t - trial.start) * 1e3);
  document.addEventListener("visibilitychange", () => {
    if (document.hidden) trial.hidden++;
  });
  window.addEventListener("vision:boundary", ({ detail: r }) => {
    if (r.reason === "loop" && r.channel >= 1 && r.channel <= 4) {
      const i = r.channel - 1;
      observed("cuts", i);
      minimum[i] = Math.max(minimum[i], seen[i] + 1);
    } else if (active(performance.now())) trial.wrong++;
  });
  window.addEventListener("vision:discard", ({ detail: r }) => {
    observed("discards", r.channel - 1);
  });
  window.addEventListener("vision:sample", ({ detail: r }) => {
    if (active(r.shown)) trial.samples++;
  });
  window.addEventListener("vision:frameclock", ({ detail: r }) => {
    const i = r.channel - 1;
    if (
      !enabled(r.channel) ||
      r.worker !== (workers === 2 && r.channel === 4 ? 2 : 1) ||
      r.provider !== spec.config.provider ||
      r.policy !== "round" ||
      r.limited
    )
      trial.wrong++;
    if (r.segment < Math.max(seen[i], minimum[i])) trial.stale++;
    seen[i] = r.segment;
    trial.ready[i]++;
    if (!active(r.shown)) return;
    const cards = document.querySelectorAll("#screens article");
    const card = cards[i],
      label = card.querySelector(".motion").dataset.kind;
    const visible = /#[0-9]+ [0-9]+\.[0-9]+ \//.test(
      card.querySelector(".poseScore").textContent,
    );
    const geometry = [...cards].every((c, j) => {
      if (!enabled(j + 1))
        return (
          !c.querySelector("video").hasAttribute("src") &&
          c.querySelector(".src").value === "off"
        );
      if (
        c.querySelector(".src").value !== spec.clips[j] ||
        c.querySelector(".model").value !== spec.models[j]
      )
        return false;
      const v = c.querySelector("video"),
        b = v.getBoundingClientRect();
      return (
        !v.srcObject &&
        v.currentSrc ===
          new URL("media/" + spec.clips[j] + ".mp4", location.href).href &&
        b.width > 0 &&
        b.height > 0 &&
        b.left >= 0 &&
        b.right <= innerWidth &&
        b.top >= 0 &&
        b.bottom <= innerHeight &&
        v.playbackRate === 1
      );
    });
    if (
      cards.length !== 4 ||
      !geometry ||
      r.frameUS === null ||
      label !== r.kind ||
      visible !== (r.kind === "new" || r.kind === "reused") ||
      innerWidth !== spec.config.viewport[0] ||
      innerHeight !== spec.config.viewport[1]
    )
      trial.wrong++;
    trial.rows.push([
      r.channel,
      r.segment,
      Math.round(r.media * 1e6),
      r.frameUS,
      us(r.captured),
      us(r.completed),
      us(r.received),
      us(r.shown),
      r.kind,
      Number(r.eligible),
      r.worker,
    ]);
  });
}

async function trial({ feeds, workers, block }, slot) {
  const enabled = (i) => feeds.includes(String(i + 1));
  const workerURLs = [];
  const b = await chromium.launch({ channel: "chrome" });
  const errors = [],
    assets = new Set();
  try {
    const [width, height] = spec.config.viewport;
    const p = await b.newPage({
      locale: "en-US",
      viewport: { width, height },
      serviceWorkers: "block",
      reducedMotion: "reduce",
    });
    p.on("pageerror", (e) => errors.push(e.name));
    p.on("worker", (w) => workerURLs.push(w.url()));
    p.on("response", (r) => {
      if (r.status() >= 400) errors.push("resource " + r.status());
    });
    await p.context().route("**/*", (r) => {
      const req = r.request(),
        u = new URL(req.url());
      if (u.origin !== root.origin || !["GET", "HEAD"].includes(req.method())) {
        errors.push("network");
        return r.abort();
      }
      if (/^\/(weights|runtime)\//.test(u.pathname)) {
        if (!expected.has(u.pathname)) {
          errors.push("unknown asset");
          return r.abort();
        }
        assets.add(u.pathname);
      } else if (!names.includes(u.pathname.slice(1))) {
        errors.push("unexpected local resource " + u.pathname);
        return r.abort();
      }
      return r.continue();
    });
    await p.addInitScript(observe, { spec, feeds, workers });
    const params = new URLSearchParams({
      lang: "en",
      clip: "cadence",
      study: "workers",
      clock: "1",
      measure: "1",
      feeds,
      workers,
      block,
    });
    await p.goto(new URL("dispatch.html?" + params, root).href);
    await p.waitForSelector("#frameClock[open] button");
    await p.waitForSelector("#workerLab");
    assert.equal(await p.inputValue("#wkFeeds"), feeds);
    assert.equal(await p.inputValue("#wkTime"), "frame");
    assert.equal(await p.locator("#wkBoard>div").count(), feeds.length);
    await p.addStyleTag({
      content:
        "html,body{scroll-behavior:auto!important;overflow-anchor:none!important}#frameClock .fc-display{min-height:160px!important}#workerLab{min-height:470px!important}",
    });
    assert.equal(await p.inputValue("#policy"), "round");
    for (const k of [
      "gap",
      "adaptive",
      "visual",
      "recover",
      "evidence",
      "metadata",
    ])
      assert.equal(await p.isChecked("#" + k), spec.config[k], k);
    assert.equal(await p.isChecked("#gpu"), false);
    assert.equal(await p.isChecked("#normal"), true);
    const cards = await p.locator("#screens article").evaluateAll((items) =>
      items.map((el) => {
        const v = el.querySelector("video");
        return [
          el.querySelector(".src").value,
          v.hasAttribute("src") ? el.querySelector(".model").value : null,
          v.loop,
          v.muted,
          v.playbackRate,
        ];
      }),
    );
    assert.deepEqual(
      cards,
      spec.clips.map((k, i) => [
        enabled(i) ? k : "off",
        enabled(i) ? spec.models[i] : null,
        true,
        true,
        spec.config.speed,
      ]),
    );
    await p.click("#start");
    await p.waitForFunction(
      ({ n, feeds }) =>
        clockTrial.ready.every((c, i) =>
          feeds.includes(String(i + 1)) ? c >= n : !c,
        ) &&
        document.querySelectorAll('[data-health="fresh"]').length ===
          feeds.length,
      { n: spec.warmupEach, feeds },
      { timeout: 90000 },
    );
    assert.deepEqual(errors, []);
    assert.deepEqual(
      [...assets].filter((s) => s.startsWith("/weights/")).sort(),
      spec.models
        .filter((k, i) => enabled(i))
        .map((k) => "/weights/" + models[k][0])
        .sort(),
    );
    assert.deepEqual(
      workerURLs,
      Array(workers).fill(new URL("dispatch-worker.js", root).href),
    );
    assert.ok([...assets].some((p) => p.endsWith(".wasm")));
    await p.evaluate(() => {
      const vs = document.querySelectorAll("#screens video");
      const top = vs[0].getBoundingClientRect().top,
        bottom = vs[3].getBoundingClientRect().bottom;
      window.scrollBy({
        top: (top + bottom - innerHeight) / 2,
        behavior: "instant",
      });
    });
    await p.waitForTimeout(plan.settleMS);
    console.log("Measuring", slot, feeds, workers);
    // Progress stays local. Do not poll the DOM or change the trial clock.
    let pulse;
    if (endurance) {
      const boot = Date.now();
      pulse = setInterval(
        () =>
          console.log(
            "Elapsed minutes",
            slot,
            Math.floor((Date.now() - boot) / 60000),
          ),
        300000,
      );
      pulse.unref();
    }
    const observations = await p
      .evaluate(async (ms) => {
        const trial = window.clockTrial;
        trial.start = performance.now();
        while (performance.now() < trial.start + ms) {
          await new Promise((resolve) =>
            setTimeout(
              resolve,
              Math.ceil(trial.start + ms - performance.now()),
            ),
          );
        }
        const { rows, cuts, discards, stale, wrong, hidden, samples } = trial;
        return {
          rows,
          cuts,
          discards,
          stale,
          wrong,
          hidden,
          samples,
          ...(trial.minutes ? { minutes: trial.minutes } : {}),
          running:
            document.getElementById("start").disabled &&
            document.getElementById("frameClock").open,
        };
      }, spec.durationMS)
      .finally(() => clearInterval(pulse));
    if (endurance) {
      assert.equal(observations.minutes.length, 30);
      for (const field of ["cuts", "discards"])
        for (let i = 0; i < 4; i++)
          assert.equal(
            observations.minutes.reduce((n, m) => n + m[field][i], 0),
            observations[field][i],
          );
    }
    await p.click("#stop");
    await p.waitForFunction(() =>
      [...document.querySelectorAll("#wkBoard .wk-main")].every(
        (el) => el.textContent === "—",
      ),
    );
    for (let i = 0; p.workers().length && i < 40; i++)
      await p.waitForTimeout(50);
    assert.equal(p.workers().length, 0);
    const cleared = await p.evaluate(
      () =>
        [...document.querySelectorAll("#screens video")].every(
          (v) => !v.srcObject && !v.getAttribute("src"),
        ) &&
        !document.querySelector(
          "#events button,#frameClock dd,.poseScore:not(:empty)",
        ) &&
        !document.querySelector("#start").disabled,
    );
    assert(cleared && observations.running);
    assert.deepEqual(errors, []);
    assert.equal(observations.samples, observations.rows.length);
    for (const k of ["stale", "wrong", "hidden"])
      assert.equal(observations[k], 0, k);
    assert.equal(
      new Set(observations.rows.map((r) => r[0])).size,
      feeds.length,
    );
    const last = [-Infinity, -Infinity, -Infinity];
    for (const row of observations.rows) {
      const worker = row[10];
      assert.equal(worker, workers === 2 && row[0] === 4 ? 2 : 1);
      assert(row[4] >= last[worker], "Two jobs on one worker");
      last[worker] = row[7];
    }
    for (const r of observations.rows) {
      const us = r[3];
      assert(
        Number.isSafeInteger(us) &&
          us >= 0 &&
          us % (1e6 / spec.fps) === 0 &&
          us < spec.frames[r[0] - 1] * (1e6 / spec.fps),
      );
    }
    return {
      slot,
      feeds,
      workers,
      block,
      chrome: b.version(),
      assets: [...assets].sort(),
      cleared,
      ...observations,
    };
  } finally {
    await b.close();
  }
}

async function main() {
  assert.equal(process.cwd(), path.resolve(__dirname, ".."));
  const pre = path.resolve("work");
  assert.equal(fs.realpathSync(pre), pre);
  if (!fs.existsSync(dest)) fs.mkdirSync(dest, { mode: 0o700 });
  assert.equal(fs.realpathSync(dest), dest);
  const sourceSHA256 = sources();
  let revision = null;
  if (fs.existsSync(".git")) {
    revision = execFileSync("git", ["rev-parse", "HEAD"], {
      encoding: "utf8",
    }).trim();
    assert.match(revision, /^[a-f0-9]{40}$/);
    assert.equal(
      execFileSync("git", ["status", "--porcelain", "--", ...names], {
        encoding: "utf8",
      }),
      "",
      "Commit source changes before measuring",
    );
  }
  const manifest = {
    schema: 1,
    revision,
    sourceSHA256,
    platform: process.platform,
    arch: process.arch,
  };
  function save(name, object) {
    fs.writeFileSync(path.join(dest, name), JSON.stringify(object) + "\n", {
      flag: "wx",
      mode: 0o600,
    });
  }
  function read(name) {
    const absolute = path.join(dest, name);
    assert.equal(fs.realpathSync(absolute), absolute);
    return JSON.parse(fs.readFileSync(absolute, "utf8"));
  }
  if (!fs.existsSync(path.join(dest, "manifest.json")))
    save("manifest.json", manifest);
  assert.deepEqual(read("manifest.json"), manifest);
  // offline.py serves these exact substitutions in its all-model profile.
  function served(name) {
    if (!/\.(js|html)$/.test(name)) return sourceSHA256[name];
    let text = fs
      .readFileSync(name, "utf8")
      .replaceAll(
        "https://cdn.jsdelivr.net/npm/onnxruntime-web@1.22.0/dist/",
        root.origin + "/runtime/",
      );
    if (name === "onnx-common.js")
      text = text.replaceAll(
        "https://huggingface.co/",
        root.origin + "/weights/",
      );
    if (name.endsWith(".html"))
      text = text.replaceAll("<title>", "<title>[Offline] ");
    return hash(text);
  }
  const webFiles = new Map(
    names
      .filter((n) => !n.startsWith("research/") && !n.endsWith(".py"))
      .map((n) => ["/" + n, served(n)]),
  );
  for (const [key, digest] of [...expected, ...webFiles]) {
    const response = await fetch(new URL(key, root), { redirect: "error" });
    assert(response.ok, "Check the all-profile offline server");
    assert.equal(
      hash(Buffer.from(await response.arrayBuffer())),
      digest,
      "Asset digest mismatch for " + key,
    );
  }
  const runs = [];
  for (const [index, cell] of schedule.entries()) {
    const slot = index + 1,
      name = "trial-" + slot + ".json";
    if (!fs.existsSync(path.join(dest, name))) {
      const result = await trial(cell, slot);
      assert.deepEqual(sources(), sourceSHA256);
      save(name, result);
    }
    const result = read(name);
    assert.equal(result.slot, slot);
    for (const [k, v] of Object.entries(cell)) assert.equal(result[k], v);
    runs.push(result);
    console.log(
      "Validated trial",
      slot,
      cell.feeds,
      cell.workers,
      result.samples,
    );
  }
  const study = { ...manifest, runs };
  if (!fs.existsSync(path.join(dest, "runs.json"))) save("runs.json", study);
  assert.deepEqual(read("runs.json"), study);
  console.log("Review the measurements in work/" + run + "/runs.json");
}
// The exported trial supports short, unsaved harness checks.
module.exports = { trial, schedule };
if (require.main === module)
  main().catch((e) => {
    console.error(
      e.message.slice(0, 400),
      e.stack.split("\n").find((s) => s.includes("at trial")) || "",
    );
    process.exitCode = 1;
  });
