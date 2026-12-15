// Inference on local, published clips. No camera or personal file permissions.
// From the repository root, serve the verified offline "all" or "study" cache.
// node research/check-cadence.cjs http://127.0.0.1:8959/ smoke work/cadence-smoke
const assert = require("node:assert/strict");
const fs = require("node:fs");
const path = require("node:path");
const { createHash } = require("node:crypto");
const { execFileSync } = require("node:child_process");
const { gzipSync } = require("node:zlib");
const { chromium } = require("playwright-core");
const spec = require("./cadence-plan.json");
const root = new URL(process.argv[2] || "http://127.0.0.1:8959/");
const suite = process.argv[3] || "smoke";
const dest = path.resolve(process.argv[4] || "work/cadence-smoke");
assert.equal(root.hostname, "127.0.0.1");
assert.equal(root.pathname, "/");
assert(["smoke", "regression", "matrix", "soak", "crossover"].includes(suite));
const crossover =
  suite === "crossover" ? require("./crossover-plan.json") : null;
assert(
  dest.startsWith(path.resolve("work") + path.sep),
  "Store traces in the ignored work directory",
);
const digest = (f) =>
  createHash("sha256").update(fs.readFileSync(f)).digest("hex");
function sources() {
  return Object.fromEntries(
    [
      "dispatch.html",
      "dispatch.js",
      "dispatch-worker.js",
      "navigation.js",
      "studio.css",
      "cadence.js",
      "cadence-ui.js",
      "cadence.css",
      "telemetry.js",
      "gap.js",
      "gap-head.json",
      "expanded-head.json",
      "scene-policy.js",
      "track.js",
      "visual-live.js",
      "onnx-common.js",
      "browser-models.json",
      "i18n.js",
      "translations.js",
      "public-files.json",
      "media/scenes.json",
      "media/roads.json",
      "media/dispatch.json",
      "media/industrial.json",
      "media/fire-distance.json",
      "offline.py",
      "quickstart.py",
      "research/ort-web.json",
      "research/check-cadence.cjs",
      "research/cadence-plan.json",
      ...(crossover ? ["research/crossover-plan.json"] : []),
      ...Object.keys(spec.models).map((k) => "media/" + k + ".mp4"),
    ].map((f) => [f, digest(f)]),
  );
}
function tasks() {
  const tasks = [];
  const add = (
    provider,
    condition,
    seconds = spec.trialSeconds,
    block = 0,
    check = "",
  ) => {
    const [layout, policy] = condition;
    tasks.push({
      trial: tasks.length + 1,
      provider,
      layout,
      policy,
      seconds,
      block,
      check,
    });
  };
  if (suite === "smoke") {
    for (const m of ["WASM", "WebGPU"]) {
      add(m, ["four", "round"], 10);
      add(m, ["dual", "deadline"], 10);
    }
  }
  if (suite === "regression")
    for (const name of spec.regression)
      add(
        spec.regressionProvider,
        spec.checks[name],
        spec.trialSeconds,
        0,
        name,
      );
  if (suite === "matrix")
    spec.blockOrder.forEach(([provider, reverse], i) => {
      const entries = spec.block.slice();
      if (reverse) entries.reverse();
      entries.forEach((c) => add(provider, c, spec.trialSeconds, i + 1));
    });
  if (crossover)
    spec.blockOrder.forEach(([provider, reverse], i) => {
      const order = crossover.order.slice();
      if (reverse) order.reverse();
      order.forEach((layout) =>
        add(provider, [layout, crossover.policy], spec.trialSeconds, i + 1),
      );
    });
  if (suite === "soak")
    spec.blockOrder.forEach(([provider], i) =>
      add(provider, spec.soak, spec.soakSeconds, i + 1),
    );
  return tasks;
}
function thermal() {
  if (process.platform !== "darwin") return null;
  try {
    const n = Number(
      execFileSync(
        "/usr/bin/osascript",
        [
          "-l",
          "JavaScript",
          "-e",
          "ObjC.import('Foundation');Number($.NSProcessInfo.processInfo.thermalState)",
        ],
        { encoding: "utf8", timeout: 2500 },
      ),
    );
    return ["nominal", "fair", "serious", "critical"][n] || null;
  } catch {
    return null;
  }
}
// The only per-sample fields retained are known labels, local channel slots,
// monotonic times relative to the trial, durations and boolean observations.
function observePage() {
  const cards = [...document.querySelectorAll("#screens article")];
  window.meter = {
    start: null,
    duration: 0,
    seen: [0, 0, 0, 0],
    buf: [],
    cuts: [0, 0, 0, 0],
    discard: [0, 0, 0, 0],
    unexpected: 0,
    hidden: 0,
  };
  const m = window.meter;
  const during = (at) =>
    m.start !== null && at >= m.start && at - m.start < m.duration;
  document.addEventListener("visibilitychange", () => {
    if (during(performance.now()) && document.hidden) m.hidden++;
  });
  addEventListener("vision:boundary", ({ detail: r }) => {
    if (!during(performance.now())) return;
    if (r.reason === "loop") m.cuts[r.channel - 1]++;
    else m.unexpected++;
  });
  addEventListener("vision:discard", ({ detail: r }) => {
    if (!during(performance.now())) return;
    if (r.reason === "boundary") m.discard[r.channel - 1]++;
    else m.unexpected++;
  });
  addEventListener("vision:sample", ({ detail: r }) => {
    const j = r.channel - 1;
    m.seen[j]++;
    if (!during(r.shown)) return;
    const card = cards[j];
    const visible = /#[0-9]+ [0-9]+\.[0-9]+ \//.test(
      card.querySelector(".poseScore").textContent,
    );
    const label = card.querySelector(".motion").dataset.kind;
    const elapsed = (t) => Math.round((t - m.start) * 10000) / 10000;
    m.buf.push([
      r.channel,
      r.media,
      elapsed(r.captured),
      elapsed(r.completed),
      elapsed(r.received),
      elapsed(r.shown),
      r.compute,
      r.provider,
      r.policy,
      r.kind,
      Number(r.loop),
      Number(r.eligible),
      Number(r.held),
      Number(r.sparse),
      Number(r.fresh),
      Number(r.reused),
      Number(visible),
      Number(label === r.kind),
      Number(r.pressure),
      Number(r.limited),
    ]);
  });
}
const fields = [
  "channel",
  "media",
  "captured",
  "completed",
  "received",
  "shown",
  "compute",
  "provider",
  "policy",
  "kind",
  "loop",
  "eligible",
  "held",
  "sparse",
  "fresh",
  "reused",
  "domScore",
  "domLabel",
  "pressure",
  "limited",
];
async function readChunk(chunk) {
  const m = window.meter;
  const ms = () => performance.now() - m.start;
  const target = Math.min(m.duration, chunk);
  while (ms() < target)
    await new Promise((resolve) =>
      setTimeout(resolve, Math.ceil(target - ms())),
    );
  const { cuts, discard, unexpected, hidden } = m;
  return {
    elapsed: ms(),
    rows: m.buf.splice(0),
    checks: {
      cuts,
      discard,
      unexpected,
      hidden,
      stopped: !document.getElementById("start").disabled,
    },
  };
}
async function trial(task) {
  const { layout, policy, seconds, provider } = task;
  const browser = await chromium.launch({ channel: "chrome" });
  const errors = [],
    denied = [],
    graphs = new Set();
  const pageRows = [];
  try {
    const p = await browser.newPage({
      locale: "en-US",
      viewport: { width: spec.config.width, height: spec.config.height },
      serviceWorkers: "block",
      reducedMotion: "reduce",
    });
    p.on("pageerror", (e) => errors.push(e.name));
    await p.context().route("**/*", (r) => {
      const request = r.request(),
        url = new URL(request.url());
      if (
        url.origin !== root.origin ||
        !["GET", "HEAD"].includes(request.method())
      ) {
        denied.push(request.method());
        return r.abort();
      }
      if (url.pathname.endsWith(".onnx")) graphs.add(url.pathname);
      return r.continue();
    });
    const url = new URL(
      "dispatch.html?lang=en&clip=cadence&measure=1&policy=" + policy,
      root,
    );
    await p.goto(url.href);
    await p.waitForSelector("#screens article .src");
    await p.evaluate(observePage);
    const src = p.locator("#screens .src");
    const clips =
      crossover?.layout === layout ? crossover.clips : spec.inputs[layout];
    for (let i = 0; i < 4; i++)
      if ((await src.nth(i).inputValue()) !== (clips[i] || "off"))
        await src.nth(i).selectOption(clips[i] || "off");
    await p.click("#settings");
    await p.setChecked("#normal", layout !== "quarter");
    await p.setChecked("#gpu", provider === "WebGPU");
    await p.click("#settings");
    for (const key of [
      "metadata",
      "recover",
      "evidence",
      "adaptive",
      "visual",
      "gap",
    ])
      assert.equal(await p.isChecked("#" + key), spec.config[key]);
    assert.equal(await p.inputValue("#policy"), policy);
    const active = clips.filter(Boolean);
    const config = await p.locator("#screens article").evaluateAll((cards) =>
      cards.map((card) => {
        const v = card.querySelector("video");
        return [
          card.querySelector(".src").value,
          card.querySelector(".model").value,
          v.playbackRate,
          v.loop,
          v.srcObject === null,
        ];
      }),
    );
    clips.forEach((clip, i) => {
      if (clip)
        assert.deepEqual(config[i], [
          clip,
          spec.models[clip],
          i === 3 && layout === "quarter" ? 0.25 : 1,
          true,
          true,
        ]);
      else assert.equal(config[i][0], "off");
    });
    const thermals = [thermal()];
    await p.click("#start");
    await p.waitForFunction(
      (n) =>
        window.meter.seen[3] >= 3 &&
        document.querySelectorAll('[data-health="fresh"]').length === n,
      active.length,
      { timeout: 100000 },
    );
    assert.equal(graphs.size, new Set(active.map((c) => spec.models[c])).size);
    const hardware = await p.evaluate(async (gpu) => {
      if (!gpu) return null;
      const adapter = await navigator.gpu?.requestAdapter();
      if (!adapter) return null;
      return {
        vendor: adapter.info?.vendor,
        architecture: adapter.info?.architecture,
        fallback: adapter.info?.isFallbackAdapter,
      };
    }, provider === "WebGPU");
    const duration = seconds * 1000;
    await p.evaluate((duration) => {
      if (document.hidden)
        throw new Error("Measurement requires a visible tab");
      meter.duration = duration;
      meter.start = performance.now();
    }, duration);
    let last;
    for (let until = 10000; until < duration + 10000; until += 10000) {
      last = await p.evaluate(readChunk, until);
      pageRows.push(...last.rows);
      assert(!last.checks.stopped, "Worker stopped during measurement");
      if (until % 60000 === 0 || until >= duration) {
        thermals.push(thermal());
        if (seconds >= 1800)
          console.log(
            "  seconds",
            until / 1000,
            "updates",
            pageRows.length,
            "thermal",
            thermals.at(-1),
          );
      }
    }
    await p.click("#stop");
    const erased = await p.evaluate(
      () =>
        [...document.querySelectorAll("video")].every(
          (v) => !v.srcObject && !v.getAttribute("src"),
        ) &&
        !document.querySelector("#events button") &&
        !document.querySelector(".poseScore:not(:empty)") &&
        !document.querySelector("#start").disabled,
    );
    assert(erased);
    assert.deepEqual(denied, []);
    assert.deepEqual(errors, []);
    assert.equal(last.checks.unexpected, 0);
    assert.equal(last.checks.hidden, 0);
    assert(pageRows.length > 0);
    assert(
      pageRows.every(
        (r) =>
          r[8] === policy &&
          r[17] === 1 &&
          r[16] === Number(Boolean(r[14] || r[15])),
      ),
    );
    const labels = [...new Set(pageRows.map((r) => r[7]))];
    const validProvider = labels.length === 1 && labels[0] === provider;
    return {
      task,
      chrome: browser.version(),
      hardware,
      config,
      thermal: thermals,
      graphCount: graphs.size,
      erased,
      blocked: denied.length,
      pageErrors: errors.length,
      labels,
      validProvider,
      ...last.checks,
      fields,
      rows: pageRows,
    };
  } finally {
    await browser.close();
  }
}
async function main() {
  fs.mkdirSync(dest, { recursive: true });
  const jobs = tasks();
  const git = (...args) =>
    execFileSync("git", args, {
      encoding: "utf8",
      stdio: ["ignore", "pipe", "pipe"],
    }).trim();
  let revision = process.env.CADENCE_REVISION;
  if (!revision) {
    try {
      revision = git("rev-parse", "HEAD");
    } catch {
      revision = null;
    }
  }
  const hashes = sources();
  // Allow a pinned, extracted archive to keep running while other pages change.
  if (revision && suite !== "smoke") {
    assert.match(revision, /^[0-9a-f]{40}$/);
    for (const f of Object.keys(hashes))
      assert.equal(
        git("rev-parse", revision + ":" + f),
        git("hash-object", "--no-filters", f),
        f + " differs from the measured revision",
      );
  }
  const inputs = { suite, revision, sources: hashes, jobs };
  const manifest = path.join(dest, "manifest.json");
  if (fs.existsSync(manifest))
    assert.deepEqual(JSON.parse(fs.readFileSync(manifest)), inputs);
  else
    fs.writeFileSync(manifest, JSON.stringify(inputs, null, 2) + "\n", {
      flag: "wx",
    });
  for (const task of jobs) {
    const name = String(task.trial).padStart(2, "0") + ".json.gz";
    const file = path.join(dest, name);
    if (fs.existsSync(file)) {
      console.log("Already measured", name);
      continue;
    }
    assert.deepEqual(
      sources(),
      inputs.sources,
      "Measurement code or clips changed",
    );
    console.log(
      "Trial",
      task.trial,
      "of",
      jobs.length,
      task.provider,
      task.layout,
      task.policy,
      task.seconds + " s",
    );
    const result = await trial(task);
    assert.deepEqual(sources(), inputs.sources);
    const encoded = gzipSync(Buffer.from(JSON.stringify(result)));
    fs.writeFileSync(file + ".partial", encoded, { flag: "wx" });
    fs.renameSync(file + ".partial", file);
    const ch = result.rows.filter((r) => r[0] === 4);
    console.log(
      "  saved",
      name,
      result.labels.join("/"),
      "CH4 visible",
      ch.filter((r) => r[16]).length,
      "of",
      ch.length,
      "new",
      ch.filter((r) => r[14]).length,
      "cuts",
      result.cuts.join("/"),
      "discard",
      result.discard.join("/"),
    );
    if (!result.validProvider)
      console.warn(
        "  Fallback observed. Exclude from per-provider conclusions.",
      );
  }
}
if (require.main === module)
  main().catch((e) => {
    console.error(e);
    process.exitCode = 1;
  });
