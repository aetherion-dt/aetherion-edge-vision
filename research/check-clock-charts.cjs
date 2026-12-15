// No model loading or camera access. Audit the interactive study against both public reports.
const { chromium } = require("playwright-core");
const assert = require("node:assert/strict");
const main = require("../outputs/frame-clock.json");
const study = require("../outputs/viewport-study.json");
const base = new URL(process.argv[2] || "http://127.0.0.1:8787/");
assert.equal(base.hostname, "127.0.0.1");
const ms = (n) => (n === null ? "—" : (n / 1000).toFixed(n % 100 === 0 ? 1 : 2));
(async () => {
  const b = await chromium.launch({ channel: "chrome" });
  try {
    const p = await b.newPage({
      locale: "en-US",
      viewport: { width: 1440, height: 1024 },
      reducedMotion: "reduce",
    });
    const errors = [];
    p.setDefaultTimeout(12000);
    p.on("pageerror", (e) => errors.push(e.message));
    await p.context().route("**/*", (r) => {
      const req = r.request(),
        u = new URL(req.url());
      if (
        u.origin !== base.origin ||
        req.method() !== "GET" ||
        /\.(mp4|onnx|wasm)$/.test(u.pathname)
      ) {
        errors.push("network");
        return r.abort();
      }
      return r.continue();
    });
    async function section(id, lang) {
      await p.goto(new URL("timing.html?lang=" + lang + "#" + id, base).href);
      await p.waitForFunction(
        ({ lang, id }) => {
          const node = document.getElementById(id);
          return (
            document.documentElement.lang === lang &&
            node &&
            node.getBoundingClientRect().top >= 0 &&
            node.getBoundingClientRect().top < innerHeight
          );
        },
        { lang, id },
      );
    }
    let cells = 0,
      pairs = 0;
    for (const lang of ["en", "ja", "ko"]) {
      await section("frame-time", lang);
      const launch = new URL(
        await p.locator("#startClocks").getAttribute("href"),
        base,
      );
      assert.equal(launch.pathname, base.pathname + "dispatch.html");
      for (const [key, value] of Object.entries({
        lang,
        policy: "deadline",
        clip: "cadence",
        clock: "1",
      })) {
        assert.equal(launch.searchParams.get(key), value);
      }
      for (const ch of main.channels) {
        await p.click('[data-clock-pick="' + ch.channel + '"]');
        assert.equal(
          await p
            .locator('[data-clock-pick][aria-pressed="true"]')
            .getAttribute("data-clock-pick"),
          String(ch.channel),
        );
        const values = await p
          .locator("#clockRows .ck-cell b")
          .allTextContents();
        assert.deepEqual(
          values,
          main.trials.flatMap((run) => {
            const c = run.channels[ch.channel - 1];
            return [String(c.updates), ms(c.absoluteDifferenceUS.p50) + " ms"];
          }),
        );
        cells += values.length;
      }
      await section("viewport-test", lang);
      for (const [index, position] of ["top", "bottom", "all"].entries()) {
        await p.click('[data-viewport="' + position + '"]');
        assert.equal(
          await p
            .locator("[data-viewport][aria-pressed=true]")
            .getAttribute("data-viewport"),
          position,
        );
        for (let s = 0; s <= 6; s++) {
          await p.selectOption("#vp-session", String(s));
          const tiles = await p
            .locator(".vp-tile")
            .evaluateAll((items) =>
              items.map((el) => [
                el.dataset.visible,
                el.querySelector("strong").textContent,
                parseInt(
                  el.querySelector("small").textContent.replaceAll(",", ""),
                ),
              ]),
            );
          const table = await p.locator(".vp-diff tbody td").allTextContents();
          for (const c of study.channels) {
            const i = c.channel - 1;
            const data = s === 0 ? c.conditions : c.sessions[s - 1];
            const visible =
              position === "all" || (position === "top" ? i < 2 : i >= 2);
            const key =
              position === "all" ? "all" : visible ? "visible" : "outside";
            const read = (k) =>
              ms(data[k][s === 0 ? "medianOfMediansUS" : "absoluteUS"]);
            const shift =
              s === 0
                ? c.medianPairedDifferenceUS
                : c.sessions[s - 1].outsideMinusVisibleUS;
            assert.deepEqual(tiles[i], [
              String(visible),
              read(key) + " ms",
              data[key].updates,
            ]);
            assert.deepEqual(table.slice(i * 3, i * 3 + 3), [
              read("visible"),
              read("outside"),
              (shift > 0 ? "+" : "") + ms(shift),
            ]);
            pairs++;
          }
        }
        if (index === 1) await p.locator("#theme").click();
      }
      for (const width of [320, 380, 720, 1100, 1350, 1600]) {
        await p.setViewportSize({ width, height: 920 });
        const overflow = await p.evaluate(() =>
          [
            document.documentElement,
            ...document.querySelectorAll(
              "#frame-time,#viewport-test,.ck-row,.vp-diff,.vp-tile,.vp-score,.ck-stats dd,.vp-diff td,.vp-diff th",
            ),
          ]
            .filter(
              (e) => e.scrollWidth - e.clientWidth > 1 && e.clientWidth > 0,
            )
            .map((e) => e.tagName + "." + e.className),
        );
        assert.deepEqual(overflow, [], lang + " " + width);
      }
      await p.setViewportSize({ width: 1440, height: 1024 });
    }
    await p.selectOption("#locale", "ja");
    await p.waitForFunction(() => document.documentElement.lang === "ja");
    assert.equal(await p.inputValue("#vp-session"), "6");
    assert.equal(
      await p
        .locator("[data-viewport][aria-pressed=true]")
        .getAttribute("data-viewport"),
      "all",
    );
    assert.deepEqual(errors, []);
    console.log(
      cells,
      "clock chart numbers,",
      pairs,
      "channel-condition views, 18 layouts, language handoff and zero media or model requests passed",
    );
  } finally {
    await b.close();
  }
})().catch((e) => {
  console.error(e);
  process.exitCode = 1;
});
