// Field desk in a real browser: the picture, its key, the counts and the people
// only one model marked fit one screen, agree with the saved boxes and stay put
// while the video plays. Opens public pages only. No camera or file picker.
"use strict";
const assert = require("node:assert/strict");
const pw = require("playwright-core");
const core = require("../watch-core.js");
const data = require("../outputs/watch.json");
const base = new URL(process.argv[2] || "http://127.0.0.1:8787/");
assert.match(base.href, /^http:\/\/127\.0\.0\.1:\d+\/$/);
const webkit = process.env.ENGINE === "webkit";
const keys = ["G424", "bridge", "G423", "G340"];
const pairs = Object.fromEntries(
  keys.map((k) => {
    const [a, b] = data.cases[k].boxes;
    return [k, a.map((boxes, i) => core.compare(boxes, b[i]))];
  }),
);
const box = (p, selector) =>
  p.locator(selector).evaluate((e) => {
    const r = e.getBoundingClientRect();
    return [r.x, r.y + scrollY, r.width, r.height].map(Math.round);
  });
const numbers = (p, selector) =>
  p.locator(selector).evaluateAll((all) => all.map((e) => +e.textContent));

async function open(b, [width, height], lang, query = "", hash = "") {
  const c = await b.newContext({
    viewport: { width, height },
    hasTouch: width < 900,
    locale: "en-US",
  });
  const p = await c.newPage();
  p.problems = [];
  p.on("pageerror", (e) => p.problems.push(e.message));
  await p.goto(new URL("watch.html?lang=" + lang + query + hash, base).href);
  await p.waitForFunction(
    () => document.querySelector("video").readyState > 1 && !!document.querySelector("#tools summary"),
  );
  return p;
}
// The screen shows what the saved boxes say at this moment.
async function agrees(p, cam, frame) {
  const now = pairs[cam][frame];
  assert.equal(await p.inputValue("#time"), String(frame));
  assert.deepEqual(await numbers(p, "#layers b"), [0, 1].map((m) => data.cases[cam].boxes[m][frame].length));
  assert.deepEqual(await numbers(p, "#tally dd"), [now.both, ...now.only.map((v) => v.length)]);
  assert.equal(await p.locator("#only button").count(), core.apart(now));
  assert.equal(await p.locator("#only p").count(), core.apart(now) ? 0 : 1);
}

async function firstScreen(b) {
  for (const [size, lang] of [
    [[320, 640], "en"],
    [[390, 844], "ko"],
    [[390, 844], "en"],
    [[390, 844], "ja"],
    [[820, 1180], "ja"],
    [[1440, 900], "ko"],
    [[1440, 900], "en"],
  ])
    for (const cam of size[0] === 390 ? keys : ["G424"]) {
      const p = await open(b, size, lang, "&cam=" + cam);
      const where = [size[0], lang, cam].join(" ");
      await agrees(p, cam, 30);
      const v = await p.evaluate(() => {
        const bottom = (s) => document.querySelector(s).getBoundingClientRect().bottom;
        return {
          wide: document.documentElement.scrollWidth,
          controls: bottom("#jump"),
          people: bottom("#only"),
          small: [...document.querySelectorAll("main button, main summary, #routes a")]
            .filter((e) => e.checkVisibility())
            .map((e) => [e.id || e.textContent, e.offsetWidth, e.offsetHeight])
            .filter(([, w, h]) => w < 40 || h < 40),
        };
      });
      assert.equal(v.wide, size[0], where);
      assert.deepEqual(v.small, [], where);
      if (size[0] > 320) assert(v.people <= size[1] && v.controls <= size[1], where + JSON.stringify(v));
      assert.deepEqual(p.problems, []);
      await p.context().close();
    }
}

async function differences(b) {
  const p = await open(b, [390, 844], "ko");
  // The bars above and below the line are the people only A or only B marked.
  for (const [i, cam] of keys.entries()) {
    await p.locator("#cams button").nth(i).click();
    await p.waitForFunction((k) => document.querySelector("video").currentSrc.includes(k) && document.querySelector("video").readyState > 1, cam);
    const bars = await p.locator("#track svg g").evaluateAll((all) => all.map((g) => g.childElementCount));
    assert.deepEqual(bars, [0, 1].map((m) => pairs[cam].filter((f) => f.only[m].length).length), cam);
    const { frames, equalCounts } = core.disagreement(pairs[cam]);
    const whole = await p.textContent("#whole");
    assert(whole.includes(String(frames)) && (!equalCounts || whole.includes(String(equalCounts))), whole);
    // Every press goes to the next moment worth looking at, then starts over.
    const stops = core.stops(pairs[cam]);
    if (stops.length < frames) assert(whole.includes(String(stops.length)), whole);
    let at = 30;
    for (let n = 0; n < Math.min(4, stops.length); n++) {
      const next = stops.find((f) => f > at) ?? stops[0];
      await p.click("#jump");
      await agrees(p, cam, next);
      assert.equal(await p.evaluate(() => scrollY), 0);
      at = next;
    }
  }
  assert.deepEqual(p.problems, []);
  await p.context().close();
}

async function controls(b) {
  const p = await open(b, [1440, 900], "en", "&f=12");
  await agrees(p, "G424", 12);
  // Press and drag on the strip, then the keyboard.
  const [x, y, w, h] = await box(p, "#track");
  await p.mouse.move(x + w * 0.25, y + h / 2);
  await p.mouse.down();
  await p.mouse.move(x + w * 0.61, y + h / 2, { steps: 4 });
  await p.mouse.up();
  await agrees(p, "G424", 30);
  await p.keyboard.press("ArrowRight");
  await agrees(p, "G424", 31);
  assert.equal(new URL(p.url()).searchParams.get("f"), "31");
  // Turning one model off hides its boxes and keeps both counts.
  const ink = () =>
    p.evaluate(() => {
      const c = document.querySelector("#map"),
        d = c.getContext("2d").getImageData(0, 0, c.width, c.height).data;
      const seen = [0, 0];
      for (let i = 0; i < d.length; i += 4)
        if (d[i + 3] > 200) seen[d[i] > d[i + 2] ? 1 : 0]++;
      return seen;
    });
  const both = await ink();
  assert(both[0] > 100 && both[1] > 100, both.join());
  await p.locator("#layers button").nth(1).click();
  const onlyA = await ink();
  assert(onlyA[0] > 100 && onlyA[1] === 0, onlyA.join());
  await agrees(p, "G424", 31);
  await p.locator("#layers button").nth(1).click();
  // A close-up opens the picture around that person.
  await p.click("#jump");
  const person = await p.locator("#only button").first().evaluate((e) => e.box);
  await p.locator("#only button").first().click();
  assert.equal(await p.getAttribute("#zoom", "aria-pressed"), "true");
  const inside = await p.evaluate(([l, t, r, bottom]) => {
    const s = document.querySelector("#stage").getBoundingClientRect(),
      c = document.querySelector("#map").getBoundingClientRect();
    const px = c.x + ((l + r) / 2) * c.width,
      py = c.y + ((t + bottom) / 2) * c.height;
    return px > s.x && px < s.right && py > s.y && py < s.bottom && c.width > s.width * 1.9;
  }, person);
  assert(inside);
  // The magnifier stays off the picture and opens on somebody only one marked.
  await p.fill("#time", "23");
  await agrees(p, "G424", 23);
  if ((await p.getAttribute("#zoom", "aria-pressed")) === "true") await p.click("#zoom");
  await p.click("#zoom");
  const [stage, zoom] = [await box(p, "#stage"), await box(p, "#zoom")];
  assert(zoom[1] >= stage[1] + stage[3], "the magnifier covers the picture");
  const alone = data.cases.G424.boxes[0][23].filter((_, i) => pairs.G424[23].only[0].includes(i));
  const shown = await p.evaluate((people) => {
    const s = document.querySelector("#stage").getBoundingClientRect(),
      c = document.querySelector("#map").getBoundingClientRect();
    return people.filter(([l, t, r, bottom]) => {
      const px = c.x + ((l + r) / 2) * c.width,
        py = c.y + ((t + bottom) / 2) * c.height;
      return px > s.x && px < s.right && py > s.y && py < s.bottom;
    }).length;
  }, alone);
  assert(shown > 0, "2x shows nobody only one model marked");
  await p.click("#zoom");
  // Another language keeps the clip, the moment and what is open.
  await p.click("#rule summary");
  await p.click("#paths summary");
  const before = await p.inputValue("#time");
  await p.evaluate(() => {
    document.documentElement.lang = "ja";
    dispatchEvent(new Event("visionlanguage"));
  });
  assert.equal(await p.textContent("#title"), "2つのモデルはどこで違う？");
  assert.equal(await p.inputValue("#time"), before);
  assert.equal(await p.locator("#paths").evaluate((e) => e.open), true);
  assert.deepEqual(p.problems, []);
  await p.context().close();
}

// Nothing below the picture may move while it plays.
async function playing(b) {
  for (const size of [[390, 844], [1440, 900]]) {
    const p = await open(b, size, "ko", "&f=0");
    const parts = ["#layers", "#track", "#jump", "#tally", "#only", "#whole", "#experiments"];
    const at = () => Promise.all(parts.map((s) => box(p, s)));
    const start = JSON.stringify(await at());
    await p.click("#play");
    const seen = new Set();
    for (let n = 0; n < 16; n++) {
      await p.waitForTimeout(150);
      assert.equal(JSON.stringify(await at()), start, size[0] + " px, moved while playing");
      seen.add(await p.locator("#only button").count());
    }
    assert(seen.size > 1, "the number of close-ups never changed");
    await p.click("#play");
    assert(+(await p.inputValue("#time")) >= 5);
    await agrees(p, "G424", +(await p.inputValue("#time")));
    assert.deepEqual(p.problems, []);
    await p.context().close();
  }
}

async function finger(b) {
  const p = await open(b, [390, 844], "en");
  const cdp = await p.context().newCDPSession(p);
  const swipe = async (from, to) => {
    const at = ([x, y]) => [{ x, y }];
    await cdp.send("Input.dispatchTouchEvent", { type: "touchStart", touchPoints: at(from) });
    for (let n = 1; n <= 8; n++)
      await cdp.send("Input.dispatchTouchEvent", {
        type: "touchMove",
        touchPoints: at(from.map((v, i) => v + ((to[i] - v) * n) / 8)),
      });
    await cdp.send("Input.dispatchTouchEvent", { type: "touchEnd", touchPoints: [] });
    // Let the page finish gliding.
    for (let last = -1, now = 0; now !== last; ) {
      last = now;
      await p.waitForTimeout(250);
      now = await p.evaluate(() => scrollY);
    }
  };
  const [x, y, w, h] = await box(p, "#track");
  // Moving up over the strip scrolls the page and keeps the moment.
  await swipe([x + 40, y + h / 2], [x + 44, y - 320]);
  assert((await p.evaluate(() => scrollY)) > 100);
  await agrees(p, "G424", 30);
  await p.evaluate(() => scrollTo(0, 0));
  // Moving sideways changes the moment and keeps the page.
  await swipe([x + w * 0.61, y + h / 2], [x + w * 0.21, y + h / 2 + 3]);
  assert.equal(await p.evaluate(() => scrollY), 0);
  await agrees(p, "G424", 10);
  await p.touchscreen.tap(x + w * 0.5 + 2, y + h / 2);
  await agrees(p, "G424", 25);
  await p.context().close();
}

async function experiments(b) {
  const p = await open(b, [390, 844], "en");
  await p.click("#paths summary");
  assert((await p.textContent("#pathPlay")).includes("Play"));
  const facts = () => p.locator("#pathFacts dd").allTextContents();
  const count = (join, skip) =>
    String(new Set(core.series(data.cases.G424.boxes[0], join, skip).flat().map((v) => v.id)).size);
  assert.equal((await facts())[0], count(true, false));
  await p.click("#drop");
  assert.equal((await facts())[0], count(true, true));
  await p.click("#motion");
  assert.equal((await facts())[0], count(false, true));
  // A skipped frame is unknown, not empty.
  await p.locator("#pathTime").evaluate((e) => {
    e.value = 32;
    e.dispatchEvent(new Event("input"));
  });
  assert.deepEqual((await facts()).slice(1), ["—", "—"]);
  await p.click("#drop");
  await p.click("#motion");
  // The zone follows the pointer and the picture stays next to its result.
  await p.locator("#field").scrollIntoViewIfNeeded();
  const [x, y, w, h] = await box(p, "#field");
  const top = await p.evaluate(() => scrollY);
  await p.mouse.move(x + w * 0.5, y - top + h / 2);
  await p.mouse.down();
  await p.mouse.move(x + w * 0.2, y - top + h / 2, { steps: 5 });
  await p.mouse.up();
  const zone = +(await p.inputValue("#zone")) / 100;
  assert(Math.abs(zone - 0.08) < 0.02, String(zone));
  const stats = core.zone(core.series(data.cases.G424.boxes[0], true, false), zone);
  assert.deepEqual((await facts()).slice(1), [String(stats[32].count), stats[32].seconds.toFixed(1) + " s"]);
  const near = await p.evaluate(
    () => document.querySelector("#event").getBoundingClientRect().bottom - document.querySelector("#field").getBoundingClientRect().top,
  );
  assert(near < 600, "picture and result " + near + " px apart");
  if (stats.at(-1).events.length) {
    await p.click("#event");
    const at = +(await p.inputValue("#pathTime"));
    assert(stats.at(-1).events.some((e) => e.i === at));
  }
  // A search result opens its clip at the top with the picture in view.
  await p.click("#search summary");
  await p.locator("#matches button").first().click();
  await p.waitForTimeout(200);
  const stage = await p.locator("#stage").evaluate((e) => e.getBoundingClientRect().toJSON());
  assert(stage.top >= 0 && stage.bottom <= 844);
  assert.equal(await p.locator("#cams button").nth(1).getAttribute("aria-pressed"), "true");
  assert.deepEqual(p.problems, []);
  await p.context().close();
  // The guides link to the device comparison.
  for (const size of [[390, 844], [1440, 900]]) {
    const q = await open(b, size, "en", "", "#results");
    await q.waitForSelector("#device[open]");
    await q.waitForTimeout(500);
    const r = await q.locator("#device").evaluate((e) => e.getBoundingClientRect().toJSON());
    assert(r.top >= 0 && r.top < size[1] / 2, String(r.top));
    assert.equal(await q.locator("#labels").evaluate((e) => e.open), false);
    assert.deepEqual(q.problems, []);
    await q.context().close();
  }
}

(async () => {
  const b = await (webkit
    ? pw.webkit.launch()
    : pw.chromium.launch({ channel: "chrome" }));
  try {
    for (const step of [firstScreen, differences, controls, playing, ...(webkit ? [] : [finger]), experiments]) {
      await step(b);
      console.log("ok " + step.name);
    }
  } finally {
    await b.close();
  }
})().catch((e) => {
  console.error(e);
  process.exitCode = 1;
});
