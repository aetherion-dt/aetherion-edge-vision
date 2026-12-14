// Measure sustained updates of the actual monitor. Only public looping clips.
// node research/check-four-streams.cjs http://127.0.0.1:8787/ 1800 work/four.json
const { chromium } = require("playwright-core"),
  assert = require("node:assert/strict");
const fs = require("node:fs"),
  { createHash } = require("node:crypto");
const base = new URL(process.argv[2] || "http://127.0.0.1:8787/");
const seconds = Number(process.argv[3] || 30),
  file = process.argv[4] || "work/four.json";
assert.equal(base.hostname, "127.0.0.1");
assert.ok(Number.isInteger(seconds) && seconds >= 15 && seconds <= 3600);
assert.ok(!fs.existsSync(file), "Choose a new report filename");
const chosen = ["roof", "tipper", "crane", "forward"];
const models = ["fire", "vehicle", "ppe", "multi"];
const sha = (p) =>
  createHash("sha256").update(fs.readFileSync(p)).digest("hex");
const identities = Object.fromEntries(
  [
    "dispatch-worker.js",
    "dispatch.js",
    "dispatch.html",
    "browser-models.json",
    ...chosen.map((c) => "media/" + c + ".mp4"),
  ].map((f) => [f, sha(f)]),
);
function stats(values) {
  const a = [...values].sort((x, y) => x - y);
  const q = (p) => {
    const x = p * (a.length - 1),
      i = Math.floor(x);
    return +(a[i] + (a[Math.ceil(x)] - a[i]) * (x - i)).toFixed(2);
  };
  assert.ok(a.length > 1);
  return { p50: q(0.5), p95: q(0.95), max: +a[a.length - 1].toFixed(2) };
}
(async () => {
  const browser = await chromium.launch({ channel: "chrome" });
  try {
    const errors = [],
      denied = [],
      graphs = new Set();
    const p = await browser.newPage({
      locale: "en-US",
      viewport: { width: 1440, height: 1024 },
      serviceWorkers: "block",
    });
    p.setDefaultTimeout(30000);
    p.on("pageerror", (e) => errors.push(e.name));
    await p.context().route("**/*", (route) => {
      const r = route.request(),
        url = new URL(r.url());
      if (url.origin !== base.origin || !["GET", "HEAD"].includes(r.method())) {
        denied.push(r.method());
        return route.abort();
      }
      if (url.pathname.endsWith(".onnx")) graphs.add(url.pathname);
      return route.continue();
    });
    await p.goto(new URL("dispatch.html?clip=mixed&lang=en", base).href);
    await p.waitForSelector("#screens article .src");
    await p.locator("#screens .src").nth(1).selectOption("tipper");
    if (!(await p.locator("#normal").isVisible())) await p.click("#settings");
    await p.check("#normal");
    await p.check("#metadata");
    for (const id of [
      "gpu",
      "visual",
      "gap",
      "evidence",
      "adaptive",
      "recover",
    ])
      assert.ok(!(await p.isChecked("#" + id)));
    const config = await p
      .locator("#screens article")
      .evaluateAll((cards) =>
        cards.map((c) => [
          c.querySelector(".src").value,
          c.querySelector(".model").value,
        ]),
      );
    assert.deepEqual(
      config,
      chosen.map((key, i) => [key, models[i]]),
    );
    await p.click("#start");
    await p.waitForFunction(
      () =>
        document.querySelectorAll('[data-health="fresh"]').length === 4 &&
        [...document.querySelectorAll("#screens output")].every((e) =>
          e.innerText.includes("ms"),
        ),
      null,
      { timeout: 120000 },
    );
    assert.equal(graphs.size, 4);
    const media = await p
      .locator("#screens video")
      .evaluateAll((v) =>
        v.map((el) => [el.playbackRate, el.loop, el.srcObject === null]),
      );
    assert.ok(
      media.every(([rate, loop, noCamera]) => rate === 1 && loop && noCamera),
    );
    await p.evaluate((seconds) => {
      const cards = Array.from(document.querySelectorAll("#screens article"));
      const start = performance.now();
      const rows = cards.map(() => []);
      const invalid = [];
      const monitor = cards.map((card, i) => {
        const out = card.querySelector("output");
        const observer = new MutationObserver(() => {
          const ms = Math.round((performance.now() - start) * 10) / 10;
          if (ms >= seconds * 1000) return;
          const x = out.textContent.match(/·\s*(\d+)\s*ms/);
          if (x) rows[i].push([ms, Number(x[1])]);
          else invalid.push(i);
        });
        observer.observe(out, {
          childList: true,
          subtree: true,
          characterData: true,
        });
        return observer;
      });
      const states = {};
      const take = () => {
        if (performance.now() - start >= seconds * 1000) return;
        const key = [...document.querySelectorAll("[data-health]")]
          .map((c) => c.dataset.health)
          .join("/");
        states[key] = (states[key] || 0) + 1;
      };
      const timer = setInterval(take, 1000);
      take();
      window.durationInfo = () => ({
        elapsed: performance.now() - start,
        counts: rows.map((x) => x.length),
        running: document.getElementById("start").disabled,
        metadata: document.getElementById("metadata").checked,
      });
      window.finished = () => {
        clearInterval(timer);
        monitor.forEach((m) => m.disconnect());
        return { rows, states, invalid };
      };
    }, seconds);
    let snap;
    do {
      snap = await p.evaluate(() => window.durationInfo());
      assert.ok(snap.running && snap.metadata);
      assert.deepEqual(errors, []);
      assert.deepEqual(denied, []);
      console.log(Math.round(snap.elapsed / 1000), "s", snap.counts.join("/"));
      const remaining = seconds * 1000 - snap.elapsed;
      if (remaining <= 0) break;
      await new Promise((resolve) =>
        setTimeout(resolve, Math.min(60000, Math.ceil(remaining))),
      );
    } while (true);
    const { rows, states, invalid } = await p.evaluate(() => window.finished());
    await p.click("#stop");
    assert.equal(await p.isDisabled("#start"), false);
    assert.deepEqual(errors, []);
    assert.deepEqual(denied, []);
    const channels = rows.map((points, index) => {
      const gaps = points
        .slice(1)
        .map(([stamp], i) => +(stamp - points[i][0]).toFixed(1));
      const counts = Array.from({ length: Math.ceil(seconds / 60) }, () => 0);
      for (const [ms] of points) counts[Math.floor(ms / 60000)]++;
      return {
        clip: chosen[index],
        model: models[index],
        n: points.length,
        hz: +(points.length / seconds).toFixed(3),
        workerMS: stats(points.map((p) => p[1])),
        updateGapMS: stats(gaps),
        aboveOneSecond: gaps.filter((t) => t > 1000).length,
        aboveStaleLimit: gaps.filter((t) => t > 3500).length,
        perMinute: counts,
      };
    });
    const report = {
      chrome: browser.version(),
      durationSeconds: seconds,
      startedAfterFourFresh: true,
      playbackRate: 1,
      metadataOnly: true,
      graphCount: graphs.size,
      webGPU: false,
      sources: identities,
      states,
      nonResults: invalid.length,
      cleanStop: true,
      blocked: denied.length,
      pageErrors: errors.length,
      channels,
    };
    console.log(
      JSON.stringify(
        report.channels.map((c) => [c.clip, c.model, c.n, c.hz, c.updateGapMS]),
      ),
    );
    fs.writeFileSync(file, JSON.stringify(report, null, 2) + "\n", {
      flag: "wx",
    });
  } finally {
    await browser.close();
  }
})().catch((e) => {
  console.error(e);
  process.exitCode = 1;
});
