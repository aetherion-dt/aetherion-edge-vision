// Run against python3 offline.py serve --profile all
const assert = require("node:assert/strict");
const { chromium } = require("playwright-core");
const study = require("../outputs/slot-study.json");
const windows = require("../outputs/slot-windows.json");
const base = new URL(process.argv[2] || "http://127.0.0.1:8787/");
assert.equal(base.origin + "/", base.href);
assert.equal(base.protocol, "http:");
assert.equal(base.hostname, "127.0.0.1");
const ratio = (s) =>
  s.spanUS ? ((100 * s.hitUS) / s.spanUS).toFixed(1) + "%" : "—";

async function main() {
  const browser = await chromium.launch({ channel: "chrome" });
  try {
    const p = await browser.newPage({
      viewport: { width: 1440, height: 1024 },
      locale: "en-US",
      serviceWorkers: "block",
      reducedMotion: "reduce",
    });
    p.setDefaultTimeout(25000);
    let allowVideo = false,
      allowModel = false;
    const errors = [];
    p.on("pageerror", (e) =>
      errors.push(e.name + ": " + e.message.slice(0, 130)),
    );
    p.on("response", (r) => {
      if (r.status() >= 400) errors.push(r.status());
    });
    await p.context().route("**/*", (r) => {
      const req = r.request(),
        url = new URL(req.url());
      if (
        url.origin !== base.origin ||
        !["GET", "HEAD"].includes(req.method()) ||
        (!allowVideo && /\.mp4$/.test(url.pathname)) ||
        (!allowModel && /^\/(runtime|weights)\//.test(url.pathname))
      ) {
        errors.push("Unexpected request " + url.pathname);
        return r.abort();
      }
      return r.continue();
    });
    await p.addInitScript(() => {
      window.requests = 0;
      for (const m of ["enumerateDevices", "getUserMedia"]) {
        navigator.mediaDevices[m] = async () => {
          requests++;
          throw new Error("No device expected");
        };
      }
      window.samples = [];
      addEventListener("vision:sample", ({ detail: r }) =>
        samples.push([r.policy, r.provider, r.channel, r.kind]),
      );
    });
    await p.goto(
      new URL(
        "timing.html?lang=ko&order=reserve&basis=frame&group=1#reserve",
        base,
      ).href,
    );
    await p.waitForSelector("#sr-selected");
    await p.waitForSelector(
      "#swapContent table, #swapContent article, #swapContent [id^=swap-]",
    );
    for (const lang of ["en", "ja", "ko"]) {
      await p.selectOption("#locale", lang);
      await p.waitForFunction(
        (l) =>
          document.documentElement.lang === l &&
          document.querySelector("#sr-live").href.includes("lang=" + l),
        lang,
      );
      for (const basis of ["frame", "playhead"]) {
        await p.click('[data-sbasis="' + basis + '"]');
        for (const r of study.runs) {
          const item = p.locator('[data-srun="' + r.slot + '"]');
          assert.equal(
            (await item.locator("span").first().textContent()).trim(),
            ratio(r[basis][1]),
          );
          await item.focus();
          await p.keyboard.press("Enter");
          assert.equal(await item.getAttribute("aria-pressed"), "true");
          const val = await p.evaluate(() => ({
            trial: Number(
              document.querySelector("#sr-selected").dataset.selected,
            ),
            checks: [...document.querySelectorAll("[data-gate]")].map((e) => [
              e.dataset.gate,
              e.dataset.ok === "true",
            ]),
            clocks: [...document.querySelectorAll("[data-sclock]")].map((e) => [
              e.dataset.sclock,
              e.dataset.ok === "true",
            ]),
            feeds: [...document.querySelectorAll("[data-feed] h4 b")].map(
              (e) => e.textContent,
            ),
            secondary: [...document.querySelectorAll(".sr-pair b")].map(
              (e) => e.textContent,
            ),
            target: document.querySelector("#sr-live").href,
            focused: document.activeElement.dataset.srun,
            ok: document.querySelector(".sr-verdict").dataset.ok,
          }));
          assert.equal(val.trial, r.slot);
          assert.equal(val.focused, String(r.slot));
          assert.equal(val.ok, String(r.met));
          assert.deepEqual(Object.fromEntries(val.checks), r.timing);
          assert.deepEqual(Object.fromEntries(val.clocks), {
            frame: r.vehicle.frame.retained,
            playhead: r.vehicle.playhead.retained,
          });
          assert.deepEqual(val.feeds, r[basis].slice(0, 3).map(ratio));
          assert.deepEqual(val.secondary, [
            ratio(r[basis][0]),
            ratio(r[basis][2]),
          ]);
          const u = new URL(val.target);
          assert.equal(u.searchParams.get("policy"), r.policy);
          assert.equal(u.searchParams.get("study"), "slots");
          assert.equal(u.searchParams.get("lang"), lang);
          assert.equal(u.searchParams.get("provider"), "WASM");
          assert.equal(
            new URL(p.url()).searchParams.get("group"),
            String(r.block),
          );
          assert.equal(new URL(p.url()).searchParams.get("basis"), basis);
        }
      }
      await p.click("#sr-details summary");
      const focus = study.runs.find(
        (x) => x.block === 1 && x.policy === "reserve",
      );
      await p.click('[data-srun="' + focus.slot + '"]');
      assert(await p.locator("#sr-details").evaluate((e) => e.open));
      await p.click("#sr-details summary");
      await p.reload();
      await p.waitForSelector('[data-selected="' + focus.slot + '"]');
    }
    await p.click('[data-sbasis="playhead"]');
    const chosen = study.runs.find(
      (r) => r.policy === "reserve" && r.block === 3,
    );
    await p.click('[data-srun="' + chosen.slot + '"]');
    await p.setViewportSize({ width: 390, height: 850 });
    await p.click("#sr-skip");
    assert.equal(
      await p.evaluate(() => document.activeElement.id),
      "sr-selected",
    );
    await p.click("#sr-back");
    assert.equal(
      await p.evaluate(() => document.activeElement.dataset.srun),
      String(chosen.slot),
    );
    await p.setViewportSize({ width: 1440, height: 1024 });
    await p.click(".sr-look");
    for (const ms of windows.durationsMS) {
      await p.click('#sw-bars [data-sw-length="' + ms + '"]');
      const values = windows.runs[chosen.slot - 1].playhead.map(
        (row) => row[windows.durationsMS.indexOf(ms)],
      );
      const shown = await p
        .locator("#sw-bars .sw-row strong")
        .allTextContents();
      assert.deepEqual(
        shown,
        values.flatMap(([span, ...covered]) =>
          covered.map((n) =>
            !span
              ? "—"
              : n > 0 && (n * 100) / span < 0.05
                ? "<0.1%"
                : n < span && (n * 100) / span >= 99.95
                  ? ">99.9%"
                  : ((100 * n) / span).toFixed(1) + "%",
          ),
        ),
      );
    }
    assert.equal(new URL(p.url()).hash, "#sampling");
    await p.click('#sw-bars [data-sw-length="1500"]');
    assert.equal(await p.evaluate(() => requests), 0);
    assert.deepEqual(errors, []);
    allowVideo = true;
    const target = new URL(
      await p.locator("#sw-launch").getAttribute("href"),
      base,
    );
    target.searchParams.set("measure", "1");
    await p.goto(target.href);
    await p.waitForSelector("#slotPanel");
    assert.equal(await p.inputValue("#policy"), "reserve");
    const pressed = () =>
      p
        .locator('#slotPanel .sw-size [aria-pressed="true"]')
        .getAttribute("data-sw-length");
    assert.equal(await pressed(), "1500");
    assert.deepEqual(
      await p.locator(".sl-stream span").allTextContents(),
      study.reserve.map(String),
    );
    assert.equal(await p.evaluate(() => requests), 0);
    assert.equal(await p.evaluate(() => samples.length), 0);
    assert.deepEqual(errors, []);
    allowModel = true;
    await p.click("#start");
    await p.waitForFunction(() => samples.length >= 42, null, {
      timeout: 90000,
    });
    await p.waitForFunction(() =>
      ["vehicle", "pose"].every((k) =>
        document
          .querySelector("[data-sl=" + k + "Value]")
          .textContent.includes("%"),
      ),
    );
    const report = await p.evaluate(() => samples);
    assert.equal(new Set(report.map((x) => x[2])).size, 4);
    assert(report.every((r) => r[0] === "reserve" && r[1] === "WASM"));
    for (const ms of [250, 500, 1000, 1500, 2000]) {
      const selector = '#slotPanel [data-sw-length="' + ms + '"]';
      const before = await p.evaluate(() => samples.length);
      await p.click(selector);
      await p.waitForFunction((n) => samples.length > n, before);
      assert.equal(await pressed(), String(ms));
      assert.equal(new URL(p.url()).searchParams.get("windowMs"), String(ms));
      assert(await p.locator("#start").isDisabled());
      assert.equal(await p.inputValue("#policy"), "reserve");
      assert(
        await p
          .locator(".sl-stream span")
          .evaluateAll((items) =>
            items.every((el) => /^[1-4]$/.test(el.textContent)),
          ),
      );
      assert(
        await p
          .locator("#slotPanel .sw-row strong")
          .evaluateAll(
            (items) =>
              items.length === 6 &&
              items.every((el) => el.textContent.endsWith("%")),
          ),
      );
    }
    await p.selectOption("#policy", "round");
    await p.waitForFunction(
      () => samples.filter((s) => s[0] === "round").length >= 12,
    );
    assert.equal(await p.locator("#slotPanel").isVisible(), true);
    await p.selectOption("#policy", "reserve");
    await p.locator("#screens .src").first().selectOption("off");
    await p.waitForFunction(
      () =>
        document.querySelector("[data-sl=vehicleValue]").textContent === "—",
    );
    const gap = await p.evaluate(() => samples.length);
    await p.waitForFunction((n) => samples.length > n + 6, gap);
    assert(
      await p.evaluate(() =>
        samples.slice(-5).every((row) => row[0] === "round"),
      ),
    );
    await p.locator("#screens .src").first().selectOption("roof");
    await p.waitForFunction(() =>
      samples.slice(-7).every((row) => row[0] === "reserve"),
    );
    await p.click("#stop");
    await p.waitForFunction(
      () => document.querySelector("[data-sl=poseValue]").textContent === "—",
    );
    assert.equal(await p.evaluate(() => requests), 0);
    assert.deepEqual(
      await p.locator("#slotPanel .sw-row strong").allTextContents(),
      Array(6).fill("—"),
    );
    await p.click("#returnTiming");
    await p.waitForSelector("#sr-selected");
    assert.equal(new URL(p.url()).hash, "#reserve");
    assert.equal(new URL(p.url()).searchParams.get("order"), "reserve");
    assert.equal(new URL(p.url()).searchParams.get("lang"), "ko");
    assert.equal(new URL(p.url()).searchParams.get("group"), "3");
    assert.equal(new URL(p.url()).searchParams.get("basis"), "playhead");
    assert.equal(new URL(p.url()).searchParams.get("windowMs"), "2000");
    assert.equal(
      await p
        .locator("#sw-bars [aria-pressed=true]")
        .getAttribute("data-sw-length"),
      "2000",
    );
    assert.equal(
      await p.locator("#sr-selected").getAttribute("data-selected"),
      String(chosen.slot),
    );
    assert.deepEqual(errors, []);
    console.log(
      "96 recorded views, keyboard and reload, live WASM, reset, fallback, source recovery, stop and return passed",
    );
  } finally {
    await browser.close();
  }
}
main().catch((e) => {
  console.error(e);
  process.exitCode = 1;
});
