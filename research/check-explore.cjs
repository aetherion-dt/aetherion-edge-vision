// Public routes only. No media picker, getUserMedia, model files or permissions.
// Set EXPLORE_ROUTES=1 to open every listed activity in all three languages.
"use strict";
const assert = require("node:assert/strict");
const pw = require("playwright-core");
const files = new Set(require("../public-files.json"));
const root = new URL(process.argv[2] || "http://127.0.0.1:8787/");
const webkit = process.env.ENGINE === "webkit";
const visitAll = process.env.EXPLORE_ROUTES === "1";
const languages = ["ko", "en", "ja"];
const project = "https://vision.atrn.ai/";
assert(
  root.href === project || /^http:\/\/127\.0\.0\.1:\d+\/$/.test(root.href),
);

// The shared header may use two rows on a phone, one on a wide screen.
const headerLimit = (width) => (width <= 700 ? 116 : width <= 1100 ? 84 : 64);

function staticChecks(tasks, questions) {
  const known = new Map(tasks.map((task) => [task.key, task]));
  const listed = questions.flatMap(({ picks }) => picks);
  assert.deepEqual(new Set(listed), new Set(known.keys()));
  const ids = new Set(),
    urls = new Set(),
    destinations = new Set();
  for (const task of tasks) {
    const { key, to, tags, kind, sources, aliases, text } = task;
    assert.match(key, /^[a-zA-Z]+$/);
    assert(!ids.has(key) && !urls.has(to), key);
    ids.add(key);
    urls.add(to);
    assert.match(
      to,
      /^(?:[a-z][a-z-]*\.html|motion-stage\/(?:(?:transfer|hands)\.html)?|\.\/)(?:\?[a-zA-Z0-9.&=-]+)?(?:#[\w-]+)?$/,
    );
    const u = new URL(to, root);
    const relative = u.pathname.slice(root.pathname.length);
    const name = relative + (u.pathname.endsWith("/") ? "index.html" : "");
    assert(
      u.origin === root.origin &&
        files.has(name) &&
        !u.searchParams.has("lang"),
      name,
    );
    destinations.add(name);
    assert(
      tags.length &&
        tags.every((v) =>
          [
            "people",
            "tracking",
            "fall",
            "ppe",
            "fire",
            "vehicle",
            "channels",
          ].includes(v),
        ),
    );
    assert(aliases.length);
    assert.match(sources, /^[pcfsd]+$/);
    assert(["run", "saved", "tool", "study"].includes(kind));
    if (sources.includes("c")) assert.equal(kind, "run", key);
    if (task.ownPath) {
      assert.equal(new URL(task.ownPath, root).origin, root.origin);
      assert.equal(new URL(task.ownPath, root).pathname, u.pathname);
      assert.match(task.ownPath, /^[a-z-]+\.html\?view=local$/);
    }
    if (task.own) {
      assert.equal(task.own.length, 3);
      assert.match(task.own[1][0], /[가-힣]/);
      for (const [title, note] of task.own) assert(title && note);
    }
    assert.equal(text.length, 3);
    text.forEach(([title, description], index) => {
      assert(title.trim().length > 2 && description.trim().length > 10);
      if (index === 1) assert.match(title + description, /[가-힣]/);
      else assert.doesNotMatch(title + description, /[가-힣]/);
      if (index === 2) assert.match(title + description, /[あ-んア-ヶ]/);
    });
  }
  const interactive = [...files].filter(
    (f) =>
      f.endsWith(".html") &&
      !/^(findings|fall-study)\./.test(f) &&
      f !== "explore.html",
  );
  assert.deepEqual(destinations, new Set(interactive));
}

async function test() {
  const b = await (webkit
    ? pw.webkit.launch()
    : pw.chromium.launch({ channel: "chrome" }));
  const issues = [],
    reqs = new Set();
  let layouts = 0,
    opened = 0;
  const make = async (block) => {
    const p = await b.newPage({
      locale: "en-US",
      colorScheme: "light",
      reducedMotion: "reduce",
      serviceWorkers: "block",
    });
    p.setDefaultTimeout(17000);
    p.on("pageerror", (e) => issues.push(e.message));
    p.on("response", (r) => {
      if (r.status() >= 400) issues.push([r.status(), r.url()]);
    });
    await p.addInitScript((block) => {
      if (block)
        Object.defineProperty(window, "localStorage", {
          get() {
            throw new DOMException("Disabled", "SecurityError");
          },
        });
      if (navigator.mediaDevices)
        Object.defineProperty(navigator.mediaDevices, "getUserMedia", {
          value: async () => {
            window.unexpectedMedia = true;
            throw new Error("Camera access outside test scope");
          },
        });
    }, block);
    await p.route("**/*", (r) => {
      const req = r.request(),
        u = new URL(req.url());
      if (u.protocol === "blob:" || u.protocol === "data:") return r.continue();
      if (
        u.origin !== root.origin ||
        !u.pathname.startsWith(root.pathname) ||
        !["GET", "HEAD"].includes(req.method()) ||
        /\.onnx$|not-a-public-value/.test(u.href)
      ) {
        issues.push([req.method(), u.hostname, u.pathname]);
        return r.abort();
      }
      reqs.add(u.pathname.slice(root.pathname.length));
      return r.continue();
    });
    return p;
  };
  const ready = (p, lang) =>
    p.waitForFunction((lang) => {
      const menu = document.getElementById("demo-menu")?.shadowRoot;
      if (document.body?.dataset.visionSection)
        return document.documentElement.lang === lang &&
          menu?.querySelectorAll("nav [aria-current]").length === 1 &&
          document.querySelector("video")?.readyState >= 2 &&
          !document.querySelector('[aria-busy="true"]');
      return (
        window.visionText &&
        document.documentElement.lang === lang &&
        menu?.querySelector("#locale")?.value === lang &&
        menu.querySelectorAll("nav [aria-current]").length === 1
      );
    }, lang);
  const route = (p, lang) =>
    p.goto(new URL("explore.html?lang=" + lang, root).href);
  const count = (p) => p.locator("#xGrid a").count();
  const keys = (p) =>
    p.locator("#xGrid a").evaluateAll((all) => all.map((a) => a.dataset.key));
  const inView = (p, key, reach = 0) =>
    p.waitForFunction(
      ([key, reach]) => {
        const r = document.getElementById("demo-" + key)?.getBoundingClientRect();
        return r && r.top >= -1 - reach && r.bottom <= innerHeight + 1 + reach;
      },
      [key, reach],
    );
  try {
    const p = await make(true);
    await route(p, "ko");
    await ready(p, "ko");
    await p.waitForSelector("#xGrid a");
    const { tasks, questions } = await p.evaluate(() => ({
      tasks: window.demoTasks,
      questions: window.demoQuestions,
    }));
    staticChecks(tasks, questions);
    const every = tasks.map((task) => task.key).sort();
    assert.deepEqual((await keys(p)).sort(), every);
    const looks = async () => {
      const data = await p.evaluate(() => {
        const menu = document.querySelector("#demo-menu").shadowRoot;
        const title = menu.querySelector(".top");
        const spills = [
          ...document.querySelectorAll(
            "#xDesk a,#xDesk button,#xDesk select,#xDesk input,#xDesk .xCaption,#xDesk .xName",
          ),
          ...menu.querySelectorAll(".top > *"),
        ]
          .filter((n) => {
            const r = n.getBoundingClientRect();
            return (
              r.width > 0 &&
              (r.right > innerWidth + 1 ||
                r.left < -1 ||
                (n.scrollWidth > n.clientWidth + 2 &&
                  n.matches("button,.xCaption,.xName")))
            );
          })
          .map((n) => n.id || n.className);
        return {
          body: document.documentElement.scrollWidth - innerWidth,
          controls: title.offsetHeight,
          size: Math.min(
            ...[
              ...document.querySelectorAll(
                "#xDesk :is(select,input,button,.xChip,.xFoot a,.xGo,#xList)",
              ),
              ...title.querySelectorAll("select,button,.discover"),
            ]
              .map((n) => n.getBoundingClientRect().height)
              .filter(Boolean),
          ),
          spills,
          words:
            document.documentElement.lang !== "ko" &&
            (
              document.body.innerText +
              " " +
              Array.from(
                title.querySelectorAll("a,button,b"),
                (n) => n.innerText,
              ).join(" ") +
              " " +
              menu.querySelector("nav").innerText
            ).match(/[가-힣]+/g),
          width: innerWidth,
          lang: document.documentElement.lang,
        };
      });
      assert(
        data.body <= 1 &&
          data.controls <= headerLimit(data.width) &&
          data.size >= 40 &&
          !data.spills.length &&
          !data.words,
        JSON.stringify(data),
      );
      layouts++;
    };
    for (const lang of languages) {
      await p.selectOption("#demo-menu #locale", lang);
      await ready(p, lang);
      for (const theme of [0, 1]) {
        for (const width of [
          320, 350, 375, 390, 414, 480, 589, 700, 768, 805, 1024, 1100, 1101,
          1210, 1280, 1440,
        ]) {
          await p.setViewportSize({ width, height: 833 });
          await looks();
        }
        await p.click("#demo-menu #theme");
      }
      const refs = await p
        .locator("#demo-menu nav a:not(.git),#xGrid a,#xTopics a")
        .evaluateAll((items) => items.map((n) => n.href));
      for (const ref of refs)
        assert.equal(new URL(ref).searchParams.get("lang"), lang, ref);
      assert.equal(
        await p.locator("#xCredits").getAttribute("href"),
        "https://github.com/aetherion-dt/aetherion-edge-vision/blob/main/media/SOURCES" +
          (lang === "en" ? "" : "." + lang) +
          ".md",
      );
    }
    await p.waitForFunction(() =>
      [...document.images].every((x) => x.complete && x.naturalWidth),
    );
    assert.equal(await p.locator("#xGrid .xTile .xSeconds").count(), 3);
    await p.click("#xScale");
    assert.equal(await p.locator(".xSequence").isVisible(), false);
    await p.click("#xScale");
    assert(await p.locator(".xSequence").isVisible());
    for (const value of ["file", "camera", "public", "synthetic", "all"]) {
      await p.selectOption("#xInput", value);
      const cards = await p
        .locator("#xGrid a")
        .evaluateAll((items) => items.map((it) => [it.dataset.key, it.href]));
      const expected = tasks.filter(
        (x) => value === "all" || x.sources.includes(value[0]),
      );
      assert.deepEqual(
        cards.map((x) => x[0]).sort(),
        expected.map((x) => x.key).sort(),
      );
      if (value === "camera" || value === "file") {
        const target = new URL(cards.find((x) => x[0] === "crew")[1]);
        assert.equal(target.searchParams.get("view"), "local");
        assert(!target.searchParams.has("still"));
        const zoom = new URL(cards.find((x) => x[0] === "zoom")[1]);
        assert.equal(zoom.searchParams.get("view"), "local");
        assert.equal(zoom.searchParams.get("input"), value);
        assert.equal(await p.locator("#xGrid img").count(), 0);
      }
    }
    await p.selectOption("#demo-menu #locale", "ko");
    // Every question opens on its recommended demo and lists the whole subject.
    for (const { key, ask, picks } of questions) {
      await p.click('[data-tag="' + key + '"]');
      assert.equal(await p.innerText("#xAsk"), ask[1]);
      assert.equal(new URL(p.url()).searchParams.get("topic"), key);
      const shown = await keys(p);
      assert.deepEqual(shown.slice(0, picks.length), picks, key);
      assert.equal(new Set(shown).size, shown.length, key);
      for (const task of tasks)
        if (task.tags.includes(key)) assert(shown.includes(task.key), key);
      assert.equal(await p.locator("#xGrid .xPick").count(), 1);
      assert.match(await p.innerText("#xSummary"), new RegExp("\\b" + shown.length));
    }
    await p.click('[data-tag="fall"]');
    await p.selectOption("#xInput", "camera");
    assert.equal(
      await count(p),
      tasks.filter((x) => x.tags.includes("fall") && x.sources.includes("c"))
        .length,
    );
    await p.selectOption("#xKind", "saved");
    assert.equal(await count(p), 0);
    assert(await p.locator("#xEmpty").isVisible());
    await p.click("#xRestart");
    await p.fill("#xQuery", "not-a-public-value <img onerror=alert(1)>");
    assert.equal(await count(p), 0);
    assert(!p.url().includes("not-a-public-value"));
    await p.keyboard.press("Escape");
    await p.waitForFunction(
      (n) => xGrid.querySelectorAll("a").length === n,
      tasks.length,
    );
    for (const term of [
      "ＹＯＬＯ２６ｓ",
      "공사현장",
      "ヘルメット",
      "WebGPU",
      "camera",
      "火災",
      "낙상",
      "RT DETR",
    ]) {
      await p.fill("#xQuery", term);
      assert((await count(p)) > 0, term);
    }
    assert(
      [...reqs].every(
        (name) => !/\.(mp4|mov|webm|onnx|wasm|m3u8)$/i.test(name),
      ),
    );
    await p.fill("#xQuery", "");
    await p.selectOption("#xKind", "run");
    await p.fill("#xQuery", "연기");
    await p.selectOption("#demo-menu #locale", "ja");
    assert.equal(await p.inputValue("#xQuery"), "연기");
    assert.equal(await p.locator('#xGrid [data-key="smoke"]').count(), 1);
    await p.click('#xGrid [data-key="smoke"]');
    await ready(p, "ja");
    assert.equal(new URL(p.url()).searchParams.get("view"), "local");
    await p.click("#demo-menu .discover");
    await p.waitForSelector("#xGrid a");
    await ready(p, "ja");
    assert.equal(await p.inputValue("#xQuery"), "연기");
    assert.equal(await p.inputValue("#xKind"), "run");
    assert(!decodeURI(p.url()).includes("연기"));
    await p.click("#xReset");
    await p.evaluate(() => document.activeElement.blur());
    await p.keyboard.press("/");
    assert.equal(await p.evaluate(() => document.activeElement.id), "xQuery");
    await p.setViewportSize({ width: 390, height: 840 });
    // On a phone the page opens on the questions. The whole list is one tap away.
    await p.waitForFunction(() => !xGrid.querySelector("a"));
    await p.click('[data-tag="all"]');
    assert.deepEqual((await keys(p)).sort(), every);
    assert.equal(await p.locator("#xGrid img").count(), 0);
    await p.click("#demo-menu #more");
    assert.equal(
      await p.locator("#demo-menu #more").getAttribute("aria-expanded"),
      "true",
    );
    for (const id of ["motion-board-link", "tiles-link"]) {
      const group = p.locator("#demo-menu nav details").filter({ has: p.locator("#" + id) });
      if (!(await group.evaluate((entry) => entry.open)))
        await group.locator("summary").click();
      assert(await group.locator("#" + id).isVisible());
    }
    await p.keyboard.press("Escape");
    assert.equal(
      await p.locator("#demo-menu #more").getAttribute("aria-expanded"),
      "false",
    );
    await p.click('#xGrid [data-key="kit"]');
    await ready(p, "ja");
    await p.click("#demo-menu .discover");
    await p.waitForSelector('#xGrid [data-key="kit"]', { state: "attached" });
    await p.waitForFunction(() => {
      const r = document
        .querySelector('[data-key="kit"]')
        .getBoundingClientRect();
      return r.top > -1 && r.top < innerHeight - 20;
    });
    assert(!(await p.evaluate(() => window.unexpectedMedia)));
    await p.close();

    // One visit on a phone: ask, open, read, come back to the same place.
    const phone = await make(false);
    const at = () => phone.evaluate(() => Math.round(scrollY));
    const back = async (lang) => {
      await phone.click("#demo-menu .discover");
      await phone.waitForURL(/explore\.html/);
      await phone.waitForSelector("#xGrid a");
      await ready(phone, lang);
    };
    for (const [width, height] of [
      [390, 844],
      [320, 640],
    ]) {
      await phone.setViewportSize({ width, height });
      await route(phone, "en");
      await ready(phone, "en");
      assert.equal(await count(phone), 0);
      const ask = await phone.evaluate(() => ({
        page: document.documentElement.scrollHeight,
        rows: [...document.querySelectorAll("#xTopics a")].map((a) => {
          const r = a.getBoundingClientRect();
          return [Math.round(r.height), Math.round(r.bottom)];
        }),
      }));
      assert.equal(ask.rows.length, questions.length + 1);
      assert(ask.rows.every(([size]) => size >= 44));
      if (height === 844)
        assert(ask.rows.at(-1)[1] <= height, JSON.stringify(ask));
      assert(ask.page < 1500, JSON.stringify(ask));

      await phone.evaluate(() => scrollTo(0, 120));
      await phone.click('[data-tag="people"]');
      assert.equal(await at(), 0);
      assert.equal(
        await phone.evaluate(() => document.activeElement.id),
        "xAsk",
      );
      assert(await phone.locator("#xList").isVisible());
      assert.equal(await phone.locator("#xQuery").isVisible(), false);
      assert.equal((await keys(phone))[0], "split");
      if (height === 844) await inView(phone, "split");
      // Back from the answer returns to the questions where they were left.
      await phone.goBack();
      await phone.waitForFunction(() => !xGrid.querySelector("a"));
      assert(Math.abs((await at()) - 120) <= 1, String(await at()));
      await phone.goForward();
      await phone.waitForSelector("#demo-crew");

      await phone.locator("#demo-distance").scrollIntoViewIfNeeded();
      const left = await at();
      assert(left > 200);
      const open = async () => {
        await phone.click("#demo-distance");
        await phone.waitForURL((u) => !u.pathname.endsWith("/explore.html"));
        await ready(phone, "en");
      };
      await open();
      await back("en");
      assert.equal(new URL(phone.url()).searchParams.get("topic"), "people");
      await inView(phone, "distance");
      assert(Math.abs((await at()) - left) <= 2, left + " " + (await at()));

      // A second demo in between does not lose the place.
      await open();
      await phone.goto(new URL("tiles.html?lang=en", root).href);
      await ready(phone, "en");
      await back("en");
      assert.equal(new URL(phone.url()).searchParams.get("topic"), "people");
      await inView(phone, "distance");

      // Neither does another language.
      await open();
      await phone.selectOption("#demo-menu #locale", "ko");
      await ready(phone, "ko");
      await back("ko");
      assert.equal(new URL(phone.url()).searchParams.get("topic"), "people");
      assert.equal(await phone.innerText("#xAsk"), questions.find(q => q.key === "people").ask[1]);
      await inView(phone, "distance");
      await phone.click("#xList");
      await phone.waitForFunction(() => !xGrid.querySelector("a"));
      assert(!new URL(phone.url()).searchParams.has("topic"));
      await phone.selectOption("#demo-menu #locale", "en");
      await ready(phone, "en");
    }
    // Typing keeps the field in place and never leaves the page.
    const field = () =>
      phone.evaluate(() => Math.round(xQuery.getBoundingClientRect().top));
    const before = await field();
    await phone.fill("#xQuery", "smoke or steam");
    assert.equal(await field(), before);
    assert.equal((await keys(phone))[0], "indoor");
    await phone.click("#demo-indoor");
    await phone.waitForURL((u) => !u.pathname.endsWith("/explore.html"));
    await ready(phone, "en");
    assert(
      !(await phone.evaluate(() =>
        JSON.stringify([
          location.href,
          Object.entries(sessionStorage),
          Object.entries(localStorage),
        ]).includes("steam"),
      )),
    );
    await back("en");
    assert.equal(await phone.inputValue("#xQuery"), "smoke or steam");
    assert.equal((await keys(phone))[0], "indoor");
    await phone.fill("#xQuery", "");
    assert(await phone.locator("#xTopics").isVisible());
    await phone.close();

    const themePage = await make(false);
    await themePage.emulateMedia({ colorScheme: "dark" });
    await route(themePage, "ko");
    await ready(themePage, "ko");
    const day = () =>
      themePage.evaluate(() =>
        document.documentElement.classList.contains("day"),
      );
    assert.equal(await day(), false);
    await themePage.click("#demo-menu #theme");
    assert(await day());
    await themePage.click('[data-key="crew"]');
    await ready(themePage, "ko");
    assert(await day());
    await themePage.click("#demo-menu .discover");
    await ready(themePage, "ko");
    assert(await day());
    await themePage.selectOption("#xInput", "camera");
    await themePage.click('[data-key="crew"]');
    await ready(themePage, "ko");
    await themePage.waitForSelector("#tCamera");
    assert(!(await themePage.evaluate(() => window.unexpectedMedia)));
    await themePage.close();
    const q = await make(true);
    // Several routes verify a digest and then request a second image. Closing
    // the page mid-request can turn an aborted blob URL into a WebKit error.
    // Wait for the still assets, including requests begun by async renderers.
    const pending = new Set();
    let version = 0;
    q.on("request", (req) => {
      if (!["media", "websocket", "eventsource"].includes(req.resourceType())) {
        pending.add(req);
        version++;
      }
    });
    const finished = (req) => {
      if (pending.delete(req)) version++;
    };
    q.on("requestfinished", finished);
    q.on("requestfailed", finished);
    const settle = async (key) => {
      const start = Date.now();
      for (;;) {
        const saw = version;
        await q.evaluate(
          () =>
            new Promise((resolve) =>
              requestAnimationFrame(() =>
                requestAnimationFrame(() =>
                  requestAnimationFrame(() => resolve()),
                ),
              ),
            ),
        );
        if (saw === version && !pending.size) return;
        assert(
          Date.now() - start < 17000,
          key +
            " waiting for " +
            [...pending].map((r) => new URL(r.url()).pathname).join(" "),
        );
      }
    };
    for (const [i, lang] of languages.entries()) {
      await q.setViewportSize({ width: [390, 1101, 320][i], height: 835 });
      await q.goto(
        new URL("explore.html?topic=all&lang=" + lang, root).href,
      );
      await ready(q, lang);
      const links = await q
        .locator("#xGrid a")
        .evaluateAll((els) => els.map((a) => [a.dataset.key, a.href]));
      assert.equal(links.length, tasks.length);
      for (const [key, target] of links) {
        if (
          !visitAll &&
          ![
            "boardReturn",
            "handTransfer",
            "bodyStage",
            "handStage",
            "crossingCounts",
            "handoff",
            "compare",
            "side",
            "field",
            "crew",
            "pose",
            "desk",
            "monitor",
            "pairpose",
            "posecrop",
            "triopose",
            "torsoaudit",
            "pixelread",
            "indoor",
            "zoom",
            "cameraZoom",
            "selector",
            "warehouse",
          ].includes(key)
        )
          continue;
        await q.goto(target);
        const dest = new URL(target);
        await ready(q, lang);
        if (["side", "field"].includes(key))
          await q.waitForFunction(() =>
            new URL(location.href).searchParams.has("clip"),
          );
        const at = new URL(q.url());
        assert.equal(at.pathname, dest.pathname);
        assert.equal(at.searchParams.get("lang"), lang, key);
        for (const [k, v] of dest.searchParams) {
          if (k === "at")
            assert.equal(Number(at.searchParams.get(k)), Number(v), key);
          else assert.equal(at.searchParams.get(k), v, key + " " + k);
        }
        if (dest.hash) assert.equal(at.hash, dest.hash, key);
        const data = await q.evaluate(() => {
          const bar = document.getElementById("demo-menu").shadowRoot;
          const current = bar.querySelector("nav [aria-current]");
          const header = bar.querySelector(".top");
          // The language switch lists each language in its native spelling.
          const koreanOption = document.querySelector('header select option[value="ko"]');
          const labels = koreanOption?.textContent === "한국어"
            ? document.body.innerText.replace("한국어", "")
            : document.body.innerText;
          return {
            active: current.id,
            lang: document.documentElement.lang,
            blocked: !!window.unexpectedMedia,
            header: header.offsetHeight,
            width: innerWidth,
            spill: document.documentElement.scrollWidth - innerWidth,
            wrong: labels.match(/[가-힣]+/g)?.slice(0, 4),
          };
        });
        const page = ({
          handTransfer: "motion-stage/transfer",
          boardReturn: "motion-board",
          bodyStage: "motion-stage",
          handStage: "motion-stage/hands",
          compare: "scene",
        })[key] || dest.pathname.slice(root.pathname.length).split(".")[0] || "index";
        assert.equal(data.active, page + "-link", key);
        assert(
          !data.blocked &&
            data.spill <= 1 &&
            data.header <= headerLimit(data.width) &&
            (lang === "ko" || !data.wrong),
          key + " " + JSON.stringify(data),
        );
        if (key === "indoor") {
          await q.waitForSelector("#inLab:not([hidden])");
          await q.waitForSelector("#inPlay:enabled");
          assert.equal(await q.locator("#inChoices button").count(), 33);
          assert.equal(await q.locator("#inTable button").count(), 30);
          assert(await q.isHidden("#inResults"));
        }
        if (key === "smoke") {
          await q.waitForFunction(
            () => document.querySelector("#plLocalClip")?.value === "windsor",
          );
        }
        if (page === "browser" && at.searchParams.get("study") === "crop") {
          await q.waitForSelector("#cropStudy[data-frame='101']");
          assert(await q.isHidden("#camReady"));
        } else if (
          page === "browser" &&
          at.searchParams.get("study") === "torso"
        ) {
          if (key === "pixelread") {
            await q.waitForSelector("#pxPreview[data-open=true]");
            await q.waitForSelector("#pxBars button");
            assert.equal(await q.locator("#pxBars button").count(), 3);
            assert(await q.isHidden("#ptCompare"));
            assert(await q.isHidden("#ptAudit"));
          } else if (key === "torsoaudit") {
            await q.waitForSelector("#ptAudit .ptEffectMain");
            assert.equal(await q.locator("#ptAudit .ptHist").count(), 3);
            assert(await q.isHidden("#ptCompare"));
          } else {
            await q.waitForSelector("#ptStatus[data-tone=saved]");
            assert.deepEqual(
              await q.locator("#ptRows .ptNum").allTextContents(),
              ["3 / 4", "2 / 2", "7 / 9"],
            );
          }
          assert(await q.isHidden("#camReady"));
          assert(!(await q.evaluate(() => window.unexpectedMedia)));
        } else if (page === "browser") {
          if (at.searchParams.get("pair") === "1")
            assert(await q.isChecked("#pair"));
          assert.equal(
            await q.inputValue("#mode"),
            at.searchParams.get("model"),
          );
          if (at.searchParams.has("clip"))
            assert.equal(
              await q.inputValue("#example"),
              at.searchParams.get("clip"),
            );
        }
        if (page === "campus")
          await q.waitForSelector("#cp-board canvas[data-frame]");
        await settle(key);
        opened++;
      }
    }
    await q.close();
    assert.deepEqual(issues, []);
    console.log(
      JSON.stringify({
        browser: b.version(),
        tasks: tasks.length,
        layouts,
        opened,
        issues,
      }),
    );
  } finally {
    await b.close();
  }
}
test().catch((e) => {
  console.error(e);
  process.exitCode = 1;
});
