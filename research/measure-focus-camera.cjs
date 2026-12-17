// Start the focus-profile loopback server before running this test.
// node research/measure-focus-camera.cjs chrome-gpu my-check [--short]
"use strict";
const fs = require("node:fs"),
  path = require("node:path"),
  assert = require("node:assert/strict");
const { createHash } = require("node:crypto");
const { chromium, webkit } = require("playwright-core");
const plan = require("./focus-camera-plan.json");
const [mode, folder, flag] = process.argv.slice(2);
const root = path.resolve(__dirname, ".."),
  short = flag === "--short";
const PORT = process.env.PORT || "8787";
assert(
  plan.engines.includes(mode) && /^[a-z][a-z0-9_-]{1,48}$/.test(folder || ""),
  "Select a declared mode and a new name in work/",
);
assert(flag === undefined || short);
assert(/^\d{1,5}$/.test(PORT) && +PORT > 0 && +PORT <= 65535);
const base = "http://127.0.0.1:" + PORT + "/",
  gpu = mode.endsWith("-gpu");
const output = path.join(root, "work", folder);
fs.mkdirSync(path.join(root, "work"), { recursive: true });
assert.equal(fs.realpathSync(path.dirname(output)), path.dirname(output));
fs.mkdirSync(output, { mode: 0o700 });
const sha = (bytes) => createHash("sha256").update(bytes).digest("hex");
const digest = (name) => sha(fs.readFileSync(path.join(root, name)));
const expected = Object.fromEntries(
  [
    "focus.html",
    "focus.js",
    "focus-ui.js",
    "focus-runner.js",
    "focus-worker.js",
    "focus-core.js",
    "focus-draw.js",
    "focus-pixels.js",
    "focus-copy.js",
    "focus.css",
    "outputs/focus-assets.json",
    plan.video.input,
  ].map((f) => [f, digest(f)]),
);
assert.equal(
  expected[plan.video.input],
  require("../media/focus-sources.json").sources[0].sha256,
);
const times = short
  ? [8000, 23000, 38000, 56000, 71000, 86000]
  : plan.trialOffsetsMS;
const duration = short ? 105000 : plan.durationMS;
const report = {
  schema: 1,
  short,
  plan: digest("research/focus-camera-plan.json"),
  runner: sha(fs.readFileSync(__filename)),
  inputs: expected,
  mode,
  arch: process.arch,
  platform: process.platform,
  browser: "",
  requests: 0,
  blocked: 0,
  errors: 0,
  trials: [],
  pass: false,
};
function checkpoint() {
  const file = path.join(output, "result.json");
  fs.writeFileSync(file + ".tmp", JSON.stringify(report, null, 2) + "\n", {
    mode: 0o600,
  });
  fs.renameSync(file + ".tmp", file);
}
async function run() {
  const browser =
    mode === "webkit-cpu"
      ? await webkit.launch({ headless: true })
      : await chromium.launch({
          headless: true,
          channel: "chrome",
          args: [
            "--use-fake-device-for-media-stream",
            "--disable-background-networking",
          ],
        });
  try {
    report.browser = browser.version();
    const context = await browser.newContext({
      viewport: { width: 1440, height: 1030 },
      reducedMotion: "reduce",
      acceptDownloads: false,
      serviceWorkers: "block",
    });
    const p = await context.newPage();
    p.setDefaultTimeout(40000);
    p.on("pageerror", (e) => {
      report.errors++;
      console.error(e.name, "in page");
    });
    p.on("websocket", () => {
      report.blocked++;
    });
    await context.route("**/*", (route) => {
      const r = route.request(),
        u = new URL(r.url());
      if (["data:", "blob:"].includes(u.protocol)) return route.continue();
      report.requests++;
      if (
        u.origin !== new URL(base).origin ||
        r.method() !== "GET" ||
        r.postData()
      ) {
        report.blocked++;
        return route.abort();
      }
      return route.continue();
    });
    // Replace capture before any application script can ask for a physical device.
    await p.addInitScript((source) => {
      let feed,
        image,
        generation = 0;
      const state = {
        last: 0,
        updates: 0,
        first: 0,
        maxGap: 0,
        stale: 0,
        unexpected: 0,
        cleared: false,
        paused: false,
        requested: false,
        wrongSource: 0,
        engine: { gpu: 0, cpu: 0 },
        invisible: false,
      };
      const id = (k) => document.getElementById("fl" + k);
      const actual = () =>
        id("StatusTag").dataset.mode === "actual" &&
        !!id("Pins").children.length &&
        !id("Timings").hidden;
      const noResults = () =>
        !id("Pins").children.length &&
        !id("Numbers").children.length &&
        id("Sides").querySelectorAll("[data-state=empty]").length === 2 &&
        id("Timings").hidden &&
        id("StatusTag").dataset.mode !== "actual";
      const blank = () => noResults() && !id("Curtain").hidden;
      async function getUserMedia(config) {
        if (config.audio !== false || !state.requested || feed?.active)
          throw Error("Unexpected capture");
        state.requested = false;
        if (!image) {
          image = new Image();
          image.src = source.input;
          await image.decode();
        }
        const d = document.createElement("canvas");
        d.width = source.width;
        d.height = source.height;
        const g = d.getContext("2d");
        const N = ++generation;
        state.paused = false;
        const stream = (feed = d.captureStream(source.fps));
        const timer = setInterval(
          () => {
            if (N !== generation || !stream.active) {
              clearInterval(timer);
              return;
            }
            if (!state.paused)
              g.drawImage(image, 0, 0, source.width, source.height);
          },
          Math.round(1000 / source.fps),
        );
        return stream;
      }
      Object.defineProperty(navigator, "mediaDevices", {
        value: Object.freeze({ getUserMedia }),
        configurable: false,
      });
      function setup() {
        new MutationObserver(() => {
          if (!actual()) return;
          const now = performance.now();
          state.updates++;
          if (!state.first) state.first = now;
          if (state.last)
            state.maxGap = Math.max(state.maxGap, now - state.last);
          state.last = now;
          if (!id("Share").disabled || location.search.includes("sample="))
            state.wrongSource++;
          state.engine[
            id("Status").textContent.includes("WebGPU") ? "gpu" : "cpu"
          ]++;
        }).observe(id("Timings"), { childList: true });
        const watch = () => {
          // The new unannotated preview becomes visible during a reconnect.
          // Its image is allowed, any prior boxes, scores or timings are not.
          if (
            state.cleared &&
            (!noResults() || (!state.reconnecting && !blank()))
          )
            state.stale++;
          if (state.monitor && !feed?.active) state.unexpected++;
        };
        new MutationObserver(watch).observe(
          id("Viewport").parentElement.parentElement,
          { childList: true, subtree: true, attributes: true },
        );
        setInterval(watch, 100);
      }
      function interrupt(kind) {
        if (!actual() || !feed?.active) throw Error("No active result");
        state.monitor = false;
        state.last = 0;
        const start = performance.now(),
          track = feed.getVideoTracks()[0];
        if (kind === "stop") track.stop();
        else if (kind === "hidden") {
          state.invisible = true;
          Object.defineProperty(document, "hidden", {
            value: true,
            configurable: true,
          });
          document.dispatchEvent(new Event("visibilitychange"));
        } else if (kind === "stalled") state.paused = true;
        else if (kind === "disabled") track.enabled = false;
        else if (kind === "freeze") document.dispatchEvent(new Event("freeze"));
        else throw Error("Unknown interruption");
        return new Promise((resolve) => {
          const poll = () => {
            const elapsed = performance.now() - start;
            if (!feed.active && blank()) {
              state.cleared = true;
              resolve(Math.ceil(elapsed));
            } else if (elapsed > 6000) resolve(-1);
            else setTimeout(poll, 20);
          };
          poll();
        });
      }
      function restore() {
        if (state.invisible) {
          delete document.hidden;
          state.invisible = false;
          document.dispatchEvent(new Event("visibilitychange"));
        }
        return !feed.active && blank();
      }
      function prepare() {
        if (state.first && (!state.cleared || !blank() || feed.active))
          throw Error("Stale data before reconnect");
        state.reconnecting = true;
        state.requested = true;
        return performance.now();
      }
      function start() {
        if (
          id("Pins").children.length ||
          !id("Timings").hidden ||
          !feed?.active ||
          actual()
        )
          throw Error("Stale data in preview");
        state.reconnecting = false;
        state.cleared = false;
        state.monitor = true;
        state.last = 0;
      }
      function result() {
        const { updates, maxGap, stale, unexpected, wrongSource, engine } =
          state;
        return {
          elapsedMS: Math.round(performance.now() - state.first),
          updates,
          maxGapMS: Math.round(maxGap),
          stale,
          unexpected,
          wrongSource,
          engine,
        };
      }
      window.testFeed = {
        setup,
        prepare,
        interrupt,
        restore,
        start,
        actual,
        blank,
        result,
      };
    }, plan.video);
    await p.goto(base + "focus.html?lang=en&sample=road&slot=4");
    await p.waitForSelector("#flStatusTag[data-mode=replayTag]");
    await p.locator("#flGPU").setChecked(gpu);
    await p.evaluate(() => testFeed.setup());
    const connect = async () => {
      const started = await p.evaluate(() => testFeed.prepare());
      await p.click("#flCamera");
      await p.waitForSelector("#flStatusTag[data-mode=preview]");
      await p.waitForFunction(
        () =>
          !document.getElementById("flRun").disabled &&
          document.getElementById("flCurtain").hidden,
      );
      await p.evaluate(() => testFeed.start());
      await p.click("#flRun");
      await p.waitForFunction(() => testFeed.actual());
      return Math.ceil(await p.evaluate((t) => performance.now() - t, started));
    };
    const update = async () => {
      report.summary = await p.evaluate(() => testFeed.result());
      checkpoint();
      const { stale, unexpected, wrongSource } = report.summary;
      assert.equal(
        report.blocked + report.errors + stale + unexpected + wrongSource,
        0,
        "Check stale results, page and network",
      );
      return report.summary;
    };
    report.startMS = await connect();
    await update();
    console.log(
      mode,
      report.browser,
      short ? "short harness check" : "30 minutes",
      report.startMS,
      "ms to first result",
    );
    const until = async (ms) => {
      for (;;) {
        const gap = ms - (await update()).elapsedMS;
        if (gap <= 0) return;
        await p.waitForTimeout(Math.min(gap, 15000));
      }
    };
    for (const [i, at] of times.entries()) {
      await until(at);
      const kind = plan.interruptions[i];
      const before = await update();
      const clearMS = await p.evaluate((k) => testFeed.interrupt(k), kind);
      const row = {
        kind,
        atMS: before.elapsedMS,
        priorUpdates: before.updates,
        clearMS,
      };
      report.trials.push(row);
      checkpoint();
      assert(
        clearMS >= 0 && clearMS <= plan.clearByMS[kind],
        "Did not clear in time",
      );
      assert(await p.evaluate(() => testFeed.restore()));
      await p.waitForTimeout(plan.observeAfterMS);
      assert(await p.evaluate(() => testFeed.blank()));
      row.recoverMS = await connect();
      assert(row.recoverMS <= plan.recoverByMS, "Reconnect took too long");
      const current = await update();
      assert(current.updates > row.priorUpdates);
      console.log(i + 1, kind, clearMS, row.recoverMS, current.updates);
    }
    await until(duration);
    const end = await update();
    assert(
      end.elapsedMS >= duration &&
        end.engine[gpu ? "gpu" : "cpu"] > 0 &&
        end.engine.gpu + end.engine.cpu === end.updates,
    );
    for (const [name, hash] of Object.entries(expected))
      assert.equal(
        digest(name),
        hash,
        "A measured input changed during the run",
      );
    report.pass = true;
    console.log("Completed", JSON.stringify(end));
  } finally {
    checkpoint();
    await browser.close();
  }
}
run().catch((e) => {
  console.error(e.stack?.slice(0, 520));
  process.exitCode = 1;
});
