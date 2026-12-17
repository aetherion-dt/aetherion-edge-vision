// Requires the loopback offline server with the all profile and system Chrome.
// Only the bundled public clips are replayed. No device permissions are needed.
"use strict";
const { chromium } = require("playwright-core"),
  fs = require("node:fs"),
  assert = require("node:assert/strict");
const port = process.env.PORT || "8787";
assert(/^\d{1,5}$/.test(port) && +port > 0 && +port <= 65535);
const base = "http://127.0.0.1:" + port + "/";
const anchors = { bridge: 180, windsor: 80, tipper: 112, backward: 76 };
async function run() {
  const b = await chromium.launch({
    channel: "chrome",
    headless: true,
    args: ["--use-fake-device-for-media-stream"],
  });
  try {
    const context = await b.newContext({
      viewport: { width: 1440, height: 990 },
      acceptDownloads: false,
      serviceWorkers: "block",
    });
    const p = await context.newPage();
    const errors = [],
      blocked = [],
      requests = [];
    const localName = "fixture-local-only-821";
    p.setDefaultTimeout(16000);
    p.on("pageerror", (e) => errors.push(e.name));
    await p.context().route("**/*", (route) => {
      const r = route.request(),
        u = new URL(r.url());
      if (["data:", "blob:"].includes(u.protocol)) return route.continue();
      if (
        u.origin !== new URL(base).origin ||
        r.method() !== "GET" ||
        r.postData() ||
        u.href.includes(localName)
      ) {
        blocked.push(r.method());
        return route.abort();
      }
      requests.push(u.pathname);
      return route.continue();
    });
    const samples = base + "dispatch.html?clip=inspect&lang=ko";
    const open = async (n) =>
      p.waitForSelector(
        '#incidentDetail[open][data-at=event][data-frame="' +
          n +
          '"] .ix-cover[hidden]',
        { state: "attached" },
      );
    const back = async () => {
      await p.waitForSelector("#incidentDetail", { state: "hidden" });
      await p.waitForURL((url) => !url.searchParams.has("moment"));
    };
    const times = () =>
      p
        .locator(".ix-tile video")
        .evaluateAll((els) => els.map((el) => Math.floor(el.currentTime * 20)));
    const sources = () =>
      p
        .locator("#screens .src")
        .evaluateAll((els) => els.map((el) => el.value));
    await p.goto(samples);
    await p.waitForSelector(".ix-tile");
    await p.waitForFunction(() =>
      [...document.querySelectorAll(".ix-tile video")].every(
        (v) => v.readyState >= 2 && !v.seeking,
      ),
    );
    assert.deepEqual(await times(), Object.values(anchors));
    const blankLayers = () =>
      p
        .locator(".ix-tile canvas")
        .evaluateAll((els) =>
          els.every(
            (el) =>
              !el
                .getContext("2d")
                .getImageData(0, 0, el.width, el.height)
                .data.some(Boolean),
          ),
        );
    assert.equal(await blankLayers(), false);
    await p.click("#ixOriginal");
    assert.equal(await blankLayers(), true);
    await p.click("#ixLayers");
    assert.equal(await blankLayers(), false);
    await p.locator("#ixOffset").fill("-8");
    await p.waitForFunction(() =>
      [...document.querySelectorAll(".ix-tile video")].every((v) => !v.seeking),
    );
    const prior = await times();
    assert.deepEqual(prior, [172, 72, 104, 68]);
    assert.equal(await blankLayers(), true);
    for (const [clip, frame] of Object.entries(anchors)) {
      const btn = p.locator(".ix-tile[data-clip=" + clip + "]");
      await btn.press("Enter");
      await open(frame);
      assert.equal(new URL(p.url()).searchParams.get("moment"), clip);
      await p.locator("button[data-skip='1']").click();
      await p.waitForSelector("#incidentDetail[data-at=context]");
      assert(await p.locator("#ixDeep").isHidden());
      await p.click("#ixResume");
      await open(frame);
      if (clip === "tipper") {
        assert.equal(await p.locator(".ix-stat.ix-pass").count(), 1);
        await p.click("button[data-cut='0.49']");
        assert.equal(await p.locator(".ix-stat.ix-pass").count(), 2);
        const link = new URL(
          await p.locator("#ixDeep").getAttribute("href"),
          base,
        );
        assert.equal(link.origin, new URL(base).origin);
        assert.equal(link.pathname, "/evidence.html");
        assert.equal(link.searchParams.get("frame"), "112");
        assert.equal(link.searchParams.get("iou"), "49");
        assert.equal(link.searchParams.get("lang"), "ko");
        const linked = await p.context().newPage();
        try {
          await linked.goto(link.href);
          await linked.waitForSelector("#threshold");
          assert.equal(await linked.locator("#threshold").inputValue(), "49");
        } finally {
          await linked.close();
        }
      }
      if (clip === "bridge") {
        assert(
          await p.locator(".ix-compare canvas").evaluateAll(
            (els) =>
              els.length === 2 &&
              els.every((c) =>
                c
                  .getContext("2d")
                  .getImageData(0, 0, c.width, c.height)
                  .data.some((x) => x > 20 && x < 240),
              ),
          ),
        );
        await p.click("button[data-ms='120']");
        await open(120);
        await p.goBack();
      } else if (clip === "backward") await p.keyboard.press("Escape");
      else await p.click("#ixBack");
      await back();
      assert.deepEqual(await times(), prior);
      assert(await btn.evaluate((el) => el === document.activeElement));
    }
    assert(
      !requests.some((n) => n.startsWith("/weights/") || n.endsWith(".wasm")),
    );
    assert.equal(await p.locator("#events button").count(), 0);
    await p.click("#ixMonitor");
    const initial = await sources();
    assert.deepEqual(initial, Object.keys(anchors));
    await p.check("#metadata");
    await p.selectOption("#filter", "1");
    await p.click("#start");
    const event = p.locator("#events button").first(),
      trigger = p.locator("#incidentTrigger");
    await event.waitFor({ timeout: 90000 });
    await event.click();
    await trigger.waitFor();
    const before = await trigger.textContent(),
      url = p.url();
    assert(await p.locator("#shot").isHidden());
    await trigger.click();
    await p.waitForSelector("#incidentDetail[data-at=event]");
    assert.equal(await p.innerText("#ixChannel"), "CH 02");
    assert(before.includes(await p.innerText("#ixTime")));
    assert.equal(url, p.url());
    assert(await p.locator("#ixLayer").isDisabled());
    await p.goBack();
    await back();
    assert.deepEqual(initial, await sources());
    assert.equal(before, await trigger.textContent());
    // Feed the public clip through the local-file path. It must never become a
    // shareable public event because the pixels happen to be identical.
    await p
      .locator("#screens input[type=file]")
      .nth(1)
      .setInputFiles({
        name: localName + ".mp4",
        mimeType: "video/mp4",
        buffer: fs.readFileSync("media/windsor.mp4"),
      });
    await p.waitForFunction(
      () => document.querySelectorAll("#screens .src")[1].value === "file",
    );
    await p.click("#wipe");
    await event.waitFor({ timeout: 65000 });
    await event.click();
    await p.waitForSelector("#reviewPanel");
    assert(await trigger.isHidden());
    assert(await p.locator("#shot").isHidden());
    assert(!p.url().includes(localName));
    const persisted = await p.evaluate(() =>
      JSON.stringify([localStorage, sessionStorage, history.state]),
    );
    assert(!persisted.includes(localName) && !persisted.includes("blob:"));
    await p.click("#stop");
    assert.equal(await p.locator("#events button").count(), 0);
    assert(await trigger.isHidden());
    assert.deepEqual(errors, []);
    assert.deepEqual(blocked, []);
    console.log(
      "Passed: four aligned examples, frame controls, back, live trigger and private file exclusion",
      b.version(),
    );
  } finally {
    await b.close();
  }
}
run().catch((e) => {
  console.error(e);
  process.exitCode = 1;
});
