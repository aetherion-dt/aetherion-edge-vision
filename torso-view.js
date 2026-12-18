// The pose lab lives at the browser route so Back, language, and theme stay intact.
import "./torso-core.js";
import "./torso-draw.js";
import { create, wipe } from "./torso-session.js";
import { word as w, locale, names } from "./torso-copy.js";
import { audit } from "./torso-study.js";

const C = window.PlumeCore,
  T = window.TorsoCore,
  D = window.TorsoDraw;
const previewPin =
  "b790ab6cf14f699cb56ff2f7393b49f9a8c3d1f9190bb4318368115adfd316d8";
const icons = {
  lens: "M17 10a7 7 0 1 1-14 0 7 7 0 1 1 14 0M15 15l6 6M7 10h6M10 7v6",
  split: "M12 2v20M8 12H2l3-3m-3 3 3 3m11-3h6l-3-3m3 3-3 3",
  single: "M4 4h16v16H4z",
  trio: "M2 5h5v14H2zM10 5h4v14h-4zM17 5h5v14h-5z",
  live: "M6 4v16l13-8z",
  link: "M5 12h14m-6-6 6 6-6 6",
  stop: "M6 6h12v12H6z",
  swap: "M4 8h15l-4-4m5 12H5l4 4",
  clock: "M21 12a9 9 0 1 1-18 0 9 9 0 1 1 18 0M12 6v6l4 2",
  shift:
    "M12 2v20M2 12h20M9 5l3-3 3 3M5 9l-3 3 3 3M15 19l-3 3-3-3M19 9l3 3-3 3",
  chart: "M4 4v16h16M8 15v-4m5 4V5m5 10V8",
  still:
    "M3 4h18v16H3zM3 17l5-5 4 4 3-3 6 6M15 9a1.5 1.5 0 1 0 3 0 1.5 1.5 0 1 0-3 0",
  clip: "M3 4h18v16H3zM10 8v8l6-4z",
  camera: "M3 7h12v10H3zM15 11l6-4v10l-6-4",
  file: "M3 6h7l2 2h9v11H3z",
  help: "M21 12a9 9 0 1 1-18 0 9 9 0 1 1 18 0M12 11v5m0-9v.5",
  tool: "M3 5h18M3 12h18M3 19h18M8 3v4m9 3v4m-8 3v4",
};
const icon = (k) =>
  icons[k]
    ? `<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.8" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true"><path d="${icons[k]}"/></svg>`
    : "";
const label = (k) => `<span data-word="${k}"></span>`;
const group = (id, key, items) =>
  `<div role="group" id="${id}" data-label="${key}" class="ptSegments">${items.map((k) => `<button type="button" data-val="${k}">${icon(k)}${label(k)}</button>`).join("")}</div>`;
const list = ["hall", "site", "slab", "forward"];
const route = (q) => "browser.html?study=torso" + q + "&lang=" + locale();
const fullName = (k) => names[k] || "";
const short = (k) =>
  k === "rf" ? "RF-DETR" : k === "fall" ? "YOLO11n" : "YOLO26n";
const $ = (k) => document.getElementById(k);
const text = (id, s) => {
  $(id).textContent = s;
};
const btn = (id, k, ico = "", cl = "") =>
  `<button type="button" id="${id}" class="${cl}">${icon(ico)}${label(k)}</button>`;
function html() {
  return `<div class="ptHeading">
 <div><h1 data-word="title"></h1><p data-word="intro"></p></div>
 <div class="ptPages">
 <a id="ptBench" href="browser.html?study=torso">${icon("split")}${label("demo")}</a>
 <a id="ptPixelLink" href="browser.html?study=torso&panel=pixels">${icon("lens")}${label("pixels")}</a>
 <a id="ptCheck" href="browser.html?study=torso&panel=labels">${icon("chart")}${label("data")}</a>
 </div></div>
 <div id="ptCompare">
 <div class="ptSource">
 ${group("ptSource", "source", ["still", "clip", "file", "camera"])}
 <div id="ptStills" role="group" data-label="scenes">${list.map((key) => `<button data-scene="${key}" type="button"><img alt="" width="42" height="28" src="${window.cameraClips.find((c) => c.key === key).poster}">${label(key)}</button>`).join("")}</div>
 <div id="ptClips" hidden><select id="ptClipsPick" data-label="which"></select></div>
 <div id="ptFiles" hidden><input type="file" id="ptFile" accept="video/*" data-label="selectFile"></div>
 <p id="ptPermit" data-word="allow" hidden></p>
 </div>
 <div id="ptProblem" role="alert" hidden></div>
 <div id="ptDesk">
 <div id="ptScene" class="ptCard">
 <div class="ptPanelTop"><div class="ptSignals"><span id="ptStatus"></span><span id="ptRuntime"></span><button type="button" id="ptJump" data-word="jump"></button></div>
 ${group("ptLayers", "layers", ["overlay", "bones", "original"])}
 </div>
 <div id="ptFrame">
 <canvas id="ptCanvas" width="1280" height="720" role="img" data-label="frame"></canvas>
 <div id="ptCurtain"><b id="ptLeft"></b><b id="ptRight"></b></div>
 <div id="ptRail"><span>${icon("split")}</span></div>
 <input type="range" id="ptDivider" min="4" max="96" step="1" data-label="seam">
 <div id="ptStandby" hidden></div>
 <div id="ptLoading" hidden role="status"><span id="ptBusy"></span><progress id="ptProgress" max="100"></progress></div>
 </div>
 <div id="ptPlayback" hidden>
 <button type="button" id="ptPlay"></button>
 <input type="range" id="ptPosition" step=".05" min="0" max="1" value="0" data-label="seek">
 <output id="ptTime"></output>
 </div>
 <div id="ptLegend"><button type="button" id="ptLens">${icon("lens")}<span id="ptLensText"></span></button><span><i></i><span id="ptGood"></span></span><span><i></i><span id="ptWeak"></span></span></div>
 <div id="ptDisplay">
 ${group("ptMode", "together", ["split", "single", "trio"])}
 <div id="ptSides">
 <select id="ptA" data-label="first"></select>
 <button type="button" id="ptSwap" data-label="swap">${icon("swap")}</button>
 <select id="ptB" data-label="second"></select>
 </div>
 </div>
 <div class="ptContext"><p id="ptHint"></p><span id="ptMatch" hidden></span><small id="ptCredit"></small></div>
 </div>
 <div class="ptRight">
 <div class="ptCard ptCounts">
 <div class="ptSub"><h2 data-word="totals"></h2><span id="ptTest"></span></div>
 <div id="ptTally"></div>
 <div id="ptRows">${T.keys.map((k) => `<button type="button" data-key="${k}"><span class="ptTag"><b>${fullName(k)}</b><span class="ptNum"></span></span><span class="ptBar"><i></i><i></i></span><span class="ptLine"><span class="ptMeta"></span><span class="ptMs"></span></span></button>`).join("")}</div>
 <p id="ptLimit" data-word="caution"></p>
 <a class="ptDataLink" id="ptDataLink" href="browser.html?study=torso&panel=labels">${label("data")}${icon("link")}</a>
 </div>
 <div class="ptCard ptRun" id="ptRun">
 <div class="ptSub"><h2 data-word="onDevice"></h2><span id="ptInfo"></span></div>
 <p id="ptDownload"></p>
 <div id="ptActions">
 <button type="button" id="ptGo" class="ptMain">${icon("live")}<span id="ptStart"></span></button>
 ${btn("ptRepeat", "shift", "shift", "ptMain")}
 ${btn("ptStop", "end", "stop")}
 </div>
 <details id="ptSettings"><summary>${icon("tool")}${label("settings")}</summary>
 <fieldset id="ptChoices">
 <legend data-word="models"></legend>
 ${T.keys.map((k) => `<label><input type="checkbox" value="${k}" checked>${fullName(k)}<small>${Math.round(T.lengths[k] / 1e6)} MB</small></label>`).join("")}
 <div class="ptPair"><label for="ptEngine" data-word="engine"></label><select id="ptEngine"><option value="webgpu" data-word="fast"></option><option value="wasm" data-word="safe"></option></select></div>
 <label id="ptOptIn"><input id="ptDoCheck" type="checkbox">${label("runTest")}</label>
 <p data-word="light"></p>
 </fieldset>
 <p data-word="inspectHelp"></p>
 </details>
 <div id="ptZoomBox" class="ptPair" hidden><label for="ptZoom" data-word="zoom"></label><select id="ptZoom"><option value="1" data-word="full"></option><option value="2">2×</option><option value="3">3×</option></select></div>
 </div>
 </div>
 </div>
 <details class="ptNotes" id="ptMethod">
 <summary>${icon("help")}${label("how")}</summary>
 <div class="ptExplanations"><p data-word="rule"></p><p data-word="shiftRule"></p><p data-word="displayRule"></p></div>
 <p data-word="direct"></p>
 </details>
 </div>
 <div id="ptPixels" hidden></div>
 <div id="ptAudit" hidden></div>
 <div id="ptFooter"><div>
 <a id="ptTool" href="browser.html?model=multi&clip=hall&pair=1" data-word="tool"></a>
 <a id="ptGuide" data-word="guide"></a>
 <a id="ptCredits" data-word="credits"></a>
 <a href="explore.html" data-word="more"></a></div>
 <small data-word="danger"></small></div>`;
}
function segments(id, active) {
  $(id)
    .querySelectorAll("[data-val]")
    .forEach((b) =>
      b.setAttribute("aria-pressed", String(b.dataset.val === active)),
    );
}
function bind(id, handle) {
  $(id).addEventListener("click", (e) => {
    const b = e.target.closest("[data-val]");
    if (b) handle(b.dataset.val);
  });
}
async function loadImg(url) {
  const img = new Image();
  img.decoding = "async";
  img.src = url;
  await img.decode();
  return img;
}
function setOptions(el, pairs, value) {
  el.replaceChildren(...pairs.map(([k, n]) => new Option(n, k)));
  el.value = value;
}
const formatT = (v) => (Number.isFinite(v) ? v.toFixed(2) + " s" : "—");
export async function open(local) {
  const css = document.createElement("link");
  css.rel = "stylesheet";
  css.href = "torso.css";
  const loaded = new Promise((yes, no) => {
    css.onload = yes;
    css.onerror = no;
  });
  document.head.append(css);
  const host = document.createElement("main");
  host.id = "poseLab";
  host.setAttribute("translate", "no");
  host.hidden = true;
  host.innerHTML = html();
  $("camLab").after(host);
  const params = new URL(location.href).searchParams;
  if (params.get("panel") === "pixels") {
    const extra = document.createElement("link");
    extra.rel = "stylesheet";
    extra.href = "pixels.css";
    const applied = new Promise((resolve, reject) => {
      extra.onload = resolve;
      extra.onerror = reject;
    });
    document.head.append(extra);
    const [mod] = await Promise.all([
      import("./pixel-view.js"),
      loaded,
      applied,
    ]);
    return mod.open({ host, local, catalog: previewPin, params });
  }
  const evidence = params.get("panel") === "labels";
  const isLocal = !!document.querySelector("meta[name=edge-local]");
  const playable = window.cameraClips.filter(
    (k) => k.tasks.includes("pose") && !k.credit.includes("BY-SA"),
  );
  const initialClip =
    playable.find((k) => k.key === params.get("clip"))?.key || "hall";
  const first = params.get("photo");
  const initial = list.includes(first) ? first : "hall";
  const s = {
    photo: initial,
    clip: initialClip,
    kind: params.has("clip") ? "clip" : "still",
    mode: ["split", "single", "trio"].includes(params.get("layout"))
      ? params.get("layout")
      : "split",
    layer: ["bones", "original"].includes(params.get("layer"))
      ? params.get("layer")
      : "overlay",
    a: "rf",
    b: "multi",
    divider:
      initial === "hall" && !params.has("clip")
        ? params.get("detail") === "1"
          ? 72
          : 34
        : 50,
    lens: params.get("detail") === "1" && !params.has("clip"),
    running: false,
    progress: null,
    wait: false,
    result: null,
    ready: false,
    loading: false,
    error: "",
    video: null,
    session: null,
    version: 0,
    playing: false,
    end: false,
    zoom: 1,
    picked: null,
    backend: "",
    scrub: false,
  };
  const clip = () =>
    window.cameraClips.find(
      (c) => c.key === (s.kind === "still" ? s.photo : s.clip),
    );
  const privateInput = () => s.kind === "file" || s.kind === "camera";
  const visibleKeys = () => s.result?.keys || T.keys;
  const chooseKeys = () =>
    Array.from(
      $("ptChoices").querySelectorAll("input[value]:checked"),
      (v) => v.value,
    ).filter((k) => T.keys.includes(k));
  const checkInput = () => s.kind !== "file" || !!$("ptFile").files.length;
  const panel = $("ptFrame"),
    canvas = $("ptCanvas");
  const auditMode = audit($("ptAudit"));
  let preview = null;
  function stageReady() {
    if (s.result?.saved) return "sample";
    if (s.result) return s.playing ? "streaming" : "computed";
    return s.running ? "running" : "waiting";
  }

  function tidy() {
    const keys = visibleKeys();
    if (!keys.includes(s.a)) s.a = keys.includes("rf") ? "rf" : keys[0];
    if (!keys.includes(s.b) || s.a === s.b)
      s.b = keys.find((k) => k !== s.a) || s.a;
    if (keys.length === 1) s.mode = "single";
  }
  function paint() {
    if (evidence) return;
    const result = s.result,
      keys = visibleKeys();
    const seam = result && s.mode === "split" && s.layer !== "original";
    $("ptCurtain").hidden =
      !result || s.mode === "trio" || s.layer === "original";
    text("ptLeft", short(s.a));
    text("ptRight", short(s.b));
    $("ptRight").hidden = !seam;
    $("ptDivider").hidden = $("ptRail").hidden = !seam;
    $("ptDivider").value = String(s.divider);
    panel.style.setProperty("--cut", s.divider + "%");
    $("ptStandby").hidden = !!result || s.loading || s.running;
    text(
      "ptStandby",
      s.kind === "file" && !checkInput() ? w("choose") : w("before"),
    );
    if (privateInput() && !s.running && !result) {
      wipe(canvas);
      return;
    }
    const triple = s.mode === "trio" && s.layer !== "original" && !!result;
    const vertical = triple && panel.clientWidth < 670;
    const width = triple && !vertical ? 1920 : 1536,
      columns = triple && !vertical ? keys.length : 1;
    const cell = width / columns,
      h = (cell * 9) / 16;
    const rowH = h + (triple ? Math.round(cell * 0.106) : 0),
      height = Math.round(rowH * (vertical ? keys.length : 1));
    if (canvas.width !== width || canvas.height !== height) {
      canvas.width = width;
      canvas.height = height;
    }
    const c = canvas.getContext("2d");
    c.fillStyle = "#081525";
    c.fillRect(0, 0, width, height);
    if (!result) return;
    const [left, top, sw, sh] = result.view;
    // Display magnification never changes model inputs or totals.
    const ratio = s.lens ? 2.5 : 1;
    const center =
      s.kind === "still" && s.photo === "hall" ? [0.254, 0.51] : [0.5, 0.5];
    const x = s.lens
      ? Math.min(1 - 1 / ratio, Math.max(0, center[0] - 0.5 / ratio))
      : 0;
    const y = s.lens
      ? Math.min(1 - 1 / ratio, Math.max(0, center[1] - 0.5 / ratio))
      : 0;
    const scale = Math.min(cell / sw, h / sh),
      dw = sw * scale,
      dh = sh * scale,
      dx = (cell - dw) / 2,
      dy = (h - dh) / 2;
    function cellPicture() {
      if (s.layer !== "bones") {
        c.drawImage(
          result.photo,
          left + sw * x,
          top + sh * y,
          sw / ratio,
          sh / ratio,
          dx,
          dy,
          dw,
          dh,
        );
        if (s.layer === "overlay") {
          c.fillStyle = "rgba(0,17,30,.13)";
          c.fillRect(dx, dy, dw, dh);
        }
      } else {
        c.fillStyle = "#091725";
        c.fillRect(0, 0, cell, h);
        c.lineWidth = 1.1;
        c.strokeStyle = "#172b3f";
        for (let i = 1; i < 16; i++) {
          c.beginPath();
          c.moveTo((cell * i) / 16, 0);
          c.lineTo((cell * i) / 16, h);
          c.stroke();
          if (i < 9) {
            c.beginPath();
            c.moveTo(0, (h * i) / 9);
            c.lineTo(cell, (h * i) / 9);
            c.stroke();
          }
        }
      }
    }
    const draw = (k) => {
      const layer = result.models[k]?.layer;
      if (s.layer !== "original" && layer) {
        const a = layer.naturalWidth || layer.width,
          b = layer.naturalHeight || layer.height;
        c.drawImage(layer, a * x, b * y, a / ratio, b / ratio, dx, dy, dw, dh);
      }
    };
    if (!triple) {
      cellPicture();
      if (seam) {
        const x = Math.round((width * s.divider) / 100);
        c.save();
        c.beginPath();
        c.rect(0, 0, x, h);
        c.clip();
        draw(s.a);
        c.restore();
        c.save();
        c.beginPath();
        c.rect(x, 0, width - x, h);
        c.clip();
        draw(s.b);
        c.restore();
      } else draw(s.a);
    } else {
      keys.forEach((key, i) => {
        c.save();
        c.translate(vertical ? 0 : i * cell, vertical ? i * rowH : 0);
        cellPicture();
        draw(key);
        c.fillStyle = "#13273b";
        c.fillRect(0, h, cell, rowH - h);
        c.font = `650 ${Math.round(cell * 0.046)}px system-ui,sans-serif`;
        c.textBaseline = "middle";
        c.fillStyle = "#f1f6ff";
        c.fillText(short(key), cell * 0.044, (h + rowH) / 2);
        const a = result.models[key];
        c.textAlign = "right";
        c.fillStyle = "#66ebc9";
        c.fillText(
          result.inspect
            ? `${a.bins[3] + a.bins[4]} / ${a.strong}`
            : `${a.strong} / ${a.boxes}`,
          cell * 0.957,
          (h + rowH) / 2,
        );
        if (i) {
          c.fillStyle = "#071320";
          if (!vertical) c.fillRect(0, 0, Math.round(cell * 0.009), rowH);
          else c.fillRect(0, 0, cell, Math.round(cell * 0.009));
        }
        c.restore();
      });
    }
  }
  function rows() {
    const r = s.result,
      check = r?.inspect;
    const denom = Math.max(
      1,
      ...Object.values(r?.models || {}).map((a) => a.boxes),
    );
    text("ptTally", w(r ? (check ? "tally" : "oneTally") : "unknown"));
    text("ptTest", r ? (check ? "±4 px" : w("reset")) : "");
    for (const b of $("ptRows").querySelectorAll("[data-key]")) {
      const k = b.dataset.key;
      const a = r?.models[k];
      b.hidden = !!r && !a;
      b.disabled = !a;
      b.setAttribute(
        "aria-pressed",
        String(s.mode === "single" && k === s.a && !!r),
      );
      b.title = w("show", fullName(k));
      const tag = b.querySelector(".ptNum"),
        bar = b.querySelector(".ptBar");
      const [hit, possible] = a
        ? check
          ? [a.bins[3] + a.bins[4], a.strong]
          : [a.strong, a.boxes]
        : [0, 0];
      const total = a?.boxes || 0;
      tag.textContent = a ? `${hit} / ${possible}` : "–";
      bar.children[0].style.width = (hit / denom) * 100 + "%";
      bar.children[1].style.width = ((total - hit) / denom) * 100 + "%";
      b.querySelector(".ptMeta").textContent = a
        ? `${w("boxes")} ${total} · ${w("weakShort")} ${total - a.strong}`
        : "";
      const ms = b.querySelector(".ptMs");
      ms.textContent = a?.ms ? `${Math.round(a.ms)} ms` : "";
      ms.title = w("cost");
      b.setAttribute(
        "aria-label",
        b.title +
          " · " +
          tag.textContent +
          " · " +
          w(check ? "tally" : "oneTally"),
      );
    }
    text("ptGood", w(check ? "stable" : "sound"));
    text("ptWeak", w(check ? "tentative" : "weak"));
    $("ptLegend").hidden = !r;
    $("ptLegend").classList.toggle("ptBare", s.layer === "original");
    $("ptLens").setAttribute("aria-pressed", String(s.lens));
    text("ptLensText", w(s.lens ? "unzoom" : "lens"));
    $("ptLens").title = w("lensNote");
    text("ptStatus", w(stageReady()));
    $("ptStatus").dataset.tone = r?.saved ? "saved" : r ? "live" : "idle";
    text(
      "ptRuntime",
      r != null
        ? [
            s.backend,
            s.zoom > 1 ? s.zoom + "×" : "",
            r.calls ? w("passes", r.calls) : "",
          ]
            .filter(Boolean)
            .join(" · ")
        : "",
    );
    const empty = r && !Object.values(r.models).some((a) => a.strong);
    text(
      "ptHint",
      privateInput()
        ? w("direct")
        : !r || !r.saved
          ? w(empty ? "empty" : s.kind === "still" ? "frame" : "timing")
          : w(
              {
                hall: "slide",
                slab: "slabNote",
                site: "siteNote",
                forward: "fallNote",
              }[s.photo],
            ),
    );
    const compare = s.video?.matched;
    $("ptMatch").hidden = typeof compare !== "boolean";
    $("ptMatch").dataset.same = String(compare);
    text(
      "ptMatch",
      typeof compare !== "boolean"
        ? ""
        : w(compare ? "identical" : "different"),
    );
    text("ptCredit", privateInput() ? "" : clip().credit);
    if (r && s.kind !== "still") {
      $("ptPlay").textContent = w(
        s.playing ? "pause" : s.end ? "restart" : "playback",
      );
      $("ptPosition").hidden = s.kind === "camera";
      if (!s.scrub) {
        $("ptPosition").max = String(s.video.duration || 1);
        $("ptPosition").value = s.video.t || 0;
        text("ptTime", formatT(s.video.t));
      }
    }
  }
  function settings() {
    const selected = chooseKeys();
    const bytes = selected.reduce(
      (a, k) => a + T.lengths[k],
      T.engines[$("ptEngine").value] + (selected.includes("rf") ? 101500 : 0),
    );
    const unavailable = local && !isLocal;
    $("ptGo").disabled =
      s.loading ||
      (!!s.error && s.error === "errData") ||
      unavailable ||
      !selected.length ||
      !checkInput();
    $("ptChoices").disabled = s.running;
    $("ptGo").hidden = s.running;
    $("ptStop").hidden = !s.running;
    $("ptOptIn").hidden = s.kind !== "still";
    $("ptRepeat").hidden =
      !s.result || !s.running || s.result.saved || s.result.inspect;
    $("ptRepeat").disabled = s.wait;
    $("ptPlayback").hidden = !s.video || s.kind === "still";
    $("ptZoomBox").hidden = !s.result || !s.running;
    $("ptZoom").value = String(s.zoom);
    $("ptZoom").disabled = s.wait;
    $("ptPlay").disabled = s.wait;
    $("ptPosition").disabled = s.wait;
    text(
      "ptInfo",
      s.running
        ? s.backend
        : w(
            "passes",
            selected.length *
              (s.kind === "still" && $("ptDoCheck").checked ? 5 : 1),
          ),
    );
    text("ptStart", w(s.kind === "still" ? "launch" : "run"));
    text(
      "ptDownload",
      s.running
        ? w(privateInput() ? "direct" : s.kind === "still" ? "frame" : "timing")
        : !selected.length
          ? w("pick")
          : !checkInput()
            ? w("choose")
            : unavailable
              ? w("noLocal")
              : isLocal
                ? w("offline")
                : w("net", Math.ceil(bytes / 1e6)),
    );
  }
  function report() {
    $("ptProblem").hidden = !s.error;
    text("ptProblem", s.error ? w(s.error) : "");
    const active = s.progress;
    $("ptLoading").hidden = !active;
    if (!active) return;
    const { key, stage, percent, total, calls } = active;
    const caption =
      stage === "run"
        ? w("iter", Math.min(calls + 1, total), total)
        : w(stage, short(key), percent);
    text("ptBusy", caption);
    const bar = $("ptProgress");
    bar.setAttribute("aria-label", caption);
    if (Number.isFinite(percent)) bar.value = percent;
    else if (total) bar.value = (100 * calls) / total;
    else bar.removeAttribute("value");
  }
  function draw() {
    if (evidence) return;
    if (s.kind === "still") {
      const q = "&photo=" + s.photo + (s.lens ? "&detail=1" : "");
      $("ptCheck").href = $("ptDataLink").href = route("&panel=labels" + q);
    }
    tidy();
    segments("ptSource", s.kind);
    segments("ptLayers", s.layer);
    segments("ptMode", s.mode);
    $("ptStills").hidden = s.kind !== "still";
    $("ptStills")
      .querySelectorAll("[data-scene]")
      .forEach((b) =>
        b.setAttribute("aria-pressed", String(b.dataset.scene === s.photo)),
      );
    $("ptJump").hidden = s.running || !s.result;
    $("ptDesk").dataset.state = s.running
      ? "active"
      : s.kind === "still"
        ? "preview"
        : "before";
    $("ptClips").hidden = s.kind !== "clip";
    $("ptFiles").hidden = s.kind !== "file";
    $("ptPermit").hidden = s.kind !== "camera";
    const keys = visibleKeys();
    for (const b of $("ptMode").querySelectorAll("button"))
      b.disabled =
        !s.result ||
        (keys.length === 1 && b.dataset.val !== "single") ||
        s.layer === "original";
    const pairs = keys.map((k) => [k, short(k)]);
    setOptions($("ptA"), pairs, s.a);
    setOptions($("ptB"), pairs, s.b);
    $("ptSides").hidden =
      keys.length === 1 ||
      s.mode === "trio" ||
      !s.result ||
      s.layer === "original";
    $("ptSwap").hidden = $("ptB").hidden = s.mode === "single";
    rows();
    settings();
    report();
    paint();
  }
  function clearFrame() {
    if (s.result && !s.result.saved)
      for (const m of Object.values(s.result.models)) wipe(m.layer);
    s.result = null;
  }
  function stop(clearFile = true) {
    s.version++;
    s.session?.close();
    s.session = null;
    clearFrame();
    wipe(canvas);
    Object.assign(s, {
      video: null,
      ready: false,
      loading: false,
      progress: null,
      wait: false,
      running: false,
      playing: false,
      end: false,
      scrub: false,
      backend: "",
      error: "",
    });
    if (clearFile) $("ptFile").value = "";
  }
  async function verifiedImage(path, sha, type) {
    const raw = await C.fetchBytes(path, sha);
    const url = URL.createObjectURL(new Blob([raw], { type }));
    try {
      return await loadImg(url);
    } finally {
      URL.revokeObjectURL(url);
    }
  }
  async function showStill() {
    if (evidence || s.kind !== "still") return draw();
    s.loading = true;
    const token = ++s.version;
    draw();
    try {
      preview ??= C.json("outputs/torso-preview.json", previewPin);
      const book = await preview;
      if (token !== s.version) return;
      const entry = book.scenes[s.photo];
      C.check(
        book.schema === 2 &&
          entry.url === clip().poster &&
          book.backend === "wasm",
      );
      const photo = s.photo;
      const [img, ...items] = await Promise.all([
        verifiedImage(entry.url, book.pins[entry.url], "image/jpeg"),
        ...T.keys.map(async (k) => {
          const a = entry.models[k];
          if (!a.layer) return [k, { ...a, layer: null }];
          C.check(
            a.layer === "outputs/pose-layers/" + photo + "-" + k + ".png",
          );
          const layer = await verifiedImage(
            a.layer,
            book.pins[a.layer],
            "image/png",
          );
          C.check(layer.naturalWidth === 1536 && layer.naturalHeight === 864);
          return [k, { ...a, layer }];
        }),
      ]);
      C.check(img.naturalWidth === entry.w && img.naturalHeight === entry.h);
      const models = Object.fromEntries(items);
      if (token !== s.version) return;
      s.result = {
        keys: T.keys,
        photo: img,
        reference: entry.input,
        models,
        view: entry.view,
        inspect: true,
        saved: true,
      };
      s.zoom = entry.zoom;
    } catch {
      if (token === s.version) {
        s.error = "errData";
        preview = null;
      }
    } finally {
      if (token === s.version) {
        s.loading = false;
        draw();
      }
    }
  }

  function setSource(kind, photo, video) {
    stop();
    s.kind = kind;
    s.lens = false;
    s.photo = photo || s.photo;
    go();
    s.clip = video || s.clip;
    s.layer = privateInput() ? "bones" : "overlay";
    s.zoom = 1;
    s.divider = s.kind === "still" && s.photo === "hall" ? 34 : 50;
    s.mode = "split";
    s.a = "rf";
    s.b = "multi";
    const url = new URL(location.href);
    url.searchParams.delete("clip");
    url.searchParams.delete("photo");
    url.searchParams.delete("layout");
    url.searchParams.delete("layer");
    url.searchParams.delete("detail");
    if (kind === "clip") url.searchParams.set("clip", s.clip);
    if (kind === "still") url.searchParams.set("photo", s.photo);
    // Never put the private source name, camera or frame time in the URL.
    history.replaceState(history.state, "", url);
    if (s.kind === "still") showStill();
    else draw();
  }
  function launch() {
    if (s.running || s.loading || $("ptGo").disabled) return;
    const input = { kind: s.kind };
    if (s.kind === "still") {
      if (!s.result?.photo) return;
      input.reference = s.result.reference;
      input.image = s.result.photo;
    } else if (s.kind === "clip") input.clip = clip();
    else if (s.kind === "file") input.file = $("ptFile").files[0];
    const keys = chooseKeys();
    const engine = $("ptEngine").value;
    if (!keys.length) return;
    stop(false);
    if (privateInput()) s.layer = "bones";
    s.running = true;
    s.progress = { stage: "manifest" };
    s.zoom = s.kind === "still" && s.photo === "slab" ? 3 : 1;
    const token = s.version;
    const events = {
      fail(stage) {
        if (token !== s.version) return;
        stop();
        s.error =
          stage === "hidden"
            ? "hidden"
            : ["camera", "permit"].includes(stage)
              ? "errCamera"
              : stage === "media"
                ? "errMedia"
                : ["run", "setup", "order"].includes(stage)
                  ? "errGpu"
                  : "errModel";
        if (s.kind === "still") showStill();
        else draw();
      },
      geometry: () => ({ zoom: s.zoom, cx: 0.5, cy: 0.5 }),
      progress(m) {
        if (token !== s.version) return;
        s.progress = m;
        s.wait = true;
        report();
        settings();
      },
      playing(yes, ended) {
        if (token !== s.version) return;
        s.playing = yes;
        s.end = ended;
        rows();
        settings();
      },
      frame(result, photo, state) {
        if (token !== s.version) return;
        const fresh = !s.result;
        const models = {};
        for (const row of result.results) {
          const layer =
            s.result?.models[row.key]?.layer ||
            document.createElement("canvas");
          const [, , sw, sh] = result.view;
          const scale = Math.min(2, 1536 / Math.max(sw, sh));
          const dw = Math.max(1, Math.round(sw * scale)),
            dh = Math.max(1, Math.round(sh * scale));
          if (layer.width !== dw || layer.height !== dh) {
            layer.width = dw;
            layer.height = dh;
          }
          const counts = D.marks(layer, row, result.view);
          models[row.key] = {
            ...counts,
            layer,
            ms: row.ms.reduce((a, b) => a + b, 0),
          };
        }
        s.result = {
          keys,
          models,
          view: result.view,
          inspect: result.inspect,
          photo,
          saved: false,
          calls: result.calls,
        };
        s.wait = false;
        s.progress = null;
        s.video = state;
        s.backend = state.backend;
        s.playing = state.playing;
        s.end = state.end;
        if (fresh) draw();
        else {
          report();
          rows();
          settings();
          paint();
        }
      },
    };
    s.session = create(
      input,
      { keys, engine, inspect: $("ptDoCheck").checked },
      events,
    );
    draw();
    s.session.boot();
  }
  function go() {
    const base =
      "https://github.com/aetherion-dt/aetherion-edge-vision/blob/main/";
    const suffix = locale() === "en" ? "" : "." + locale();
    $("ptGuide").href = base + "docs/pose-check" + suffix + ".md";
    $("ptCredits").href = base + "media/SOURCES" + suffix + ".md";
    $("ptBench").href = route(
      evidence && list.includes(params.get("photo"))
        ? "&photo=" + initial + (s.lens ? "&detail=1" : "")
        : "",
    );
    $("ptPixelLink").href = route(
      "&panel=pixels" +
        (!evidence && s.kind === "still" && s.photo !== "hall"
          ? "&photo=" + s.photo
          : ""),
    );
    $("ptCheck").href = $("ptDataLink").href = route("&panel=labels");
    $("ptTool").href =
      "browser.html?model=multi&clip=hall&pair=1&lang=" + locale();
  }
  function translate() {
    go();
    host.querySelectorAll("[data-word]").forEach((node) => {
      node.textContent = w(node.dataset.word);
    });
    host.querySelectorAll("[data-label]").forEach((node) => {
      node.setAttribute("aria-label", w(node.dataset.label));
    });
    const idx = { ko: 1, ja: 2 }[locale()] || 0;
    setOptions(
      $("ptClipsPick"),
      playable.map((c) => [c.key, c.title[idx]]),
      s.clip,
    );
    document.title =
      w(evidence ? "data" : "title") + " · Aetherion Edge Vision";
    if (evidence) auditMode.render();
    else draw();
  }
  $("ptCompare").hidden = evidence;
  $("ptAudit").hidden = !evidence;
  $(evidence ? "ptCheck" : "ptBench").setAttribute("aria-current", "page");
  $("ptEngine").value =
    navigator.gpu && !/iPhone|iPad|Android/.test(navigator.userAgent)
      ? "webgpu"
      : "wasm";
  $("ptChoices").addEventListener("change", settings);
  $("ptFile").addEventListener("change", () => {
    stop(false);
    s.layer = "bones";
    draw();
  });
  $("ptClipsPick").addEventListener("change", (e) =>
    setSource("clip", null, e.currentTarget.value),
  );
  bind("ptSource", (kind) => {
    if (kind !== s.kind) setSource(kind);
  });
  $("ptStills").addEventListener("click", (e) => {
    const b = e.target.closest("[data-scene]");
    if (b) setSource("still", b.dataset.scene);
  });
  window.addEventListener("popstate", () => {
    const query = new URL(location.href).searchParams;
    if (
      query.get("study") !== "torso" ||
      query.get("panel") === "pixels" ||
      (query.get("panel") === "labels") !== evidence
    )
      location.reload();
  });
  bind("ptLayers", (key) => {
    s.layer = key;
    draw();
  });
  bind("ptMode", (mode) => {
    s.mode = mode;
    draw();
  });
  $("ptRows").onclick = (e) => {
    const b = e.target.closest("[data-key]");
    if (!b || b.disabled) return;
    s.mode = "single";
    s.a = b.dataset.key;
    if (s.layer === "original") s.layer = "overlay";
    draw();
  };
  for (const side of ["a", "b"]) {
    const other = side === "a" ? "b" : "a";
    $("pt" + side.toUpperCase()).onchange = (e) => {
      const next = e.target.value;
      if (next === s[other]) s[other] = s[side];
      s[side] = next;
      draw();
    };
  }
  $("ptSwap").onclick = () => {
    [s.a, s.b] = [s.b, s.a];
    draw();
  };
  $("ptDivider").oninput = (e) => {
    s.divider = Number(e.target.value);
    paint();
  };
  $("ptLens").onclick = () => {
    const hall = s.kind === "still" && s.photo === "hall";
    const offset = hall ? 5.4 : 30;
    s.divider = Math.max(
      4,
      Math.min(
        96,
        Math.round(
          s.lens ? s.divider / 2.5 + offset : (s.divider - offset) * 2.5,
        ),
      ),
    );
    s.lens = !s.lens;
    if (s.kind === "still") {
      const url = new URL(location.href);
      if (s.lens) url.searchParams.set("detail", "1");
      else url.searchParams.delete("detail");
      history.replaceState(history.state, "", url);
    }
    draw();
  };
  $("ptJump").onclick = () => {
    $("ptRun").scrollIntoView({ block: "center" });
    ($("ptGo").disabled
      ? $("ptSettings").querySelector("summary")
      : $("ptGo")
    ).focus({ preventScroll: true });
  };
  $("ptGo").onclick = () => {
    launch();
    if (s.running && window.matchMedia("(max-width:950px)").matches)
      $("ptScene").scrollIntoView({ block: "start" });
  };
  $("ptStop").onclick = () => {
    stop();
    if (s.kind === "still") showStill();
    else draw();
  };
  $("ptPlay").onclick = () =>
    s.playing ? s.session?.pause() : s.session?.resume();
  $("ptRepeat").onclick = () => {
    s.scrub = false;
    s.session?.redo(true);
  };
  $("ptPosition").oninput = (e) => {
    s.scrub = true;
    s.session?.pause();
    text("ptTime", formatT(Number(e.target.value)));
  };
  $("ptPosition").onchange = (e) => {
    s.scrub = false;
    s.session?.move(Number(e.target.value));
  };
  $("ptZoom").onchange = (e) => {
    s.zoom = Number(e.target.value);
    s.session?.redo(!!s.result?.inspect);
  };
  window.addEventListener("visionlanguage", translate);
  window.addEventListener("resize", paint);
  window.addEventListener("pagehide", () => {
    stop();
    if (!evidence) draw();
  });
  window.addEventListener("pageshow", (e) => {
    if (!evidence && e.persisted) showStill();
  });
  const resize = new ResizeObserver(() => {
    if (!evidence) paint();
  });
  resize.observe(panel);
  await loaded;
  if (evidence) await auditMode.load();
  translate();
  $("camLab").hidden = true;
  host.hidden = false;
  if (!evidence) await showStill();
}
