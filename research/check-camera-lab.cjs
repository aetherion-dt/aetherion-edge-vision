// Exercise the public camera lab on loopback, with the offline "all" profile.
// All engines are real. The only permission source is an in-memory test stream.
"use strict";
const { chromium, webkit } = require("playwright-core");
const assert = require("node:assert/strict");
const fs = require("node:fs"),
  path = require("node:path");
const base = new URL(process.argv[2] || "http://127.0.0.1:8787/");
assert(
  base.protocol === "http:" &&
    base.hostname === "127.0.0.1" &&
    base.href === base.origin + "/",
);
const apple = process.env.ENGINE === "webkit";
function audit() {
  const seen = (window.labAudit = {
    requests: 0,
    tracks: [],
    urls: new Set(),
    media: [],
    workers: new Set(),
    originalDraws: 0,
    draws: 0,
    policy: "test",
    frames: 0,
  });
  const create = document.createElement.bind(document);
  document.createElement = (...args) => {
    const el = create(...args);
    if (el.localName === "video") seen.media.push(el);
    return el;
  };
  const actual = CanvasRenderingContext2D.prototype.drawImage;
  CanvasRenderingContext2D.prototype.drawImage = function (...args) {
    if (["mini", "screen"].includes(this.canvas.id)) {
      seen.draws++;
      if (
        document.querySelector('[data-paint="skeleton"][aria-pressed="true"]')
      )
        seen.originalDraws++;
    }
    return actual.apply(this, args);
  };
  const start = URL.createObjectURL.bind(URL),
    end = URL.revokeObjectURL.bind(URL);
  URL.createObjectURL = (o) => {
    const url = start(o);
    seen.urls.add(url);
    return url;
  };
  URL.revokeObjectURL = (u) => {
    seen.urls.delete(u);
    end(u);
  };
  const actualWorker = window.Worker;
  window.Worker = class extends actualWorker {
    constructor(...a) {
      super(...a);
      seen.workers.add(this);
      this.addEventListener("message", (e) => {
        if (e.data.type === "result") seen.frames++;
      });
    }
    terminate() {
      seen.workers.delete(this);
      return super.terminate();
    }
  };
  const fake = {
    getUserMedia: async (constraints) => {
      seen.requests++;
      if (!constraints.video || constraints.audio !== false)
        throw Error("Unexpected audio");
      if (seen.policy === "deny")
        throw new DOMException("Test denial", "NotAllowedError");
      const el = create("canvas");
      el.width = 384;
      el.height = 216;
      const ctx = el.getContext("2d");
      const stream = el.captureStream(15),
        track = stream.getVideoTracks()[0];
      seen.tracks.push(track);
      const draw = () => {
        if (track.readyState !== "live") return;
        ctx.fillStyle = "#f4e2bd";
        ctx.fillRect(0, 0, 384, 216);
        ctx.fillStyle = "#103399";
        ctx.fillRect((performance.now() / 5) % 284, 52, 98, 80);
        seen.clock = requestAnimationFrame(draw);
      };
      draw();
      if (seen.policy === "wait")
        await new Promise((done) => (seen.release = done));
      return stream;
    },
  };
  Object.defineProperty(navigator, "mediaDevices", {
    value: fake,
    configurable: true,
  });
}
async function run() {
  const b = await (apple
    ? webkit.launch()
    : chromium.launch({ channel: "chrome" }));
  try {
    const ctx = await b.newContext({
      locale: "en-US",
      serviceWorkers: "block",
      reducedMotion: "reduce",
      viewport: { width: 1440, height: 980 },
    });
    const p = await ctx.newPage(),
      errors = [];
    p.on("pageerror", (err) => {
      errors.push(err.message);
      console.log("script error", err.message);
    });
    p.setDefaultTimeout(35000);
    let fetched = 0,
      breakNext = "",
      media = 0;
    await ctx.route("**/*", (r) => {
      const req = r.request(),
        u = new URL(req.url());
      if (["blob:", "data:"].includes(u.protocol)) return r.continue();
      if (
        u.origin !== base.origin ||
        !["GET", "HEAD"].includes(req.method()) ||
        req.postDataBuffer() ||
        u.href.includes("NEVER-TRANSMIT")
      ) {
        errors.push("Unexpected request");
        return r.abort();
      }
      if (
        u.pathname.startsWith("/runtime/") ||
        u.pathname.startsWith("/weights/")
      )
        fetched++;
      if (u.pathname.endsWith(".mp4")) media++;
      if (breakNext && u.pathname.startsWith(breakNext)) {
        breakNext = "";
        return r.fulfill({ body: "test corruption", status: 200 });
      }
      return r.continue();
    });
    await p.addInitScript(audit);
    const load = async (params) => {
      await p.goto(new URL("browser.html?" + params, base).href);
      await p.waitForFunction(
        () =>
          !!window.visionText &&
          !document.getElementById("camReady").hidden &&
          document.getElementById("example").value,
      );
      assert.deepEqual(errors, []);
    };
    const wait = async (accepted) => {
      await p.waitForFunction(
        (s) =>
          [...s, "error"].includes(
            document.getElementById("signal").dataset.state,
          ),
        accepted,
      );
      const data = await p.evaluate(() => [
        document.getElementById("signal").dataset.state,
        document.getElementById("state").textContent,
      ]);
      assert(accepted.includes(data[0]), data.join(" "));
    };
    const finish = async () => {
      await p.waitForFunction(
        () =>
          !!document.querySelector("#stats")?.textContent.includes("ms") ||
          document.querySelector("#signal").dataset.state === "error",
      );
      await wait(["still", "inspectState", "running", "finish"]);
    };
    const empty = async () => {
      const record = await p.evaluate(() => {
        const a = window.labAudit;
        const pixel = Array.from(
          document
            .getElementById("screen")
            .getContext("2d")
            .getImageData(500, 240, 1, 1).data,
        );
        const extras = Array.from(
          document.querySelectorAll("#score .reportNumbers b"),
        ).some((n) => n.textContent !== "—");
        return [
          a.tracks.filter((t) => t.readyState === "live").length,
          a.urls.size,
          a.workers.size,
          a.media.filter((m) => m.srcObject || m.hasAttribute("src")).length,
          a.originalDraws,
          extras,
          document.getElementById("observation").childElementCount,
          pixel.slice(0, 3),
        ];
      });
      assert.deepEqual(record, [0, 0, 0, 0, 0, false, 0, [7, 19, 33]]);
    };
    const stop = async () => {
      await p.click("#stop");
      await empty();
    };
    await load(
      "lang=ko&model=multi&clip=slab&pair=1&zoom=3&at=4.066&inspect=1",
    );
    assert.equal(fetched + media, 0);
    await p.click("#sample");
    await wait(["inspectState"]);
    assert.equal(await p.locator(".modelReport").count(), 2);
    assert.equal(await p.locator(".reportNumbers b").count(), 8);
    assert((await p.innerText("#stats")).includes("ms"));
    assert.equal(media, 1);
    const a = await p.locator("#labelA").boundingBox(),
      c = await p.locator("#labelB").boundingBox();
    assert(a.x + a.width < c.x);
    assert(
      /YOLO11n/.test(await p.innerText("#labelA")) &&
        /YOLO26n/.test(await p.innerText("#labelB")),
    );
    await p.locator("#divider").press("ArrowRight");
    assert.equal(await p.inputValue("#divider"), "51");
    await p.click('[data-camera="b"]');
    assert(await p.isHidden("#camCompare"));
    await p.click('[data-paint="raw"]');
    assert(await p.isHidden("#modelView"));
    await p.click('[data-paint="skeleton"]');
    await p.click('[data-camera="both"]');
    assert(await p.isHidden("#divider"));
    const panels = async () =>
      p.locator("#screen").evaluate((c) => [c.width, c.height]);
    await p.setViewportSize({ width: 1520, height: 960 });
    await p.waitForSelector("#surface[data-panels='across']");
    assert.deepEqual(await panels(), [1920, 540]);
    await p.setViewportSize({ width: 375, height: 830 });
    await p.waitForSelector("#surface[data-panels='stack']");
    assert.deepEqual(await panels(), [960, 1080]);
    await p.setViewportSize({ width: 1362, height: 950 });
    await p.click('[data-camera="split"]');
    assert.deepEqual(await panels(), [960, 540]);
    const draws = await p.evaluate(() => window.labAudit.draws);
    await p.click("#nextStep");
    await wait(["still"]);
    assert.match(await p.innerText("#timecode"), /^4\.2[67]/);
    await p.click("#inspect");
    await wait(["inspectState"]);
    await p.click("[data-zoom='2']");
    await wait(["still"]);
    await p.locator("#mapPick").press("ArrowRight");
    await wait(["still"]);
    assert.equal(await p.evaluate(() => window.labAudit.draws), draws);
    await p.click('[data-paint="overlay"]');
    assert((await p.evaluate(() => window.labAudit.draws)) > draws);
    await p.selectOption("#pace", "five");
    await wait(["still"]);
    await p.click("#pause");
    await wait(["running"]);
    await p.waitForFunction(
      () =>
        document.querySelectorAll("#observation .obsA i[class]").length >= 3,
    );
    await p.click("#pause");
    await wait(["still"]);
    const t = await p.innerText("#timecode");
    await p.waitForTimeout(750);
    assert.equal(await p.innerText("#timecode"), t);
    await p.locator("#playhead").fill("6.021");
    await wait(["still"]);
    assert.match(await p.innerText("#timecode"), /^6\.0/);
    await stop();
    console.log(
      "Same-frame pair, shift test, seek, step, split, skeleton and pause passed",
    );
    await load("lang=en&model=multi&clip=hall");
    const file = {
      name: "NEVER-TRANSMIT.mp4",
      mimeType: "video/mp4",
      buffer: fs.readFileSync(path.join(__dirname, "../media/hall.mp4")),
    };
    const publicBefore = media;
    await p.setInputFiles("#file", file);
    await finish();
    assert.equal(await p.inputValue("#file"), "");
    assert(await p.isDisabled("#share"));
    assert.equal(media, publicBefore);
    assert(
      !p.url().includes("NEVER") &&
        !(await p.innerText("body")).includes("NEVER"),
    );
    await p.click("#stop");
    await empty();
    await p.setInputFiles("#file", file);
    await p.waitForFunction(() => window.labAudit.urls.size > 0);
    await p.selectOption("#mode", "vehicle");
    await p.waitForTimeout(550);
    assert.equal(
      await p.evaluate(
        () => window.labAudit.urls.size + window.labAudit.workers.size,
      ),
      0,
    );
    assert.equal(await p.getAttribute("#signal", "data-state"), "preview");
    await p.setInputFiles("#file", {
      ...file,
      buffer: Buffer.from("broken test video"),
    });
    await wait(["error"]);
    await empty();
    console.log("Private file, cancellation, reset and invalid input passed");

    await load("lang=en&model=multi");
    const policy = (value) =>
      p.evaluate((x) => {
        window.labAudit.policy = x;
      }, value);
    await policy("deny");
    await p.click("#camera");
    await wait(["error"]);
    await empty();
    assert.match(await p.innerText("#state"), /permission/);
    await policy("wait");
    await p.click("#camera");
    await p.waitForFunction(() => window.labAudit.release);
    await p.click("#stop");
    await p.evaluate(() => window.labAudit.release());
    await p.waitForFunction(
      () => window.labAudit.tracks.at(-1).readyState === "ended",
    );
    await empty();
    await policy("test");
    for (const reason of ["mute", "ended", "hidden", "stop"]) {
      await p.click("#camera");
      await finish();
      assert(await p.isDisabled("#share"));
      assert(await p.isDisabled("#playhead"));
      assert(await p.isDisabled("#pace"));
      assert.equal(
        await p.evaluate(
          () =>
            window.labAudit.tracks.filter((t) => t.readyState === "live")
              .length,
        ),
        1,
      );
      if (reason === "stop") {
        await p.click("#pause");
        await wait(["still"]);
        assert.match(await p.innerText("#state"), /still connected/i);
        await p.click("#pause");
        await wait(["running"]);
        await p.click("#stop");
      } else
        await p.evaluate((why) => {
          if (why === "hidden") {
            Object.defineProperty(document, "hidden", {
              value: true,
              configurable: true,
            });
            document.dispatchEvent(new Event("visibilitychange"));
            delete document.hidden;
          } else window.labAudit.tracks.at(-1).dispatchEvent(new Event(why));
        }, reason);
      await empty();
      await p.waitForTimeout(280);
      await empty();
    }
    assert.equal(media, publicBefore);
    console.log(
      "Virtual camera, denial, late permission, mute, end, tab hiding and explicit release passed",
    );
    await load("lang=en&model=vehicle&clip=tipper");
    for (const breakUrl of ["/media/", "/runtime/ort.min.js", "/weights/"]) {
      breakNext = breakUrl;
      await p.click("#sample");
      await wait(["error"]);
      await empty();
      assert.equal(breakNext, "");
    }
    await p.click("#sample");
    await finish();
    await p.waitForFunction(
      () =>
        document.querySelectorAll("#observation .obsA i[class]").length >= 3,
    );
    await stop();
    console.log(
      "Corrupt sample, runtime and model rejected. Retry with verified bytes passed",
    );
    assert.deepEqual(errors, []);
    await ctx.close();
  } finally {
    await b.close();
  }
}
run().catch((e) => {
  console.error(e);
  process.exitCode = 1;
});
