import {
  $,
  t,
  lang,
  name,
  q,
  pressed,
  hms,
  option,
  localize,
  glyph,
} from "./indoor-copy.js";
import { sensorGrid, cameraGrid, series } from "./indoor-series.js";

const C = window.PlumeCore,
  P = window.PlumePaint;
const inks = ["#63f8d3", "#ffcb68"];
const running = glyph("M5 4 20 12 5 20Z"),
  paused = glyph("M8 5v14M16 5v14");
const pct = (index, n) => ((100 * index) / (n - 1)).toFixed(3) + "%";
const stamp = (v) =>
  Math.floor(v / 60) +
  ":" +
  String(Math.floor(v) % 60).padStart(2, "0") +
  "." +
  String(Math.floor(v * 100 + 0.0001) % 100).padStart(2, "0");
const flag = (v) => (v === "webgpu+wasm" ? "WebGPU + WASM" : "WASM");
const pairs = {
  smoke: [
    ["smoke", "dual"],
    ["dual", "lookout"],
    ["smoke", "lookout"],
  ],
  flame: [
    ["fire", "dual"],
    ["smoke", "dual"],
    ["fire", "smoke"],
  ],
};
const short = {
  fire: "Flame 640",
  smoke: "Fire + smoke 320",
  dual: "D-Fire 640",
  lookout: "Lookout 1280",
};

function markup() {
  return `<div class="inClips" id="inClips" role="group" data-in-label="choice"></div>
  <div class="inWorkspace">
    <div class="inCard" id="inVideoCard">
      <div id="inPicture">
        <canvas id="inImage" width="1280" height="720" role="img" data-in-label="picture"></canvas>
        <span id="inSceneTitle"></span>
        <span id="inVideoMode"></span>
        <div id="inMediaStatus" role="status"></div>
        <button type="button" id="inMagnify"><span>1×</span><span>2×</span></button>
        <button type="button" id="inBoxes" hidden></button>
      </div>
      <div id="inQuick">
        <div id="inQuickScores" role="status"></div>
        <div class="inQuickMenu"><a href="#inDevice" data-in="options"></a><button type="button" id="inQuickRun" class="pl-primary inAction"></button></div>
      </div>
      <div id="inTransport">
        <button type="button" id="inPlay"></button>
        <div id="inRail">
          <div id="inPins" aria-hidden="true"></div>
          <input type="range" min="0" step="1" id="inFilmTime" data-in-label="timeline">
        </div>
        <output id="inTime"></output>
      </div>
      <div class="inAround" id="inFrameStep">
        <small data-in="anchors"></small>
        <div id="inFilmAnchors" role="group" data-in-label="anchors"></div>
      </div>
      <p id="inReading"></p>
      <div class="inCredit"><a href="https://doi.org/10.6084/m9.figshare.28804448.v1" rel="noreferrer">MmodalFire v1 · Q. Zhang et al.</a> · <a href="https://creativecommons.org/licenses/by/4.0/" rel="noreferrer">CC BY 4.0</a> · <a href="#inCredits" data-in="replay"></a></div>
    </div>
    <aside class="inCard" id="inSignals">
      <div class="inAround"><span class="inBadge" data-in="saved"></span><small id="inCurrent"></small></div>
      <div class="inAround"><h3 data-in="labClock"></h3><button id="inFullLog" type="button" class="inText" data-in="viewSession"></button></div>
      <div id="inScores"></div>
      <div class="inAround inSensorHeader"><small data-in="sensorPlot"></small><b id="inPeriod"></b></div>
      <p id="inFilmGap" class="inMinor" data-in="missingInfo" hidden></p>
      <div class="inSignals" id="inSensorRows"></div>
      <p class="inMinor" data-in="rawInfo"></p>
      <p class="inMinor" data-in="cpuInfo"></p>
    </aside>
  </div>
  <section class="inCard" id="inDevice">
   <div class="inAround">
    <h3>${glyph("M7 5H4v3m13-3h3v3m-3 11h3v-3M7 19H4v-3M7 12h3l2-4 2 8 2-4h2")} <span data-in="compareLive"></span></h3>
    <a id="inPrivate" data-in="own"></a>
   </div>
   <div class="inRunTools">
     <label><span data-in="liveChoice"></span><select id="inTarget"></select></label>
     <label><span data-in="liveCompare"></span><select id="inModels"></select></label>
     <label><span data-in="liveEngine"></span><select id="inEngine"></select></label>
     <button type="button" id="inAnalyze" class="pl-primary inAction"></button>
     <button type="button" id="inCancel" hidden data-in="cancel"></button>
   </div>
   <p class="inMinor" id="inTransfer"></p>
   <div role="status" id="inProgress" aria-live="polite"></div>
   <div id="inResults" hidden aria-live="polite"></div>
   <p class="inMinor" data-in="runNote"></p>
  </section>`;
}

function overlay(ctx, row, code, colour, whichSide, narrow) {
  if (!row || row[0] < 2500 || row.length !== 5) return;
  const [, l, top, r, bottom] = row;
  const x = l + 0.5,
    y = top + 0.5;
  ctx.save();
  ctx.strokeStyle = "#031421";
  ctx.lineWidth = narrow ? 10 : 7;
  ctx.strokeRect(x, y, r - l, bottom - top);
  ctx.strokeStyle = colour;
  ctx.lineWidth = narrow ? 6 : 4;
  if (whichSide) ctx.setLineDash(narrow ? [21, 9] : [13, 6]);
  ctx.strokeRect(x, y, r - l, bottom - top);
  const size = narrow ? 42 : 24;
  const h = size + 16;
  ctx.font = "700 " + size + "px system-ui, sans-serif";
  const tag = narrow ? code : code + " " + (row[0] / 1e4).toFixed(2);
  const w = ctx.measureText(tag).width + 24;
  const tx = Math.max(
    10,
    Math.min(ctx.canvas.width - w - 10, whichSide ? r - w : x),
  );
  const ty = Math.max(
    12,
    Math.min(ctx.canvas.height - h - 12, whichSide ? bottom + 5 : y - h - 5),
  );
  ctx.fillStyle = colour;
  ctx.fillRect(tx, ty, w, h);
  ctx.fillStyle = "#041c27";
  ctx.textBaseline = "middle";
  ctx.fillText(tag, tx + 12, ty + h / 2 + 1);
  ctx.restore();
}

export function film(
  report,
  traces,
  manifest,
  assets,
  query,
  save,
  openRecord,
) {
  const root = $("Replay");
  root.innerHTML = markup();
  const scenes = manifest.clips;
  const found = scenes.findIndex((x) => x.id === query.get("take"));
  let index = found < 0 ? 0 : found;
  const scene = () => scenes[index];
  const findRow = (id) => report.sessions.findIndex((z) => z.id === id);
  const meta = () => report.sessions[findRow(scene().id)];
  const trace = () => traces.records[findRow(scene().id)];
  const initial = () => scene().samples[scene().focus].frame;
  const pinned = () => scene().samples;
  const max = () => scene().frames - 1;
  const frameParam = query.get("frame");
  let frame = /^\d{1,4}$/.test(frameParam)
    ? q(+frameParam, scene().frames)
    : initial();
  let current = null,
    saved = null,
    playback = null,
    ref = -1,
    show = true,
    outcome = null;
  let seeking = false,
    playing = false,
    worker = null,
    timeout,
    state = "",
    failed = false,
    serial = 0;
  let task = Object.hasOwn(pairs, query.get("target"))
    ? query.get("target")
    : scene().target;
  let pairIndex = /^[0-2]$/.test(query.get("models"))
    ? Math.min(+query.get("models"), pairs[task].length - 1)
    : 0;
  let gpu =
    !!navigator.gpu && !/Android|iPhone|iPad/i.test(navigator.userAgent);
  let paintSensors,
    paintScores,
    pin = -1;
  const picture = $("Image"),
    ctx = picture.getContext("2d", { alpha: false, willReadFrequently: true });
  const chosen = () => pairs[task][pairIndex];
  let detail = query.get("zoom") === "2";
  const view = () => (detail ? "detail" : "full");
  const bounds = (zoom) => {
    const [x, y] = scene().detail;
    return zoom ? [x - 320, y - 180, 640, 360] : [0, 0, 1280, 720];
  };
  let download = 0;
  const player = $("Play"),
    bar = $("FilmTime");
  const nearest = (k) =>
    pinned().reduce(
      (best, v, i) =>
        Math.abs(k - v.frame) < Math.abs(k - pinned()[best].frame) ? i : best,
      0,
    );
  function remember() {
    save({
      take: scene().id,
      frame: frame === initial() ? null : frame,
      target: task === scene().target ? null : task,
      models: pairIndex || null,
      zoom: detail ? 2 : null,
    });
  }
  let narrow = false;
  new ResizeObserver(([entry]) => {
    const next = entry.contentRect.width < 590;
    if (narrow !== next) {
      narrow = next;
      if (outcome) draw();
    }
  }).observe(picture);
  function draw() {
    if (!saved) return;
    const region = bounds(detail);
    ctx.drawImage(saved, ...region, 0, 0, picture.width, picture.height);
    if (outcome && show)
      chosen().forEach((key, j) => {
        const a = outcome[view()].scores[key][task];
        const rect = [a[0], ...a.slice(1).map((x) => x * (detail ? 2 : 1))];
        overlay(ctx, rect, j ? "B" : "A", inks[j], j, narrow);
      });
  }
  const value = (n) => (n / 1e4).toFixed(4);
  function compact() {
    const el = $("QuickScores");
    const toggle = $("QuickRun");
    const label = detail ? "tight" : "wide";
    pressed($("Magnify"), detail);
    $("Magnify").setAttribute("aria-label", t(detail ? "fit" : "zoom"));
    $("Magnify").title = t(detail ? "fit" : "zoom");
    toggle.textContent = t(
      worker ? "cancel" : outcome ? "runAgain" : "quickAction",
    );
    toggle.setAttribute(
      "aria-label",
      t(worker ? "cancel" : outcome ? "runAgain" : "quickAction") +
        " · " +
        t(task),
    );
    if (!outcome) {
      el.replaceChildren();
      const title = document.createElement("b");
      title.textContent = state
        ? t(state)
        : t(task) +
          " · " +
          chosen()
            .map((k) => short[k])
            .join(" / ");
      const sub = document.createElement("small");
      sub.textContent =
        state === "deviceError"
          ? t("tryWasm")
          : t("twoViews") + " · " + (download ? download + " MB" : t("local"));
      el.append(title, sub);
      return;
    }
    el.innerHTML = `<small>${t(label)} · ${t(task)} · ${t("cutoff")} 0.25</small><div>${chosen()
      .map((k, j) => {
        const score = outcome[view()].scores[k][task][0];
        return `<span data-candidate="${score >= 2500}"><i>${j ? "B" : "A"}</i>${short[k]} <b>${value(score)}</b></span>`;
      })
      .join("")}</div>`;
  }
  function progress() {
    $("Progress").textContent = state ? t(state) : "";
    $("Progress").dataset.error = String(state === "deviceError");
    $("Results").hidden = !outcome;
    $("Boxes").hidden = !outcome;
    $("Boxes").textContent = t(show ? "raw" : "boxes");
    $("Analyze").textContent = t(outcome ? "runAgain" : "playRun");
    $("Analyze").hidden = Boolean(worker);
    $("Cancel").hidden = !worker;
    $("VideoMode").textContent = outcome ? t("linked", frame + 1) : t("replay");
    $("VideoMode").classList.toggle("isLive", Boolean(outcome));
    compact();
    $("Results").replaceChildren();
    if (outcome) {
      $("Results").innerHTML = `<div class="inDevicePairs">${chosen()
        .map((k, j) => {
          const scores = ["full", "detail"].map((key, i) => {
            const a = outcome[key].scores[k][task];
            return `<button type="button" aria-pressed="${key === view()}" data-view="${key}" data-candidate="${a[0] >= 2500}">
          <span>${t(i ? "tight" : "wide")}</span><strong>${value(a[0])}</strong><small>${flag(outcome[key].engines[k])}</small></button>`;
          });
          return `<div class="inDeviceResult"><div><i>${j ? "B" : "A"}</i><div><b>${short[k]}</b><small>${t(task)}</small></div></div>${scores.join("")}</div>`;
        })
        .join("")}</div><p class="inMinor">${t("boxesNote")}</p>`;
    }
  }
  function stopWorker(next = "") {
    clearTimeout(timeout);
    worker?.terminate();
    worker = null;
    state = next;
  }
  function resetResult() {
    if (!worker && !state && !outcome) return;
    stopWorker();
    outcome = null;
    show = true;
    progress();
    draw();
  }
  function controls() {
    const ready = Boolean(current?.ready && saved && !failed);
    player.disabled = !ready || seeking;
    bar.disabled = !ready;
    $("Analyze").disabled = !ready || seeking;
    $("QuickRun").disabled = !ready || seeking;
    player.innerHTML = playing ? paused : running;
    player.setAttribute(
      "aria-label",
      t(playing ? "pause" : frame === max() ? "rewind" : "play"),
    );
    for (const b of $("FilmAnchors").children) b.disabled = !ready;
  }
  function inference() {
    if (!saved || seeking || !current?.ready || failed) return;
    pause();
    resetResult();
    const job = ++serial;
    state = "loading";
    show = true;
    const fail = () => {
      if (job !== serial || !worker) return;
      outcome = null;
      stopWorker("deviceError");
      progress();
    };
    try {
      const w = new Worker("plume-worker.js");
      worker = w;
      // Both pairs use the same paused frame. Never read back the overlay canvas.
      const source = saved.getContext("2d");
      const pair = {};
      const submit = (zoom) => {
        const image = source.getImageData(...bounds(zoom));
        w.postMessage({ type: "infer", tick: zoom ? 2 : 1, image }, [
          image.data.buffer,
        ]);
      };
      w.onerror = (e) => {
        e.preventDefault();
        fail();
      };
      w.onmessage = ({ data: r }) => {
        if (worker !== w || job !== serial) return;
        if (r.type === "ready") {
          state = "running";
          progress();
          submit(false);
        } else if (r.type === "result") {
          if (
            r.tick !== (pair.full ? 2 : 1) ||
            !chosen().every((k) => {
              const a = r.scores?.[k]?.[task];
              return (
                Array.isArray(a) &&
                [1, 5].includes(a.length) &&
                a.every(Number.isInteger) &&
                a[0] >= 0 &&
                a[0] <= 10000 &&
                (a[0] < 2500 || a.length === 5)
              );
            })
          )
            return fail();
          if (r.tick === 1) {
            pair.full = r;
            submit(true);
            return;
          }
          pair.detail = r;
          outcome = pair;
          stopWorker();
          progress();
          draw();
        } else if (r.type === "error") fail();
      };
      w.postMessage({ type: "init", names: chosen(), gpu });
      timeout = setTimeout(fail, 150000);
    } catch {
      stopWorker("deviceError");
    }
    progress();
  }
  function settings() {
    if (!navigator.gpu) gpu = false;
    option(
      $("Target"),
      ["smoke", "flame"].map((key) => [key, t(key)]),
      task,
    );
    option(
      $("Models"),
      pairs[task].map((ids, i) => [i, ids.map((k) => short[k]).join(" / ")]),
      pairIndex,
    );
    option(
      $("Engine"),
      [...(navigator.gpu ? [["gpu", "WebGPU + WASM"]] : []), ["cpu", "WASM"]],
      gpu ? "gpu" : "cpu",
    );
    const files = [
      gpu ? "ort.webgpu.min.js" : "ort.wasm.min.js",
      ...(gpu
        ? [
            "ort-wasm-simd-threaded.asyncify.mjs",
            "ort-wasm-simd-threaded.asyncify.wasm",
          ]
        : ["ort-wasm-simd-threaded.mjs", "ort-wasm-simd-threaded.wasm"]),
    ];
    const bytes =
      files.reduce((a, k) => a + assets.runtime[k][0], 0) +
      chosen().reduce((a, k) => a + assets.models[k].bytes, 0);
    download = document.querySelector("meta[name=edge-local]")
      ? 0
      : Math.ceil(bytes / 1e6);
    compact();
    $("Transfer").textContent = !download
      ? t("offline")
      : t("downloads", Math.ceil(bytes / 1e6));
    $("Private").href =
      "plume.html?view=local&task=" + task + "&lang=" + lang();
  }

  function chart() {
    const record = trace();
    const span = [pinned()[0].slot, pinned().at(-1).slot];
    paintScores = cameraGrid($("Scores"), series(traces, record), null, span);
    paintSensors = sensorGrid($("SensorRows"), record.sensor, span);
    pin = -1;
  }
  function cursor() {
    const fps = scene().fps;
    const k = nearest(frame);
    const anchor = pinned()[k],
      slot = anchor.slot;
    const start = meta().start + slot * 5;
    bar.max = max();
    bar.value = frame;
    bar.style.setProperty("--head", pct(frame, scene().frames));
    bar.setAttribute("aria-valuetext", t("frame", frame + 1, scene().frames));
    $("Time").textContent =
      stamp(frame / fps) + " / " + stamp(scene().frames / fps);
    if (k !== pin) {
      pin = k;
      paintScores(slot);
      paintSensors(slot);
      $("FilmGap").hidden = trace().sensor[slot] !== null;
      $("Period").textContent = hms(start) + " – " + hms(start + 5);
      $("Current").textContent = t("nearby") + " · " + hms(anchor.second);
    }
    for (const b of $("FilmAnchors").children) {
      const v = pinned()[Number(b.dataset.index)];
      pressed(b, v.frame === frame);
      b.dataset.near = String(v === anchor);
    }
  }
  function mediaStatus() {
    const el = $("MediaStatus");
    el.hidden = Boolean(!failed && current?.ready);
    el.replaceChildren(failed ? t("mediaFail") : t("waiting"));
    if (failed) {
      const b = document.createElement("button");
      b.textContent = t("retry");
      b.onclick = () => load(index, frame, true);
      el.append(b);
    }
  }
  function pause() {
    if (!playing) return;
    playing = false;
    current?.video.pause();
    current?.video.cancelVideoFrameCallback?.(playback);
    playback = null;
    controls();
    remember();
  }
  function release() {
    if (current) {
      const prev = current;
      current = null;
      prev.controller.abort();
      prev.video.pause();
      if (playback !== null) prev.video.cancelVideoFrameCallback?.(playback);
      prev.video.removeAttribute("src");
      prev.video.load();
      if (prev.url) URL.revokeObjectURL(prev.url);
    }
    playing = false;
    playback = null;
    seeking = false;
  }
  function error(job) {
    if (job !== current) return;
    release();
    failed = true;
    mediaStatus();
    controls();
  }
  function storeFrame(job, n) {
    if (!saved) saved = document.createElement("canvas");
    if (saved.width !== picture.width) saved.width = picture.width;
    if (saved.height !== picture.height) saved.height = picture.height;
    saved
      .getContext("2d", { alpha: false, willReadFrequently: true })
      .drawImage(job.video, 0, 0);
    frame = q(n, scene().frames);
    ref = frame;
    cursor();
    draw();
  }
  let requested = 0;
  async function move(k) {
    if (!current?.ready || failed) return;
    pause();
    resetResult();
    requested = q(Math.round(k), scene().frames);
    bar.value = requested;
    if (seeking) return;
    const job = current,
      v = job.video,
      signal = job.controller.signal;
    seeking = true;
    controls();
    try {
      do {
        const n = requested,
          fps = scene().fps;
        if (ref === n && saved) break;
        // When a decoder already presents the desired frame it may coalesce the
        // request. A separate verified position never enters the visible canvas.
        if (Math.abs(v.currentTime - n / fps) < 1 / fps) {
          const aux = n < 5 ? 8 : n - 5;
          await P.seek(v, (aux + 0.28) / fps, signal, aux / fps);
        }
        await P.seek(v, (n + 0.28) / fps, signal, n / fps);
        if (job !== current) return;
        if (n === requested) storeFrame(job, n);
        else ref = -1;
      } while (job === current && ref !== requested);
      if (job !== current) return;
      if (frame !== requested) return;
      seeking = false;
      mediaStatus();
      controls();
      remember();
    } catch {
      error(job);
    }
  }
  async function togglePlay() {
    if (!current?.ready || seeking || failed) return;
    if (playing) {
      pause();
      return;
    }
    resetResult();
    const job = current;
    if (frame === max()) await move(0);
    if (current !== job || seeking || document.hidden) return;
    const v = job.video;
    playing = true;
    controls();
    const update = (_, info) => {
      if (!playing || job !== current) return;
      const n = Math.round(info.mediaTime * scene().fps);
      if (Number.isFinite(n)) storeFrame(job, n);
      playback = v.requestVideoFrameCallback(update);
    };
    v.onended = () => {
      if (job !== current || !playing) return;
      pause();
      if (frame !== max()) move(max());
    };
    try {
      playback = v.requestVideoFrameCallback(update);
      await v.play();
    } catch {
      if (playing && job === current) {
        pause();
        error(job);
      }
    }
  }
  function gallery() {
    const target = $("Clips");
    const galleryRows = scenes.map((v) => report.sessions[findRow(v.id)]);
    target.style.setProperty("--count", scenes.length);
    target.innerHTML = scenes
      .map(
        (v, k) =>
          `<button type="button" aria-pressed="${k === index}" data-take="${k}"><img src="${v.poster}" width="96" height="54" alt=""><span><b>${t(galleryRows[k].condition)}</b><small>${v.id} · ${t(galleryRows[k].material ? "material" : "control")}</small></span></button>`,
      )
      .join("");
  }
  function sceneText() {
    $("SceneTitle").textContent = name(meta());
    $("Pins").innerHTML = pinned()
      .map((v) => `<i style="left:${pct(v.frame, scene().frames)}"></i>`)
      .join("");
    $("FilmAnchors").innerHTML = pinned()
      .map(
        (v, i) =>
          `<button type="button" aria-label="${t("seek", i + 1)} · ${hms(v.second)}" data-index="${i}">${stamp(v.frame / scene().fps)}</button>`,
      )
      .join("");
    for (const b of $("Clips").children)
      pressed(b, Number(b.dataset.take) === index);
    $("Reading").textContent = t("read" + scene().id);
  }
  async function load(k, requestedFrame, keepTask = false) {
    resetResult();
    release();
    index = k;
    saved = null;
    ref = -1;
    frame = requestedFrame ?? initial();
    if (!keepTask) {
      detail = false;
      task = scene().target;
      pairIndex = 0;
    }
    const job = (current = {
      video: P.video(),
      controller: new AbortController(),
      ready: false,
    });
    failed = false;
    ctx.clearRect(0, 0, picture.width, picture.height);
    sceneText();
    settings();
    chart();
    cursor();
    progress();
    controls();
    mediaStatus();
    try {
      const media = scene(),
        signal = job.controller.signal;
      const bytes = await C.fetchBytes(
        media.path,
        media.sha256,
        media.bytes,
        signal,
      );
      if (job !== current) return;
      const v = job.video;
      job.url = URL.createObjectURL(new Blob([bytes], { type: "video/mp4" }));
      const loaded = Promise.all([
        P.event(v, "loadeddata", signal),
        P.first(v, signal),
      ]);
      v.src = job.url;
      await loaded;
      if (job !== current) return;
      C.check(
        v.videoWidth === picture.width &&
          v.videoHeight === picture.height &&
          Math.abs(v.duration - media.frames / media.fps) < 0.002,
      );
      job.ready = true;
      await move(frame);
    } catch {
      error(job);
    }
  }
  function translate() {
    localize(root);
    gallery();
    sceneText();
    settings();
    chart();
    cursor();
    progress();
    controls();
    mediaStatus();
  }
  $("Clips").onclick = (e) => {
    const item = e.target.closest("[data-take]");
    if (item && (+item.dataset.take !== index || failed)) {
      load(+item.dataset.take);
      remember();
    }
  };
  $("FilmAnchors").onclick = (e) => {
    const el = e.target.closest("button");
    if (el) move(pinned()[+el.dataset.index].frame);
  };
  player.onclick = togglePlay;
  bar.oninput = (e) => move(Number(e.target.value));
  function reframe(zoom) {
    detail = zoom;
    progress();
    draw();
    remember();
  }
  $("Magnify").onclick = () => reframe(!detail);
  $("Results").onclick = (e) => {
    const b = e.target.closest("button[data-view]");
    if (!b) return;
    reframe(b.dataset.view === "detail");
    $("Magnify").focus({ preventScroll: true });
    $("Picture").scrollIntoView({ block: "center", behavior: "instant" });
  };
  $("QuickRun").onclick = () => (worker ? resetResult() : inference());
  $("FullLog").onclick = () =>
    openRecord(scene().id, pinned()[nearest(frame)].slot);
  $("Target").onchange = () => {
    resetResult();
    task = $("Target").value;
    pairIndex = 0;
    settings();
    remember();
  };
  $("Engine").onchange = () => {
    resetResult();
    gpu = $("Engine").value === "gpu";
    settings();
  };
  $("Models").onchange = () => {
    resetResult();
    pairIndex = +$("Models").value;
    settings();
    remember();
  };
  $("Boxes").onclick = () => {
    show = !show;
    progress();
    draw();
  };
  $("Analyze").onclick = inference;
  $("Cancel").onclick = resetResult;
  document.addEventListener("visibilitychange", () => {
    if (document.hidden) {
      pause();
      if (worker) resetResult();
    }
  });
  window.addEventListener("pagehide", () => {
    resetResult();
    release();
  });
  window.addEventListener("pageshow", (e) => {
    if (e.persisted && !current) load(index, frame, true);
  });
  return {
    translate,
    start() {
      translate();
      return load(index, frame, true);
    },
    pause,
    watch(k, n) {
      load(k, n);
      remember();
    },
  };
}
