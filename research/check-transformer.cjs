// Exercise two real FP32 graphs in Web Workers. Use the offline study profile.
const { chromium } = require("playwright-core");
const assert = require("node:assert/strict");
const base = process.argv[2] || "http://127.0.0.1:8787/";
(async () => {
  const browser = await chromium.launch({ channel: "chrome" });
  const p = await browser.newPage({
    locale: "en-US",
    viewport: { width: 1440, height: 960 },
  });
  const errors = [],
    seen = new Set();
  p.on("request", (r) => {
    const u = new URL(r.url());
    if (u.protocol === "blob:" || u.protocol === "data:") return;
    if (
      u.origin !== new URL(base).origin ||
      !["GET", "HEAD"].includes(r.method())
    )
      errors.push(u.pathname);
    if (u.pathname.endsWith(".onnx")) seen.add(u.pathname);
  });
  p.on("pageerror", (e) => errors.push(e.message));
  p.on("console", (e) => {
    if (e.type() === "warning") console.log(e.text().slice(0, 200));
  });
  try {
    await p.goto(base + "?clip=mdina&plan=transformer");
    await p.waitForSelector("#plan");
    assert.equal(await p.inputValue("#plan"), "transformer");
    for (const clip of ["mdina", "tipper"]) {
      await p.locator('[data-key="' + clip + '"]').click();
      await p.click("#dual");
      await p.waitForFunction(
        () =>
          parseInt(document.querySelector("#progressPair").textContent) >= 4 ||
          document.getElementById("dual").ariaPressed === "false",
        null,
        { timeout: 100000 },
      );
      assert.equal(await p.getAttribute("#dual", "aria-pressed"), "true");
      const metrics = await p.innerText("#metrics");
      assert.match(metrics, /RT-DETRv4-S/);
      assert.match(metrics, /YOLO26s/);
      console.log(clip, metrics.replaceAll("\n", " "));
      assert.ok(
        (await p.locator("#metrics em").allInnerTexts()).every(
          (a) => Number(a) > 0,
        ),
      );
      await p.click("#play");
      await p.waitForFunction(() => document.getElementById("film").paused);
      if (clip === "mdina" && process.argv[3])
        await p.screenshot({ path: process.argv[3] });
      await p.click("#dual");
      assert.doesNotMatch(await p.innerText("#metrics"), /RT-DETRv4-S/);
    }
    assert([...seen].some((s) => s.endsWith("/rtv4-s.onnx")));
    assert.equal(seen.size, 2);
    assert.deepEqual(errors, []);
    console.log(
      "Local study, paired person and vehicle graphs, no outbound requests OK",
    );
  } finally {
    await browser.close();
  }
})().catch((e) => {
  console.error(e);
  process.exitCode = 1;
});
