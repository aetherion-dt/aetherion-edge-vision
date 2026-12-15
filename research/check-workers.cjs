// Browser integration checks only. Use offline.py serve --profile all.
// Two real WASM workers first. Worker failures and late replies are injected separately.
const assert = require("node:assert/strict");
const { chromium } = require("playwright-core");
const plan = require("./worker-plan.json");
const clips = require("./frame-clock-plan.json").clips;
const root = new URL(process.argv[2] || "http://127.0.0.1:8787/");
assert.equal(root.href, root.origin + "/");
assert.equal(root.protocol, "http:");
assert.equal(root.hostname, "127.0.0.1");

async function main() {
  const b = await chromium.launch({ channel: "chrome" });
  const errors = [];
  try {
    const c = await b.newContext({
      viewport: { width: 1440, height: 1024 },
      locale: "en-US",
      reducedMotion: "reduce",
      serviceWorkers: "block",
    });
    await c.route("**/*", (route) => {
      const req = route.request();
      if (
        new URL(req.url()).origin !== root.origin ||
        !["GET", "HEAD"].includes(req.method())
      ) {
        errors.push("unexpected network request");
        return route.abort();
      }
      return route.continue();
    });
    await c.addInitScript(() => {
      window.workerCalls = 0;
      window.res = [];
      for (const k of ["getUserMedia", "enumerateDevices"])
        navigator.mediaDevices[k] = async () => {
          workerCalls++;
          throw Error("No device access in this mode");
        };
      addEventListener("vision:sample", ({ detail: d }) =>
        res.push([d.channel, d.worker, d.provider, d.policy]),
      );
    });
    const p = await c.newPage();
    p.on("pageerror", (e) => errors.push(e.name));
    p.on("response", (r) => {
      if (r.status() >= 400) errors.push(r.status());
    });
    p.setDefaultTimeout(18000);
    const setup = (feeds, workers) =>
      root.href +
      "dispatch.html?clip=cadence&study=workers&feeds=" +
      feeds +
      "&workers=" +
      workers +
      "&measure=1&lang=en";
    const empty = async () => {
      await p.waitForFunction(
        () =>
          !document.getElementById("start").disabled &&
          [...document.querySelectorAll(".wk-main")].every(
            (el) => el.textContent === "—",
          ),
      );
      assert.equal(await p.evaluate(() => workerCalls), 0);
    };
    // No access to camera controls, user files or an unintended WebGPU mode.
    for (const feeds of plan.feeds) {
      for (const n of [1, 2]) {
        await p.goto(
          setup(feeds, n) + "&policy=reserve&provider=WebGPU&compare=live",
        );
        await p.waitForSelector("#workerLab");
        assert.equal(await p.inputValue("#wkFeeds"), feeds);
        assert.equal(await p.inputValue("#policy"), "round");
        assert.equal(await p.locator("#wkBoard>div").count(), feeds.length);
        assert.equal(
          await p.locator("#screens .wk-off").count(),
          4 - feeds.length,
        );
        assert.equal(
          await p.locator("#wkBoard [data-worker='2']").count(),
          n - 1,
        );
        assert.equal(p.workers().length, 0);
        assert.deepEqual(
          await p
            .locator("#screens .src")
            .evaluateAll((es) => es.map((e) => e.value)),
          clips.map((k, i) => (feeds.includes(String(i + 1)) ? k : "off")),
        );
        assert.equal(
          await p
            .locator("#screens :is(.src,.model,input[type=file]):enabled")
            .count(),
          0,
        );
        assert.equal(await p.isChecked("#gpu"), false);
        assert.equal(await p.isChecked("#visual"), false);
        assert.equal(await p.isChecked("#metadata"), true);
        await empty();
      }
    }
    await p.goto(setup("1234", 2));
    await p.waitForSelector("#workerLab");
    await p.click("#start");
    await p.waitForFunction(
      () =>
        res.length > 50 &&
        [...document.querySelectorAll("#wkBoard strong")].every((el) =>
          el.textContent.endsWith("%"),
        ),
      null,
      { timeout: 120000 },
    );
    assert.equal(p.workers().length, 2);
    assert.deepEqual(
      new Set(await p.evaluate(() => res.map((r) => r[0]))),
      new Set([1, 2, 3, 4]),
    );
    assert.equal(
      await p.evaluate(() =>
        res.every(
          ([ch, w, provider, policy]) =>
            w === (ch === 4 ? 2 : 1) &&
            provider === "WASM" &&
            policy === "round",
        ),
      ),
      true,
    );
    const first = await p.evaluate(() => res.length);
    for (const k of ["ko", "ja", "en"]) {
      await p.selectOption("#locale", k);
      assert.equal(
        new URL(
          await p.locator("#wkResults").getAttribute("href"),
          root,
        ).searchParams.get("lang"),
        k,
      );
    }
    await p.selectOption("#wkTime", "playhead");
    await p.waitForFunction((n) => res.length >= n + 8, first);
    assert.equal(p.workers().length, 2);
    assert.equal(new URL(p.url()).searchParams.get("basis"), "playhead");
    await p.click("#stop");
    await empty();
    await p.selectOption("#wkFeeds", "14");
    await p.click("#wkApply");
    await p.waitForSelector("#workerLab");
    assert.equal(await p.inputValue("#wkFeeds"), "14");
    assert.equal(await p.inputValue("#wkTime"), "playhead");
    await p.click("#wkModes a:first-child");
    await p.waitForSelector("#wkModes a:first-child[aria-current]");
    assert.equal(await p.inputValue("#wkFeeds"), "14");
    // User links intentionally leave diagnostics off. Enable them again only here.
    assert.equal(new URL(p.url()).searchParams.has("measure"), false);
    await p.goto(setup("14", 1));
    await p.waitForSelector("#workerLab");
    await p.click("#start");
    await p.waitForFunction(() => res.length > 14, null, { timeout: 120000 });
    assert.equal(p.workers().length, 1);
    assert.equal(
      await p.evaluate(() =>
        res.every(([ch, w]) => [1, 4].includes(ch) && w === 1),
      ),
      true,
    );
    await p.click("#stop");
    await empty();
    console.log(
      "14 configurations and real WASM on four and two public clips passed.",
    );

    // Inject a failure into each lane in turn. A late ready from the first
    // generation must never schedule work in the replacement generation.
    await p.addInitScript(() => {
      window.probes = [];
      window.Worker = class {
        constructor() {
          probes.push(this);
          this.sent = [];
        }
        postMessage(data) {
          this.sent.push(data.key);
          data.frame?.close();
        }
        terminate() {
          this.closed = true;
        }
        answer(data) {
          this.onmessage({ currentTarget: this, data });
        }
      };
    });
    await p.goto(setup("1234", 2));
    for (let i = 0; i < 2; i++) {
      await p.click("#start");
      await p.waitForFunction(
        (n) =>
          probes.length === n &&
          probes.slice(-2).every((a) => a.sent.length > 0),
        2 * (i + 1),
      );
      await p.evaluate(
        (at) => probes.slice(-2)[at].answer({ error: "Test interruption" }),
        i,
      );
      await empty();
      assert.equal(await p.evaluate(() => probes.every((x) => x.closed)), true);
    }
    await p.click("#start");
    await p.waitForFunction(
      () =>
        probes.length === 6 && probes.slice(-2).every((a) => a.sent.length > 0),
    );
    assert.equal(
      await p.evaluate(() => {
        const a = probes.slice(-2),
          counts = a.map((q) => q.sent.length);
        probes.slice(0, 4).forEach((q) => q.answer({ ready: true }));
        return (
          !res.length &&
          a.every((q, i) => !q.closed && q.sent.length === counts[i])
        );
      }),
      true,
    );
    await p.evaluate(() => document.dispatchEvent(new Event("freeze")));
    await empty();
    assert.equal(await p.evaluate(() => probes.every((x) => x.closed)), true);
    assert.deepEqual(errors, []);
    console.log(
      "Failure in each worker, stale messages, freeze and cleanup passed with simulated workers.",
    );
  } finally {
    await b.close();
  }
}
main().catch((e) => {
  console.error(e);
  process.exitCode = 1;
});
