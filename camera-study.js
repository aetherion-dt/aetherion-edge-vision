// One verified, silent excerpt and anonymous, precomputed frame counts.
// Deliberately separate from the live worker. No predictions are drawn here.
import { labels } from "./camera-study-copy.js";
const { $, lang, index, icon, clip, label } = window.CameraUI;
const C = window.PlumeCore;
const sha = "dd6ddef331d8e2dc595904ede73841c92904c08b7f14ce318006d8896e68b3d9";
const receipt =
  "44b4f87c420d9f65c226853699b9c43d7165502bd1db3965ec5256f1ae3ff771";
const design =
  "c6d69baf1e0d902ba8e3f071e85d4b985c3eca325d4a9f0f34f3dc60113788e8";
const source = clip("slab");
const methods = ["box", "torso", "repeat", "all"];
const models = ["fall", "multi"];
const names = ["YOLO11n", "YOLO26n"];
const views = ["wide", "crop"];
const arrows = ["zero", "right", "left", "down", "up"];
const figures = ["", "→", "←", "↓", "↑"];
const xy = window.CameraGeometry.shifts;
const text = (key, n) => labels[key][index()].replace("{n}", n);
const chars = (i) => String(i).padStart(3, "0");
const note = (k, v) => ($(k).textContent = v);
const root = $("cropStudy");
function shell() {
  const caption = (k) => `<span data-s="${k}"></span>`;
  const toggle = (k, name, val, html) =>
    `<button data-l="${k}" data-${name}="${val}">${html || caption(k)}</button>`;
  const channel = (v, i) => `<article class="cPic" data-position="${i}">
   <div class="cPicHead"><b><em>${1 + 2 * i}×</em>${caption(v)}</b><span>${i ? "320 × 180" : "960 × 540"}</span></div>
   <div class="cFrame"><canvas role="img" id="photo${v}" width="960" height="540" data-l="${v}"></canvas><strong class="sim" hidden></strong></div>
   <div class="cOut">${models.map((m, j) => `<div><span>${names[j]}</span><strong id="c${v}${m}"></strong></div>`).join("")}</div>
 </article>`;
  const lanes = models
    .map(
      (key, j) => `<div class="cLane">
   <b>${names[j]} <span>Pose</span></b>
   <div class="cStrip">${views
     .map(
       (v) => `<div class="cLine">
      <span>${caption(v)}</span>
      <div class="cBand"><canvas width="1500" height="64" data-layer="${v}" id="plot${key}${v}" aria-hidden="true"></canvas></div>
      <strong id="count${key}${v}"></strong>
   </div>`,
     )
     .join("")}</div>
 </div>`,
    )
    .join("");
  function table(kind, cols) {
    const head = cols.map(
      (col, j) =>
        `<th scope="col"><button data-${kind}="${j}">${col}</button></th>`,
    );
    return `<table id="grid${kind}"><thead><tr><td></td>${head.join("")}</tr></thead><tbody>
    ${models.map((model, i) => `<tr><th scope="row">${names[i]}</th>${cols.map((_, j) => `<td id="${kind}${model}${j}"></td>`).join("")}</tr>`).join("")}
   </tbody></table>`;
  }
  root.innerHTML = `
   <div class="camHead">
    <div><h1 data-s="headline"></h1><p data-s="intro"></p></div>
    <div class="camHops">
     <a data-icon="pose" id="sLaunch">${caption("launch")}</a>
     <a data-icon="help" id="readTest" href="#shiftMethod">${caption("how")}</a>
    </div>
   </div>
   <section class="camCard" id="pairView" aria-labelledby="sLabel">
    <div class="cRow cIntro">
      <b class="deviceState" data-s="label" id="sLabel"></b>
      <div class="cAdjust">
       <b data-s="shiftGroup"></b>
       <div id="shiftPad" role="group" data-l="shiftGroup">
        ${arrows.map((k, j) => toggle(k, "shift", j, figures[j])).join("")}
       </div>
      </div>
      <button id="sCopy" class="iconBtn" data-i="link" data-l="link"></button>
      <span id="sAnswer" role="status" hidden></span>
    </div>
    <div class="cViews">${views.map(channel).join("")}</div>
    <div class="cRow" id="cLegend">
      <span><i></i>${caption("area")}</span>
      <span id="cCaption"></span>
    </div>
    <div id="cTransport">
     <div class="transportButtons"><button data-l="prev" id="cPrev" data-i="previous"></button><button data-l="next" id="cNext" data-i="next"></button></div>
     <input type="range" id="cSelect" data-l="locator" min="0" max="249" step="1" />
     <output id="cCurrent" data-l="time" for="cSelect"></output>
     <button id="cJump" data-l="jumpHelp">${caption("jump")}<span aria-hidden="true">↦</span></button>
    </div>
   </section>
   <section class="camCard" id="sTotals" aria-labelledby="cTotals">
    <div class="cRow">
     <h2 id="cTotals" data-s="frames"></h2>
     <div class="cCriteria" role="group" data-l="frames">
      ${methods.map((k) => toggle(k, "metric", k)).join("")}
     </div>
    </div>
    <div class="cRow cAxis"><p id="sDesc"></p><span data-s="frameCount"></span></div>
    <div class="cLanes">${lanes}</div>
    <p class="cLimit" data-s="interpret"></p>
   </section>
   <section class="camCard cCall" id="studyPlay">
    <div><h2 data-s="launch"></h2><p data-s="note"></p></div>
    <div class="cRun">
     <a data-icon="play" id="sWide">${caption("runWide")}</a>
     <a data-icon="play" id="sCrop">${caption("runCrop")}</a>
    </div>
   </section>
   <div class="cTwin">
    <section class="camCard">
      <h2 data-s="blocks"></h2>
      <p data-s="blocksNote"></p>
      ${table(
        "block",
        Array.from(
          { length: 5 },
          (_, i) => `${i * 50}<span>–${i * 50 + 49}</span>`,
        ),
      )}
    </section>
    <section class="camCard">
      <h2 data-s="tally"></h2>
      <p data-s="explain"></p>
      ${table("direction", figures.slice(1))}
    </section>
   </div>
   <details class="camCard" id="shiftMethod">
    <summary data-s="detail"></summary>
    <p data-s="input"></p><p data-s="answer"></p><p data-s="matchExplain"></p><p data-s="limits"></p>
    <div class="lowerLinks">
     <a data-s="protocol" href="https://github.com/aetherion-dt/aetherion-edge-vision/blob/ad8977a6bc2def35f287f155ed0671d626fa7830/research/crop-stability-plan.json"></a>
     <a data-s="results" href="outputs/crop-stability.json"></a>
     <a data-s="guide" id="sGuide"></a><a data-s="clock" id="sClock"></a>
    </div>
   </details>
   <div class="cSource">
    <b data-s="source"></b>
    <a href="https://data.mendeley.com/datasets/ww7rt2rnk6/1">Arman Keresh · IITU v1 · S09</a>
    <a href="https://creativecommons.org/licenses/by/4.0/">CC BY 4.0</a>
    <span data-s="change"></span>
   </div>`;
  root
    .querySelectorAll("[data-i],[data-icon]")
    .forEach((el) => icon(el, el.dataset.i || el.dataset.icon));
}
function language() {
  document.title = text("headline") + " · Aetherion Edge Vision";
  root
    .querySelectorAll("[data-s]")
    .forEach((el) => (el.textContent = text(el.dataset.s)));
  root
    .querySelectorAll("[data-l]")
    .forEach((el) => label(el, text(el.dataset.l)));
  root
    .querySelectorAll("[data-block]")
    .forEach((el) => label(el, text("goBlock", Number(el.dataset.block) * 50)));
  root
    .querySelectorAll("[data-direction]")
    .forEach((el) => label(el, text(arrows[1 + Number(el.dataset.direction)])));
  $("sGuide").href =
    "https://github.com/aetherion-dt/aetherion-edge-vision/blob/main/docs/camera-lab" +
    (index() ? "." + lang() : "") +
    ".md";
  $("sClock").href = "clocks.html?view=read&sample=S09&step=1&lang=" + lang();
}
function ready(video, event) {
  return new Promise((resolve, reject) => {
    const timer = setTimeout(failure, 24000);
    const success = () => {
      clean();
      resolve();
    };
    function failure() {
      clean();
      reject(Error("Missing frame"));
    }
    function clean() {
      clearTimeout(timer);
      video.removeEventListener(event, success);
      video.removeEventListener("error", failure);
    }
    video.addEventListener(event, success);
    video.addEventListener("error", failure);
  });
}
function show(video, dir) {
  const [dx, dy] = xy[dir];
  for (const view of views) {
    const ctx = $("photo" + view).getContext("2d");
    const z = view === "crop" ? 3 : 1;
    const l = dx - (z === 3 ? 320 : 0),
      t = dy - (z === 3 ? 180 : 0);
    ctx.fillStyle = "#727272";
    ctx.fillRect(0, 0, 960, 540);
    ctx.drawImage(video, l * z, t * z, 960 * z, 540 * z);
    // The scored patch follows the translated pixels in the input.
    const x = (336 + l) * z,
      y = (198 + t) * z;
    for (const [color, width] of [
      ["#04271fb0", 6],
      ["#77ffdb", 3],
    ]) {
      ctx.lineWidth = width;
      ctx.strokeStyle = color;
      ctx.strokeRect(x, y, 288 * z, 144 * z);
    }
  }
}
function chart(canvas, model, levels, cut) {
  const ctx = canvas.getContext("2d");
  const color = getComputedStyle(root);
  ctx.fillStyle = color.getPropertyValue("--cam-rail").trim();
  ctx.fillRect(0, 29, 1500, 6);
  ctx.fillStyle = color
    .getPropertyValue(model === "fall" ? "--cam-mint" : "--cam-sky")
    .trim();
  for (let i = 0; i < levels.length; i++) {
    if (+levels[i] >= cut) ctx.fillRect(6 * i, 6, 6, 52);
  }
}

export async function open(run) {
  const splash = $("camSplash");
  const video = document.createElement("video");
  video.muted = true;
  video.playsInline = true;
  video.preload = "auto";
  const cancel = new AbortController();
  let url,
    released = false,
    problem = false,
    observer,
    replaceTimer,
    feedbackTimer;
  function release() {
    if (released) return;
    released = true;
    clearTimeout(replaceTimer);
    clearTimeout(feedbackTimer);
    observer?.disconnect();
    cancel.abort();
    video.removeAttribute("src");
    video.load();
    if (url) URL.revokeObjectURL(url);
  }
  function failure() {
    if (released) return;
    problem = true;
    release();
    root.hidden = true;
    splash.hidden = false;
    splash.dataset.error = "true";
    const retry = document.createElement("button");
    retry.onclick = () => location.reload();
    retry.textContent = text("retry");
    splash.replaceChildren(text("failed") + " ", retry);
  }
  window.addEventListener("pagehide", release, { once: true });
  window.addEventListener("pageshow", (ev) => {
    if (ev.persisted && released && !problem) location.reload();
  });
  try {
    splash.textContent = text("loading");
    const [result, manifest, data] = await Promise.all([
      C.json("outputs/crop-stability.json", sha, cancel.signal),
      C.json("outputs/site-excerpt.json", receipt, cancel.signal),
      C.fetchBytes(source.path, source.sha, source.bytes, cancel.signal),
    ]);
    if (released) return;
    C.check(
      result.frames === 250 &&
        result.excerpt === receipt &&
        result.plan === design,
    );
    C.check(
      manifest.assets[source.path].sha256 === source.sha &&
        manifest.ptsMS.length === 250,
    );
    url = URL.createObjectURL(new Blob([data], { type: "video/mp4" }));
    const boot = ready(video, "loadeddata");
    video.src = url;
    video.load();
    await boot;
    if (released) return;
    C.check(video.videoWidth === 960 && video.videoHeight === 540);
    const pts = manifest.ptsMS;
    const midpoint = (n) =>
      (pts[n] + (pts[n + 1] ?? manifest.durationMS)) / 2000;
    shell();
    language();
    const query = new URL(location.href).searchParams;
    const frameParam = query.get("frame"),
      initial =
        /^\d{1,3}$/.test(frameParam) && +frameParam < 250 ? +frameParam : 101;
    let shift = Math.max(0, arrows.indexOf(query.get("shift")));
    let metric = methods.includes(query.get("metric"))
      ? query.get("metric")
      : "repeat";
    let current = -1,
      destination = initial,
      busy = false;
    const press = (q, value) =>
      root.querySelectorAll("[data-" + q + "]").forEach((e) => {
        e.setAttribute("aria-pressed", String(e.dataset[q] === String(value)));
      });
    function urlForFrame() {
      const params = new URLSearchParams({
        study: "crop",
        lang: lang(),
        frame: String(current),
        metric,
      });
      if (shift) params.set("shift", arrows[shift]);
      return new URL("browser.html?" + params, location.href);
    }
    function update() {
      if (released || current < 0) return;
      try {
        const to = urlForFrame();
        if (location.hash === "#shiftMethod" && $("shiftMethod").open)
          to.hash = "shiftMethod";
        if (location.hash === "#studyPlay") to.hash = "studyPlay";
        if (to.href !== location.href)
          history.replaceState(history.state, "", to);
      } catch {}
    }
    function deepLinks() {
      const base = `browser.html?lang=${lang()}&model=multi&clip=slab&pair=1&panes=both&inspect=1&at=${midpoint(current)}`;
      $("sWide").href = base;
      $("sCrop").href = base + "&zoom=3";
      $("sLaunch").href = "#studyPlay";
      clearTimeout(replaceTimer);
      replaceTimer = setTimeout(update, 250);
    }
    function drawFrame() {
      if (current < 0 || released) return;
      const code =
        "#" + chars(current) + " · " + (pts[current] / 1000).toFixed(3) + " s";
      $("cSelect").value = String(current);
      $("cSelect").setAttribute("aria-valuetext", code);
      $("cSelect").style.setProperty("--done", (current / 249) * 100 + "%");
      note("cCurrent", code);
      $("cPrev").disabled = !current;
      $("cNext").disabled = current === 249;
      root.style.setProperty("--where", ((current + 0.5) / 250) * 100 + "%");
      root.dataset.frame = String(current);
      press("shift", shift);
      press("block", Math.floor(current / 50));
      press("direction", shift - 1);
      for (const v of views)
        for (const k of models) {
          const row = result.models[k];
          const level = +row.levels[v][current];
          const pair = shift ? row.byShift[v].matches[current][shift - 1] : 0;
          const el = $("c" + v + k);
          const val = shift
            ? text("nPairs", pair)
            : level >= 2
              ? level - 2 + " / 4"
              : text(level ? "noTorso" : "noBox");
          el.textContent = val;
          el.dataset.hit = String(
            shift ? pair > 0 : level >= result.metrics.repeat,
          );
        }
      note("cCaption", text(shift ? "matched" : "support"));
      root.querySelectorAll(".sim").forEach((el) => {
        el.hidden = !shift;
        el.textContent = text("moved") + " " + figures[shift] + " 4 px";
      });
      root.dataset.shift = arrows[shift];
      deepLinks();
    }
    function plot() {
      const cut = result.metrics[metric];
      press("metric", metric);
      note("sDesc", text(metric + "Help"));
      for (const k of models) {
        const info = result.models[k];
        for (const v of views) {
          const suffix = k + v;
          chart($("plot" + suffix), k, info.levels[v], cut);
          note("count" + suffix, info[metric][v] + " / 250");
        }
        info.blocks.forEach((block, i) => note("block" + k + i, block.crop));
        info.byShift.crop.frameTotals.forEach((n, i) =>
          note("direction" + k + i, n),
        );
      }
    }
    function changeShift(n) {
      shift = n;
      if (!busy && current >= 0) {
        show(video, shift);
        drawFrame();
      }
    }
    async function move(n) {
      if (released) return;
      destination = C.clamp(n, 0, 249);
      if (busy) return;
      busy = true;
      root.setAttribute("aria-busy", "true");
      try {
        let decoded = current;
        while (decoded !== destination && !released) {
          const next = destination;
          const seek = ready(video, "seeked");
          video.currentTime = midpoint(next);
          await seek;
          if (released) return;
          if (video.readyState < 2) await ready(video, "loadeddata");
          if (released) return;
          decoded = next;
          if (next === destination) {
            C.check(Math.abs(video.currentTime - midpoint(next)) < 0.04);
            current = next;
            show(video, shift);
            drawFrame();
          }
        }
      } catch {
        failure();
      } finally {
        busy = false;
        root.setAttribute("aria-busy", "false");
      }
    }
    function jump() {
      const cut = result.metrics[metric];
      for (let step = 1; step <= 250; step++) {
        const n = (destination + step) % 250;
        if (
          models.some((k) => {
            const { wide, crop } = result.models[k].levels;
            const left = +wide[n] >= cut,
              right = +crop[n] >= cut;
            return left !== right;
          })
        )
          return move(n);
      }
    }
    function link() {
      clearTimeout(feedbackTimer);
      update();
      const position = urlForFrame().href;
      const say = (key) => {
        if (released || position !== urlForFrame().href) return;
        note("sAnswer", text(key));
        $("sAnswer").hidden = false;
        feedbackTimer = setTimeout(() => ($("sAnswer").hidden = true), 2700);
      };
      if (!navigator.clipboard) return say("fallback");
      navigator.clipboard.writeText(position).then(
        () => say("copied"),
        () => say("fallback"),
      );
    }
    $("sCopy").onclick = link;
    for (const id of ["sWide", "sCrop"]) {
      $(id).onclick = (e) => {
        // A URL opened by itself must never start a model download.
        if (
          !e.isTrusted ||
          e.button !== 0 ||
          e.ctrlKey ||
          e.metaKey ||
          e.altKey ||
          e.shiftKey
        )
          return;
        const target = new URL($(id).href);
        if (released || busy || current < 0) {
          e.preventDefault();
          return;
        }
        update();
        const previous = urlForFrame();
        try {
          history.pushState(null, "", target);
        } catch {
          return;
        }
        e.preventDefault();
        release();
        root.hidden = true;
        root.replaceChildren();
        run(target, previous);
      };
    }
    $("readTest").onclick = () => ($("shiftMethod").open = true);
    $("cSelect").oninput = (e) => move(+e.target.value);
    $("cPrev").onclick = () => move(destination - 1);
    $("cNext").onclick = () => move(destination + 1);
    $("cJump").onclick = jump;
    root
      .querySelectorAll("button[data-shift]")
      .forEach((b) => (b.onclick = () => changeShift(+b.dataset.shift)));
    root
      .querySelectorAll("[data-direction]")
      .forEach(
        (b) => (b.onclick = () => changeShift(+b.dataset.direction + 1)),
      );
    root
      .querySelectorAll("[data-block]")
      .forEach((b) => (b.onclick = () => move(+b.dataset.block * 50)));
    root.querySelectorAll("[data-metric]").forEach(
      (b) =>
        (b.onclick = () => {
          metric = b.dataset.metric;
          plot();
          deepLinks();
        }),
    );
    root.querySelectorAll(".cBand").forEach((band) => {
      function select(e) {
        const bounds = band.getBoundingClientRect();
        move(Math.floor((250 * (e.clientX - bounds.left)) / bounds.width));
      }
      band.onpointerdown = (e) => {
        if (e.isPrimary && e.button === 0) {
          band.setPointerCapture(e.pointerId);
          select(e);
        }
      };
      band.onpointermove = (e) => {
        if (band.hasPointerCapture(e.pointerId)) select(e);
      };
    });
    await move(initial);
    if (released) return;
    plot();
    splash.hidden = true;
    root.hidden = false;
    window.addEventListener("visionlanguage", () => {
      if (released) return;
      language();
      plot();
      drawFrame();
    });
    observer = new MutationObserver(() => {
      if (!released) plot();
    });
    observer.observe(document.documentElement, {
      attributes: true,
      attributeFilter: ["class"],
    });
    if (location.hash === "#studyPlay") $("studyPlay").scrollIntoView();
    if (location.hash === "#shiftMethod") {
      $("shiftMethod").open = true;
      $("shiftMethod").scrollIntoView();
    }
  } catch {
    failure();
  }
}
