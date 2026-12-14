// Low-duty, time-based Chromium soak. Keeps one worker pair alive across seeks.
// Usage: node research/check-endurance.cjs http://127.0.0.1:8787/ minutes cadenceSeconds report.jsonl [transformer|source]
const { chromium } = require("playwright-core");
const fs = require("node:fs");
const assert = require("node:assert/strict");
const url = new URL(process.argv[2] || "http://127.0.0.1:8787/");
const minutes = Number(process.argv[3] || 1),
  cadence = Number(process.argv[4] || 10);
const file = process.argv[5] || "work/evidence/checks/endurance.jsonl";
const plan = process.argv[6] || "transformer";
assert.ok(["transformer", "source"].includes(plan));
assert.equal(url.hostname, "127.0.0.1");
assert.ok(Number.isFinite(minutes) && minutes > 0 && minutes <= 600);
assert.ok(Number.isFinite(cadence) && cadence >= 2 && cadence <= 60);
const fd = fs.openSync(file, "wx");
const put = (row) => fs.writeSync(fd, JSON.stringify(row) + "\n");
const delay = (ms) => new Promise((resolve) => setTimeout(resolve, ms));
(async () => {
  const b = await chromium.launch({ channel: "chrome" });
  try {
    const p = await b.newPage({
      locale: "en-US",
      viewport: { width: 1280, height: 860 },
    });
    p.setDefaultTimeout(16000);
    const blocked = [],
      errors = [];
    await p.route("**/*", (r) => {
      const req = r.request(),
        u = new URL(req.url());
      if (u.origin !== url.origin || !["GET", "HEAD"].includes(req.method())) {
        blocked.push(u.origin);
        return r.abort();
      }
      return r.continue();
    });
    p.on("pageerror", (e) => errors.push(e.name));
    await p.goto(new URL("?clip=mdina&plan=" + plan, url).href);
    assert.equal(await p.inputValue("#plan"), plan);
    await p.click("#dual");
    await p.waitForFunction(
      () => parseInt(document.querySelector("#progressPair").textContent) >= 2,
      null,
      { timeout: 90000 },
    );
    await p.locator("#film").evaluate((el) => el.pause());
    const start = Date.now(),
      end = start + minutes * 60000;
    put({
      kind: "setup",
      plan,
      minutes,
      cadence,
      browser: b.version(),
      start: new Date(start).toISOString(),
      provider: "WASM",
      clip: "mdina",
    });
    let counter = 0,
      last = 0,
      skipped = 0,
      violations = 0;
    while (Date.now() < end) {
      let seq = Math.floor((Date.now() - start) / (1000 * cadence));
      if (seq > counter) {
        skipped += seq - counter;
        counter = seq;
      }
      const shot = (counter * 7 + 2) % 40;
      const t = Date.now();
      await p.locator("#seek").evaluate((el, i) => {
        el.value = String(i);
        el.dispatchEvent(new Event("input", { bubbles: true }));
      }, shot);
      await p.waitForFunction(
        ([frame, prev]) => {
          const text = document.querySelector("#progressPair").innerText;
          return (
            parseInt(text) > prev &&
            text.includes((frame / 5).toFixed(2) + " s")
          );
        },
        [shot, last],
      );
      const report = await p.evaluate(() => {
        const metrics = [...document.querySelectorAll("#metrics>div")];
        return {
          n: parseInt(document.querySelector("#progressPair").textContent),
          hits: metrics.map((a) => Number(a.querySelector("em").innerText)),
          ms: metrics.map((a) =>
            Number(a.innerText.match(/WASM\s+(\d+)\s*ms/)[1]),
          ),
          workers: document
            .querySelector("#metrics")
            .innerText.includes("RT-DETRv4-S"),
          heap: performance.memory ? performance.memory.usedJSHeapSize : null,
        };
      });
      last = report.n;
      const elapsed = Date.now() - t;
      if (plan === "source") {
        // Check the postprocessing controls separately from the seek time.
        const toggled = await p.evaluate(() => {
          const buttons = document.querySelectorAll("#scoreToggle button");
          const counts = () =>
            [...document.querySelectorAll("#metrics em")].map((el) =>
              Number(el.innerText),
            );
          const stamp = () => document.getElementById("progressPair").innerText;
          const original = stamp();
          if (!buttons[0].getClientRects().length)
            throw Error("Missing cutoff controls");
          buttons[1].click();
          const strict = counts();
          const high = buttons[1].getAttribute("aria-pressed");
          buttons[0].click();
          return {
            strict,
            high,
            restored: counts(),
            same: original === stamp(),
            low: buttons[0].getAttribute("aria-pressed"),
          };
        });
        assert.equal(toggled.same, true);
        assert.equal(toggled.high, "true");
        assert.equal(toggled.low, "true");
        assert.deepEqual(toggled.restored, report.hits);
        assert.equal(toggled.strict[0], report.hits[0]);
        assert.ok(
          toggled.strict[1] >= 0 && toggled.strict[1] <= report.hits[1],
        );
        report.strictHits = toggled.strict[1];
      }
      if (
        !report.workers ||
        report.hits.length !== 2 ||
        report.ms.some((x) => !Number.isFinite(x)) ||
        elapsed >= cadence * 1000
      )
        violations++;
      put({
        kind: "sample",
        ...report,
        slot: counter,
        frame: shot * 4,
        offset: t - start,
        elapsed,
        violations,
        skipped,
      });
      if (counter % 90 === 0)
        console.log(
          "elapsed minutes",
          Math.round((Date.now() - start) / 60000),
          "sample",
          counter,
          "violations",
          violations,
          "skipped",
          skipped,
        );
      assert.deepEqual(errors, []);
      assert.deepEqual(blocked, []);
      assert.equal(report.workers, true);
      counter++;
      await delay(
        Math.max(
          0,
          Math.min(end, start + counter * cadence * 1000) - Date.now(),
        ),
      );
    }
    await p.click("#dual");
    assert.equal(await p.getAttribute("#dual", "aria-pressed"), "false");
    put({
      kind: "finish",
      elapsed: Date.now() - start,
      skipped,
      violations,
      errors,
      blocked,
      stopped: true,
    });
  } finally {
    await b.close();
  }
})()
  .catch((e) => {
    put({ kind: "failed", name: e.name });
    console.error(e);
    process.exitCode = 1;
  })
  .finally(() => fs.closeSync(fd));
