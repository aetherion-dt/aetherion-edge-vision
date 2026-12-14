const { chromium } = require("playwright-core"),
  assert = require("node:assert/strict");
(async () => {
  const b = await chromium.launch({
    channel: "chrome",
    args: [
      "--use-fake-device-for-media-stream",
      "--use-fake-ui-for-media-stream",
    ],
  });
  try {
    const p = await b.newPage({
        locale: "en-US",
        viewport: { width: 1440, height: 1030 },
      }),
      errors = [],
      sent = [];
    p.on("pageerror", (e) => errors.push(e.message));
    p.on("request", (r) => {
      if (!["GET", "HEAD", "OPTIONS"].includes(r.method()))
        sent.push(r.method());
    });
    await p.goto(process.argv[2] || "http://127.0.0.1:4491/");
    await p.waitForSelector("#openLocal");
    const wait = () =>
      p.waitForFunction(
        () =>
          parseInt(document.querySelector("#progressPair").textContent) >= 3,
        null,
        { timeout: 90000 },
      );
    await p.selectOption("#target", "vehicle");
    await p.setInputFiles("#localFile", "media/tipper.mp4");
    await wait();
    await p.click("#play");
    await p.waitForTimeout(450);
    assert.equal(await p.innerText("#name"), "Local video");
    assert.match(await p.innerText("#scope"), /Vehicle/);
    assert.equal(await p.locator("#metrics em").count(), 2);
    if (process.argv[3]) await p.screenshot({ path: process.argv[3] });
    await p.click("#dual");
    await p.selectOption("#target", "person");
    await p.click("#openCam");
    await wait();
    assert.equal(await p.innerText("#name"), "Webcam");
    await p.evaluate(() => {
      window.tracks = document.querySelector("#film").srcObject.getTracks();
    });
    await p.selectOption("#locale", "ja");
    await p.click("#dual");
    assert(
      await p.evaluate(
        () =>
          tracks.length === 1 &&
          tracks[0].readyState === "ended" &&
          !document.querySelector("#film").srcObject,
      ),
    );
    await p.setInputFiles("#localFile", {
      name: "invalid.mp4",
      mimeType: "video/mp4",
      buffer: Buffer.from("invalid"),
    });
    await p.waitForSelector("#issue:not(:empty)");
    assert.deepEqual(errors, []);
    assert.deepEqual(sent, []);
    console.log(
      "Local file, fake camera, cleanup, bad file, no outgoing POST/PUT OK",
    );
  } finally {
    await b.close();
  }
})();
