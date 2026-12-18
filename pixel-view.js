// Interactive readback of public JPEGs and a separate, saved label check.
import { line as t } from "./pixel-copy.js";
import { locale, names, word } from "./torso-copy.js";
import { readPair, infer, scenes, detail } from "./pixel-engine.js";
import { evidence } from "./pixel-study.js";

const $ = (id) => document.getElementById(id);
const txt = (id, value) => {
  $(id).textContent = value;
};
const number = (n) => n.toLocaleString(locale());
const choices = (id, rows, key) => {
  $(id).replaceChildren(...rows.map(([v, text]) => new Option(text, v)));
  $(id).value = key;
};
const markup = `<div id="pxStage">
 <section id="pxLeft" class="ptCard">
   <div class="ptSub"><strong id="pxChip" role="status"></strong><label class="pxPhoto"><span data-px="scene"></span><select id="pxScene"></select></label></div>
   <div id="pxPreview">
    <canvas width="1536" height="864" id="pxFrame" role="img"></canvas>
    <div id="pxMask"></div>
    <div id="pxLeftTag" class="pxTag"></div><div id="pxRightTag" class="pxTag"></div>
    <input type="range" id="pxSlide" min="0" max="100" step="1" value="49" />
    <div class="pxLine"><b aria-hidden="true">‹ ›</b></div>
    <div id="pxProblem" role="status" hidden><span></span><button id="pxRetry" type="button" data-px="retry"></button></div>
   </div>
   <div id="pxLegend"></div>
   <div id="pxModes" class="ptSegments">
     <button data-px="diff" data-mode="diff" type="button"></button>
     <button data-px="split" data-mode="split" type="button"></button>
     <button id="pxShow" data-px="marks" data-mode="marks" type="button" hidden></button>
     <button id="pxZoom" type="button"></button>
   </div>
   <p id="pxSceneNote"></p>
   <section id="pxInspect" hidden>
     <div class="ptSub">
      <h3 data-px="inspect"></h3>
      <div id="pxNav"><button type="button" id="pxPrev" data-px="previous"></button><strong id="pxNum" aria-live="polite"></strong><button id="pxNext" type="button" data-px="next"></button></div>
     </div>
     <div id="pxCrops">
       <figure><figcaption></figcaption><canvas width="608" height="342" role="img"></canvas></figure>
       <figure><figcaption></figcaption><canvas width="608" height="342" role="img"></canvas></figure>
     </div>
     <p id="pxMethod" data-px="explainPair"></p>
   </section>
   <div class="pxCredit"><small id="pxDimensions"></small><small id="pxCredit"></small></div>
 </section>
 <aside id="pxSide">
  <section class="ptCard pxFacts">
   <h2 data-px="canvas"></h2>
   <div class="pxStats" aria-live="polite">
     <div><small data-px="changed"></small><b id="pxPct"></b></div>
     <div><small data-px="peak"></small><b id="pxPeak"></b></div>
   </div>
   <div id="pxStrip" class="pxStrip" aria-hidden="true"></div>
   <p id="pxTotal"></p>
  </section>
  <section class="ptCard pxPlay">
   <h2 data-px="choose"></h2>
   <div class="pxConfig">
    <label><small data-px="key"></small><select id="pxModel"></select></label>
    <label><small data-px="engine"></small><select id="pxEngine"></select></label>
   </div>
   <div id="pxInference" hidden></div>
   <div id="pxButtons"><button id="pxGo" type="button"></button><button id="pxStop" type="button" data-px="stop" hidden></button></div>
   <p id="pxStatus" role="status" aria-atomic="true"></p>
   <div class="pxShortcut">
    <a id="pxJump" href="#pxLeft" data-px="backToResult" hidden></a>
    <a id="pxPairJump" href="#pxInspect" data-px="backToPair" hidden></a>
    <a href="#pxStudy" data-px="seeStudy"></a>
   </div>
  </section>
 </aside>
</div>
<details id="pxNotes" class="ptNotes">
 <summary data-px="rule"></summary>
 <div class="ptExplanations"><p data-px="summary"></p><p data-px="details"></p><p data-px="note"></p></div>
</details>
<section id="pxStudy"></section>`;

function plane(image) {
  const c = document.createElement("canvas");
  c.width = image.width;
  c.height = image.height;
  c.getContext("2d").putImageData(image, 0, 0);
  return c;
}
const yes = (b, v) => b.setAttribute("aria-pressed", String(v));
const desc = (key) =>
  key === "rf" ? "RF-DETR" : key === "multi" ? "YOLO26n" : "YOLO11n";
export async function open({ host, local, catalog, params }) {
  const root = $("ptPixels");
  root.innerHTML = markup;
  root.hidden = false;
  $("ptCompare").hidden = true;
  $("ptAudit").hidden = true;
  $("ptPixelLink").setAttribute("aria-current", "page");
  const isLocal = !!document.querySelector("meta[name=edge-local]");
  const blocked = local && !isLocal;
  let active = 0,
    book = null,
    controller = null,
    pair = null,
    planes = null,
    run = null,
    out = null,
    phase = "",
    percent = 0,
    photoError = false,
    attempt = "",
    mode = "diff",
    zoom = false;
  let scene = scenes.includes(params.get("photo"))
    ? params.get("photo")
    : "hall";
  let model = TorsoCore.keys.includes(params.get("pose"))
    ? params.get("pose")
    : "rf";
  let engine =
    navigator.gpu && !/iPhone|iPad|Android/i.test(navigator.userAgent)
      ? "webgpu"
      : "wasm";
  const stage = $("pxPreview"),
    canvas = $("pxFrame"),
    paint = canvas.getContext("2d");
  // WebKit limits History API writes. Render on every input, then combine
  // closely spaced filter changes into a single shareable URL.
  const state = {};
  let timer,
    lastWrite = -Infinity;
  function storeRoute(delta) {
    Object.assign(state, delta);
    clearTimeout(timer);
    const latest = () => {
      const u = new URL(location.href);
      for (const [k, v] of Object.entries(state)) {
        if (v === null) u.searchParams.delete(k);
        else u.searchParams.set(k, v);
      }
      return u;
    };
    $("ptPixelLink").href = latest().href;
    function save() {
      const u = latest();
      if (u.searchParams.get("panel") !== "pixels" || u.href === location.href)
        return;
      try {
        history.replaceState(history.state, "", u);
        lastWrite = performance.now();
      } catch (e) {
        if (e.name !== "SecurityError") throw e;
      }
    }
    if (performance.now() - lastWrite >= 250) save();
    else timer = setTimeout(save, 250);
  }
  window.addEventListener("pagehide", () => clearTimeout(timer));
  const study = evidence($("pxStudy"), params, storeRoute);
  function url() {
    storeRoute({
      clip: null,
      file: null,
      url: null,
      layout: null,
      detail: null,
      stream: null,
      model: null,
      layer: null,
      photo: scene === "hall" ? null : scene,
      pose: model === "rf" ? null : model,
    });
    $("ptBench").href =
      `browser.html?study=torso&photo=${scene}&lang=${locale()}`;
    $("ptCheck").href =
      `browser.html?study=torso&panel=labels&lang=${locale()}`;
    $("ptTool").href =
      `browser.html?model=multi&clip=hall&pair=1&lang=${locale()}`;
    const suffix = locale() === "en" ? "" : "." + locale(),
      base = "https://github.com/aetherion-dt/aetherion-edge-vision/blob/main/";
    $("ptGuide").href = base + "docs/pixels" + suffix + ".md";
    $("ptCredits").href = base + "media/SOURCES" + suffix + ".md";
  }
  function view() {
    const cut = Number($("pxSlide").value) / 100;
    stage.style.setProperty("--cut", cut * 100 + "%");
    paint.fillStyle = "#0b1e31";
    paint.fillRect(0, 0, canvas.width, canvas.height);
    if (!planes) return;
    const W = canvas.width,
      H = canvas.height;
    const ratio = zoom ? 2.5 : 1;
    const x = scene === "hall" ? 0.465 : 0.5,
      y = scene === "hall" ? 0.49 : 0.5;
    const apply = (src, color = false) => {
      const w = src.width,
        h = src.height;
      const sx = zoom ? (x - 0.5 / ratio) * w : 0,
        sy = zoom ? (y - 0.5 / ratio) * h : 0;
      paint.imageSmoothingEnabled = !color;
      paint.drawImage(src, sx, sy, w / ratio, h / ratio, 0, 0, W, H);
    };
    for (let side = 0; side <= 1; side++) {
      const map = side && mode === "diff";
      paint.save();
      paint.beginPath();
      const edge = Math.round(cut * W);
      paint.rect(side ? edge : 0, 0, side ? W - edge : edge, H);
      paint.clip();
      apply(map ? planes[2] : planes[side], !!map);
      if (mode === "marks" && out) {
        paint.fillStyle = "rgba(4,16,26,.15)";
        paint.fillRect(0, 0, W, H);
        apply(out.overlays[side].layer);
      }
      paint.restore();
    }
    $("pxLeftTag").hidden = cut < 0.25;
    $("pxRightTag").hidden = cut > 0.74;
  }
  function labels() {
    const map = mode === "diff";
    const a = "A · " + t("normal"),
      b = map ? "Δ · " + t("heat") : "B · " + t("hint");
    txt("pxLeftTag", a);
    txt("pxRightTag", b);
    $("pxSlide").setAttribute("aria-label", t("state"));
    $("pxSlide").setAttribute(
      "aria-valuetext",
      a +
        " " +
        $("pxSlide").value +
        "% · " +
        b +
        " " +
        (100 - $("pxSlide").value) +
        "%",
    );
    if (pair)
      canvas.setAttribute(
        "aria-label",
        t(
          "a11y",
          a,
          b,
          number(pair.changed),
          number(pair.w * pair.h),
          pair.peak,
        ),
      );
    else canvas.setAttribute("aria-label", t("canvas"));
  }
  function panel() {
    const show = !!out && mode === "marks";
    txt(
      "pxChip",
      out
        ? t("liveResult") +
            " · " +
            (out.backend === "webgpu+wasm" ? "WebGPU + WASM" : "WASM")
        : pair
          ? t("now")
          : t("figures"),
    );
    $("pxChip").dataset.state = out ? "model" : "read";
    $("pxSlide").disabled = !pair;
    stage.dataset.open = String(!!pair);
    $("pxShow").hidden = !out;
    Array.from($("pxModes").querySelectorAll("[data-mode]")).forEach((el) => {
      yes(el, mode === el.dataset.mode);
      el.disabled = !pair;
    });
    txt("pxZoom", zoom ? t("unzoom") : t("zoom"));
    yes($("pxZoom"), zoom);
    $("pxZoom").disabled = !pair;
    $("pxLegend").hidden = !pair || mode !== "diff";
    $("pxLegend").innerHTML = ["none", "one", "many"]
      .map((k) => `<span><i class="px-${k}"></i>${t(k)}</span>`)
      .join("");
    const issue = $("pxProblem");
    issue.hidden = !!pair;
    issue.querySelector("span").textContent = t(
      photoError ? "noPhoto" : "photoWait",
    );
    $("pxRetry").hidden = !photoError;
    const sz = pair?.w * pair?.h,
      changed = pair?.changed || 0;
    txt(
      "pxPct",
      pair
        ? ((changed / sz) * 100).toLocaleString(locale(), {
            minimumFractionDigits: 1,
            maximumFractionDigits: 1,
          }) + "%"
        : "—",
    );
    txt("pxPeak", pair ? String(pair.peak) : "—");
    $("pxStrip").innerHTML = pair
      ? [
          ["one", changed - pair.strong],
          ["many", pair.strong],
          ["none", sz - changed],
        ]
          .map(
            ([k, n]) =>
              `<i class="px-${k}" style="width:${(100 * n) / sz}%"></i>`,
          )
          .join("")
      : "";
    txt("pxTotal", pair ? t("count", number(changed), number(sz)) : "");
    txt(
      "pxSceneNote",
      !pair
        ? ""
        : show
          ? t("condition")
          : !pair.changed
            ? t("same")
            : mode === "diff"
              ? t("different")
              : t("summary"),
    );
    txt("pxDimensions", pair ? `JPEG · ${pair.w} × ${pair.h}` : "");
    txt(
      "pxCredit",
      pair ? window.cameraClips.find((x) => x.key === scene).credit : "",
    );
    labels();
    view();
    controls();
  }
  let spot = 0;
  function inspect() {
    const visible = out && mode === "marks" && out.review.length;
    $("pxInspect").hidden = !visible;
    if (!visible) {
      for (const c of $("pxCrops").querySelectorAll("canvas"))
        c.getContext("2d").clearRect(0, 0, c.width, c.height);
      return;
    }
    const item = out.review[spot];
    const a = out.review.filter((row) => row.side === 0).length;
    txt("pxSceneNote", t("found", a, out.review.length - a));
    $("pxNav").hidden = out.review.length < 2;
    txt("pxNum", String(spot + 1) + " / " + out.review.length);
    [...$("pxCrops").children].forEach((fig, i) => {
      const name = i ? "B" : "A";
      fig.dataset.hit = String(item.side === i);
      const label =
        item.side === i ? t("only", name) : name + " · " + t("region");
      fig.firstElementChild.textContent = label;
      const c = fig.querySelector("canvas");
      c.setAttribute("aria-label", label);
      detail(c, planes[i], out.overlays[i].layer, item, i);
    });
  }
  $("pxPrev").onclick = () => {
    if (out?.review.length) {
      spot = (spot + out.review.length - 1) % out.review.length;
      inspect();
    }
  };
  $("pxNext").onclick = () => {
    if (out?.review.length) {
      spot = (spot + 1) % out.review.length;
      inspect();
    }
  };
  function controls() {
    inspect();
    $("pxJump").hidden = !out;
    $("pxPairJump").hidden = $("pxInspect").hidden;
    const busy = !!run;
    $("pxModel").disabled = $("pxEngine").disabled = busy;
    $("pxGo").hidden = busy;
    $("pxGo").disabled = !pair || blocked;
    $("pxStop").hidden = !busy;
    txt("pxGo", t(out ? "again" : attempt === "trouble" ? "retry" : "start"));
    const box = $("pxInference");
    box.hidden = !out;
    box.innerHTML = out
      ? `<small>${t("result")}</small><div>${out.overlays.map((o, i) => `<div><span>${i ? "B" : "A"} · ${t(i ? "hint" : "normal")}</span><b>${o.count}</b><small>${t("weak", o.weak)}</small></div>`).join("")}</div>`
      : "";
    status();
  }
  function status() {
    const bytes =
      TorsoCore.lengths[model] +
      TorsoCore.engines[engine] +
      (model === "rf" ? 101500 : 0);
    const prompt = blocked
      ? t("noLocal")
      : isLocal
        ? t("offline")
        : t("net", Math.ceil(bytes / 1e6));
    const str = run
      ? ["left", "right"].includes(phase)
        ? t("iter", phase === "left" ? 1 : 2, 2)
        : word(phase || "manifest", desc(model), percent)
      : out
        ? t("note")
        : attempt
          ? t(attempt)
          : prompt;
    txt("pxStatus", str);
    $("pxStatus").dataset.issue = String(attempt === "trouble");
  }
  function cancel(clear = true) {
    run?.abort();
    run = null;
    attempt = "";
    phase = "";
    if (clear) {
      spot = 0;
      out = null;
      if (mode === "marks") mode = "diff";
    }
  }
  function stop() {
    if (!run) return;
    cancel();
    attempt = "end";
    panel();
  }
  async function load() {
    const id = ++active;
    controller?.abort();
    cancel();
    controller = new AbortController();
    photoError = false;
    pair = planes = null;
    mode = "diff";
    zoom = false;
    $("pxSlide").value = "49";
    url();
    panel();
    try {
      book ??= PlumeCore.json("outputs/torso-preview.json", catalog);
      const manifest = await book;
      if (id !== active) return;
      const data = await readPair(manifest, scene, controller.signal);
      if (id !== active) return;
      pair = data;
      planes = [plane(data.left), plane(data.right), plane(data.mark)];
      if (!pair.changed) mode = "split";
    } catch {
      if (id !== active) return;
      photoError = true;
      book = null;
      pair = planes = null;
    }
    panel();
  }
  async function go() {
    if (run || !pair || blocked) return;
    cancel();
    run = new AbortController();
    const token = run;
    panel();
    try {
      const result = await infer(
        pair,
        model,
        engine,
        (name, percentage) => {
          if (run !== token) return;
          phase = name;
          percent = percentage || 0;
          status();
        },
        run.signal,
      );
      if (run !== token) return;
      out = result;
      mode = "marks";
      $("pxSlide").value = "50";
    } catch {
      if (run !== token) return;
      attempt = "trouble";
    }
    run = null;
    panel();
  }
  function translate() {
    host.querySelectorAll("[data-word]").forEach((node) => {
      node.textContent = word(node.dataset.word);
    });
    host.querySelector("h1").textContent = t("heading");
    host.querySelector(".ptHeading p").textContent = t("intro");
    root.querySelectorAll("[data-px]").forEach((node) => {
      node.textContent = t(node.dataset.px);
    });
    choices(
      "pxScene",
      scenes.map((k) => [k, word(k)]),
      scene,
    );
    choices(
      "pxModel",
      ["rf", "fall", "multi"].map((k) => [k, names[k]]),
      model,
    );
    choices(
      "pxEngine",
      [
        ["webgpu", t("fast")],
        ["wasm", t("safe")],
      ],
      engine,
    );
    document.title = t("heading") + " · Aetherion Edge Vision";
    url();
    panel();
    study.render();
  }
  $("pxModel").onchange = (e) => {
    cancel();
    model = e.target.value;
    url();
    panel();
  };
  $("pxEngine").onchange = (e) => {
    cancel();
    engine = e.target.value;
    panel();
  };
  $("pxScene").onchange = (e) => {
    scene = e.target.value;
    load();
  };
  $("pxJump").addEventListener("click", () => {
    if (out) {
      mode = "marks";
      panel();
    }
  });
  $("pxGo").onclick = go;
  $("pxStop").onclick = stop;
  $("pxRetry").onclick = load;
  $("pxSlide").oninput = () => {
    labels();
    view();
  };
  $("pxModes").onclick = (e) => {
    const b = e.target.closest("button");
    if (!b || b.disabled || b.hidden) return;
    if (b.id === "pxZoom") zoom = !zoom;
    else if (b.dataset.mode) mode = b.dataset.mode;
    panel();
  };
  window.addEventListener("visionlanguage", translate);
  document.addEventListener("visibilitychange", () => {
    if (document.hidden) stop();
  });
  window.addEventListener("pagehide", () => {
    active++;
    controller?.abort();
    stop();
  });
  window.addEventListener("pageshow", (e) => {
    if (e.persisted && !pair) load();
  });
  window.addEventListener("popstate", () => {
    const q = new URL(location.href).searchParams;
    if (q.get("study") !== "torso" || q.get("panel") !== "pixels")
      location.reload();
  });
  translate();
  $("camLab").hidden = true;
  host.hidden = false;
  await Promise.all([load(), study.load()]);
  // The browser may have processed the initial fragment before the chart existed.
  if (location.hash === "#pxStudy" && window.scrollY < 2) {
    $("pxStudy").scrollIntoView({ block: "start", behavior: "instant" });
  }
}
