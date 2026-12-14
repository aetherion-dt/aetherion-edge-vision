// Study profile + Chrome + FFmpeg. Only a generated pattern and a fake camera.
// Check transferred dimensions and 8 × 8 checksums. No images or filenames in the log.
const fs = require("node:fs"),
  os = require("node:os"),
  path = require("node:path");
const { execFileSync } = require("node:child_process");
const assert = require("node:assert/strict"),
  { chromium } = require("playwright-core");
(async () => {
  let b;
  const dir = fs.mkdtempSync(path.join(os.tmpdir(), "vision-input-"));
  try {
    b = await chromium.launch({
      channel: "chrome",
      args: [
        "--use-fake-device-for-media-stream",
        "--use-fake-ui-for-media-stream",
      ],
    });
    const host = new URL(process.argv[2] || "http://127.0.0.1:8787/");
    assert.equal(host.hostname, "127.0.0.1");
    const base = host.origin + "/";
    const pattern = path.join(dir, "synthetic-portrait-test.mp4");
    execFileSync("ffmpeg", [
      "-loglevel",
      "error",
      "-f",
      "lavfi",
      "-i",
      "testsrc2=size=360x640:rate=15",
      "-t",
      "9",
      "-metadata",
      "title=Synthetic test pattern",
      "-an",
      "-threads",
      "2",
      "-c:v",
      "libx264",
      "-pix_fmt",
      "yuv420p",
      pattern,
    ]);
    const p = await b.newPage({
      viewport: { width: 390, height: 844 },
      locale: "ko-KR",
      reducedMotion: "reduce",
    });
    const issues = [];
    p.on("pageerror", (e) => issues.push(e.message));
    await p.route("**/*", (r) => {
      const req = r.request(),
        u = new URL(req.url());
      if (["data:", "blob:"].includes(u.protocol)) return r.continue();
      if (
        u.origin + "/" !== base ||
        !["GET", "HEAD"].includes(req.method()) ||
        /portrait-test/.test(req.url())
      ) {
        issues.push(req.method());
        return r.abort();
      }
      return r.continue();
    });
    await p.addInitScript(() => {
      window.record = [];
      const send = Worker.prototype.postMessage;
      Worker.prototype.postMessage = function (msg, ...args) {
        if (msg?.paired && msg?.frame) {
          const c = document.createElement("canvas");
          c.width = c.height = 8;
          const t = c.getContext("2d");
          t.drawImage(msg.frame, 0, 0, 8, 8);
          const check =
            t
              .getImageData(0, 0, 8, 8)
              .data.reduce(
                (previous, x) => Math.imul(previous ^ x, 16777619),
                2166136261,
              ) >>> 0;
          window.record.push([
            msg.paired,
            msg.frame.width,
            msg.frame.height,
            check,
          ]);
        }
        return send.call(this, msg, ...args);
      };
    });
    await p.goto(base + "?clip=mdina&plan=source&lang=ko");
    const wait = async () =>
      await p.waitForFunction(
        () => parseInt(document.querySelector("#progressPair").innerText) >= 3,
        null,
        { timeout: 30000 },
      );
    for (const [mode, w, h] of [
      ["source", 360, 640],
      ["transformer", 960, 540],
    ]) {
      await p.selectOption("#plan", mode);
      await p.evaluate(() => {
        window.record = [];
      });
      await p.selectOption("#target", "person");
      await p.setInputFiles("#localFile", pattern);
      await wait();
      await p.click("#play");
      await p.waitForFunction(() => document.querySelector("#film").paused);
      for (const [l, width] of [
        ["ko", 390],
        ["en", 320],
        ["ja", 768],
      ]) {
        await p.setViewportSize({ width, height: 870 });
        await p.selectOption("#locale", l);
        await p.waitForTimeout(250);
        const metrics = await p.evaluate(() => [
          document.documentElement.scrollWidth,
          document.getElementById("film").videoWidth,
          document.getElementById("film").videoHeight,
          document.getElementById("scoreToggle").hidden,
        ]);
        assert.deepEqual(metrics, [width, 360, 640, false]);
        assert.ok(!p.url().includes("portrait-test"));
        await p.locator("#scoreToggle button").last().click();
        assert.match(await p.innerText("#scope"), /0.51/);
        await p.locator("#scoreToggle button").first().click();
      }
      const a = await p.evaluate(() => window.record);
      assert.ok(a.length >= 6 && a.length % 2 === 0);
      for (let i = 0; i < a.length; i += 2) {
        assert.deepEqual(a[i].slice(0, 3), [mode, w, h]);
        assert.deepEqual(a[i], a[i + 1]);
      }
      console.log(
        "Synthetic portrait",
        mode,
        w,
        h,
        a.length / 2,
        "matched input pairs, 3 locale/layout and score changes",
      );
      await p.click("#dual");
    }
    await p.selectOption("#plan", "source");
    await p.selectOption("#target", "person");
    await p.click("#openCam");
    await wait();
    await p.evaluate(() => {
      window.tracks = document.querySelector("#film").srcObject.getTracks();
    });
    await p.click("#dual");
    assert.ok(
      await p.evaluate(
        () =>
          tracks.length === 1 &&
          tracks[0].readyState === "ended" &&
          !document.querySelector("#film").srcObject,
      ),
    );
    assert.deepEqual(issues, []);
    console.log("Fake camera released, no outbound sends");
  } finally {
    fs.rmSync(dir, { recursive: true, force: true });
    await b?.close();
  }
})().catch((e) => {
  console.error(e);
  process.exitCode = 1;
});
