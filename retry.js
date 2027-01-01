import { Playback, clamp } from "./handling-core.mjs";
import {
  readPair,
  count,
  start,
  step,
  hz,
  presets,
  series,
  signedOffset,
  phase,
  relative,
  sensitivity,
  cursor,
  address,
  depthPixel,
} from "./retry-core.mjs";
import { PointView } from "./handling-view.js";
import { bindOrbit } from "./industry-range.mjs";
import { labels } from "./retry-copy.js";

const $ = (id) => document.getElementById(id);
const put = (id, text) => {
  const el = $(id);
  if (el.textContent !== text) el.textContent = text;
};
const lang = () => document.documentElement.lang.split("-")[0];
const t = (k) => labels[k].split("|")[{ ko: 0, en: 1, ja: 2 }[lang()] ?? 1];
const press = (el, isActive) =>
  el.setAttribute("aria-pressed", String(isActive));
const color = (key) =>
  getComputedStyle(document.documentElement).getPropertyValue("--" + key);
const rows = [0, 1],
  moments = Array.from($("moments").children),
  modes = Array.from($("modes").children);
const warm = "#ffcc72",
  cool = "#7dfce2";
let { view, i } = cursor(location.href);
let readers,
  source,
  frames,
  clouds,
  loading = false,
  playing = false,
  showMarkers = true,
  heat = true,
  failed = false,
  token = 0,
  cycle = 0,
  requested = i;
let probe = null, focus=null;
const homePose = () => ({ yaw: -0.24, pitch: 0.16, x: 0, y: 0, dist: 1.16 });
let pose = homePose();

function wording() {
  for (const el of document.querySelectorAll("[data-msg]"))
    el.textContent = t(el.dataset.msg);
  for (const id of [
    "left",
    "right",
    "near",
    "far",
    "back",
    "next",
    "rewind",
    "speed",
    "timebar",
  ]) {
    const text = t(id === "timebar" ? "time" : id);
    $(id).title = text;
    $(id).setAttribute("aria-label", text);
  }
  $("modes").setAttribute("aria-label", t("wrist") + " / " + t("depth"));
  $("message").textContent = t(failed ? "error" : "loading");
  $("moreCases").href = $("moreMobile").href = "handling.html?lang=" + lang() + "#bar";
  document.title = t("title") + " · Aetherion Edge Vision";
  $("creditNote")?.remove();
  const name = document.createElement("p");
  name.id = "creditNote";
  name.textContent =
    "REBOOT · Nana Yaw Owusu Ofori-Ampofo, Samira Ebrahimi Kahou, Joseph Thekinen (2026).";
  $("method").querySelector("nav").before(name);
  if (source) {
    put(
      "variation",
      t("variation") +
        " " +
        series(source, start)
          .map(
            (row, k) =>
              t(k ? "second" : "first") +
              " " +
              sensitivity(row)
                .map((v) => v.toFixed(1))
                .join("–") +
              " px",
          )
          .join(" · "),
    );
  }
  if (frames) draw();
}

function overlay(g, edges) {
  const [left, right, x1, x2] = edges,
    center = (left + right) / 2,
    plug = (x1 + x2) / 2;
  g.save();
  g.lineCap = "round";
  g.lineJoin = "round";
  g.shadowColor = "#031b31";
  g.shadowBlur = 5;
  function line(color, x, y, end, ey, dotted = false) {
    g.beginPath();
    g.moveTo(x, y);
    g.lineTo(end, ey);
    g.setLineDash(dotted ? [6, 8] : []);
    g.strokeStyle = "#081b22";
    g.lineWidth = 7;
    g.stroke();
    g.strokeStyle = color;
    g.lineWidth = 4;
    g.stroke();
  }
  function point(x, y, color) {
    g.beginPath();
    g.arc(x, y, 8, 0, Math.PI * 2);
    g.strokeStyle = "#071d29";
    g.lineWidth = 5;
    g.stroke();
    g.fillStyle = color;
    g.fill();
  }
  // Mark only the row inspected in the source, without moving either tip.
  line(cool, left, 300, right, 300);
  for (const x of [left, right]) line(cool, x, 291, x, 309);
  line(warm, x1, 300, x2, 300);
  line(warm, plug, 283, plug, 216, true);
  line(cool, center, 318, center, 383, true);
  if (Math.abs(plug - center) > 42) {
    line(
      "#fff",
      Math.min(plug, center) + 12,
      300,
      Math.max(plug, center) - 12,
      300,
      true,
    );
  }
  point(center, 318, cool);
  point(plug, 282, warm);
  g.restore();
}

function redrawCameras() {
  if (!frames) return;
  for (const k of rows) {
    const f = frames[k];
    const desk = view === "bench";
    if (view === "depth") {
      const a = clouds[k];
      a.pose = pose;
      a.mode = heat ? 0 : 1;
      if (f !== a.observation) a.prepare(f);
      else a.draw();
      if (probe?.side === k) {
        const [u, v] = depthPixel(probe.cell) || [];
        if (u !== undefined) {
          const g = a.left;
          g.beginPath();
          g.arc(u, v, 18, 0, 2 * Math.PI);
          g.lineWidth = 12;
          g.strokeStyle = "#102334";
          g.stroke();
          g.lineWidth = 7;
          g.strokeStyle = cool;
          g.stroke();
          const p = a.idBuf.indexOf(probe.cell);
          if (p !== -1) {
            const c = a.right;
            c.beginPath();
            c.arc(p % 640, Math.floor(p / 640), 13, 0, Math.PI * 2);
            c.lineWidth = 8;
            c.strokeStyle = "#112139";
            c.stroke();
            c.lineWidth = 4;
            c.strokeStyle = "#fff";
            c.stroke();
          }
        }
      }
    } else {
      const g = $("rgb" + k).getContext("2d");
      g.drawImage(desk ? f.overview : f.rgb, 0, 0, 640, 480);
      if (!desk && showMarkers && f.row.edges) overlay(g, f.row.edges);
    }
  }
}

function trace() {
  if (!source || !frames) return;
  const canvas = $("chart"),
    dpr = Math.min(devicePixelRatio || 1, 2),
    w = canvas.clientWidth,
    h = canvas.clientHeight;
  if (!w || !h) return;
  const size = Math.ceil(w * dpr),
    height = Math.ceil(h * dpr);
  if (size !== canvas.width || height !== canvas.height) {
    canvas.width = size;
    canvas.height = height;
  }
  const g = canvas.getContext("2d"),
    x = (j) => 3 + ((w - 6) * j) / (count - 1),
    y = (signal) => h - 6 - ((h - 11) * (signal + 0.1)) / 23;
  g.setTransform(size / w, 0, 0, height / h, 0, 0);
  g.clearRect(0, 0, w, h);
  g.beginPath();
  g.fillStyle = color("tinted");
  g.fillRect(x(start - 12), 0, x(start + 3) - x(start - 12), h);
  g.strokeStyle = color("grid");
  g.lineWidth = 1;
  for (const value of [0, 10, 20]) {
    g.beginPath();
    g.moveTo(0, y(value));
    g.lineTo(w, y(value));
    g.stroke();
  }
  g.beginPath();
  g.setLineDash([3, 4]);
  g.strokeStyle = color("muted");
  g.moveTo(x(start), 0);
  g.lineTo(x(start), h);
  g.stroke();
  g.setLineDash([]);
  const colors = [color("warm"), color("fg")];
  for (const k of rows) {
    g.strokeStyle = colors[k];
    g.lineWidth = k ? 2.1 : 2.5;
    g.beginPath();
    g.setLineDash(k ? [] : [5, 3]);
    source.frames
      .slice(k * count, (k + 1) * count)
      .forEach((r, j) => g.lineTo(x(j), y(r.joint)));
    g.stroke();
  }
  g.strokeStyle = color("text");
  g.lineWidth = 1.5;
  g.beginPath();
  g.moveTo(x(i), 0);
  g.lineTo(x(i), h);
  g.stroke();
  for (const k of rows) {
    g.fillStyle = colors[k];
    g.strokeStyle = color("card");
    g.beginPath();
    g.arc(x(i), y(frames[k].row.joint), k ? 3.5 : 5, 0, 2 * Math.PI);
    g.fill();
    g.stroke();
  }
}

function caption() {
  const depth = view === "depth";
  $("pair").dataset.view = view;
  $("orbit").hidden = !depth;
  $("markup").hidden = view === "bench";
  press($("markup"), depth ? heat : showMarkers);
  put("markup", t(depth ? "tone" : "marks"));
  const p = phase(i),
    edgesVisible = frames.every((f) => f.row.edges);
  for (const k of rows) {
    const row = frames[k].row;
    const title = t(k ? "second" : "first");
    const frame = t("frame") + row.f;
    const label=title+" · "+t(focus===k?"pair":"expand");
    $("focus"+k).setAttribute("aria-label",label);
    $("focus"+k).title=label;
    press($("focus"+k),focus===k);
    $("focus"+k).closest("figure").classList.toggle("expanded",focus===k);
    put("frame" + k, frame);
    $("depth" + k).hidden = !depth;
    $("depth" + k).setAttribute(
      "aria-label",
      title + " · " + t("depth") + " · " + t("move"),
    );
    $("rgb" + k).setAttribute(
      "aria-label",
      title + " · " + frame + " · " + t(view === "bench" ? "bench" : "wrist"),
    );
    const stat = $("value" + k);
    if (depth) {
      if (probe?.side === k) {
        const z = frames[k].grid[probe.cell];
        stat.textContent = z ? t("pixel") + " " + z : t("missing");
      } else {
        stat.textContent =
          t("valid") +
          " " +
          ((row.valid / frames[k].grid.length) * 100).toFixed(1) +
          "%";
      }
    } else if (row.edges) {
      const d = signedOffset(row.edges);
      const value = document.createElement("b");
      value.textContent = Math.abs(d).toFixed(1) + " px";
      stat.replaceChildren(
        t(d < 0 ? "leftOf" : d > 0 ? "rightOf" : "center"),
        value,
      );
    } else {
      stat.textContent = t(
        p === 0
          ? "toward"
          : p === 2
            ? k
              ? "nextContact"
              : "firstContact"
            : k
              ? "held"
              : "stay",
      );
    }
    put("joint" + k, title + " " + row.joint.toFixed(2));
  }
  if (depth) {
    put("modeTitle", t("move") + (heat ? " " + t("bar") : ""));
  } else if (view === "bench") {
    put("modeTitle", t("noDepth"));
  } else if (!edgesVisible) {
    put("modeTitle", t("stop"));
  } else if (!showMarkers) {
    put("modeTitle", t("off"));
  } else {
    const list = ["fig", "jaw"].map((key, k) => {
      const label = document.createElement("span");
      label.className = "dot";
      label.style.setProperty("--line", k ? "var(--fg)" : "var(--warm)");
      label.textContent = t(key);
      return label;
    });
    $("modeTitle").replaceChildren(...list);
  }
  modes.forEach((el) => press(el, el.dataset.view === view));
  moments.forEach((el, j) => press(el, i === presets[j]));
  put("hint", t("hint" + p));
  put("reason", t("reason" + p));
  const time = relative(i) + " s";
  put("time", time);
  $("timebar").value = String(i);
  $("timebar").setAttribute("aria-valuetext", t("time") + " " + time);
  $("next").disabled = i === count - 1;
  $("back").disabled = $("rewind").disabled = i === 0;
  setTransport();
}

function draw() {
  redrawCameras();
  caption();
  trace();
}
function persist() {
  const href = address(location.href, i, view);
  if (href !== location.href)
    try {
      history.replaceState(null, "", href);
    } catch {}
}
function setTransport() {
  const key = playing ? "pause" : i === count - 1 ? "replay" : "play";
  put("play", (playing ? "Ⅱ " : i === count - 1 ? "↻ " : "▶ ") + t(key));
}
function stop() {
  cycle++;
  playing = false;
  setTransport();
}
function fail() {
  failed = true;
  stop();
  $("stage").hidden = true;
  $("evidence").hidden = true;
  $("load").hidden = false;
  $("load").querySelector("progress").hidden = true;
  $("again").hidden = false;
  put("message", t("error"));
}

// Decode both panes before updating the shared clock. A slower decode must
// never replace a more recent seek or combine frames from different instants.
async function seek(index, manual = true) {
  if (manual) stop();
  const id = ++token;
  requested = clamp(index, 0, count - 1);
  const target = requested;
  try {
    const pair = await Promise.all(
      readers.map((r, k) => r.frame(target + k * count)),
    );
    if (token !== id || pair.some((f) => !f)) return false;
    pair.forEach((f, k) => (readers[k].displayed = f.index));
    frames = pair;
    i = target;
    probe = null;
    draw();
    if (manual) persist();
    return true;
  } catch (error) {
    if (token === id) {
      console.error(error);
      fail();
    }
    return false;
  }
}
async function play() {
  if (playing) {
    token++;
    requested = i;
    stop();
    persist();
    return;
  }
  const n = ++cycle;
  playing = true;
  setTransport();
  if (i === count - 1) await seek(0, false);
  let due = performance.now();
  while (n === cycle && playing && i < count - 1) {
    due += (1000 * step) / (hz * Number($("speed").value));
    await new Promise((resolve) =>
      setTimeout(resolve, Math.max(0, due - performance.now())),
    );
    if (n !== cycle || !playing || !(await seek(i + 1, false))) return;
    due = Math.max(due, performance.now() - 40);
  }
  if (n === cycle) {
    stop();
    persist();
  }
}
function freeze() {
  if (!playing) return;
  token++;
  requested = i;
  stop();
  persist();
}

function setupDepth() {
  const scale = () => 640 / Math.max(1, $("depth"+(focus??0)).clientWidth);
  const move = {
    rotate(x, y) {
      pose.yaw += x * 0.008;
      pose.pitch = clamp(pose.pitch + y * 0.008, -1.24, 1.24);
      redrawCameras();
    },
    pan(x, y) {
      pose.x = clamp(pose.x + x * scale(), -290, 290);
      pose.y = clamp(pose.y + y * scale(), -210, 210);
      redrawCameras();
    },
    zoom(f) {
      pose.dist = clamp(pose.dist * f, 0.64, 2.55);
      redrawCameras();
    },
    reset() {
      pose = homePose();
      probe = null;
      draw();
    },
  };
  $("home").onclick = move.reset;
  $("left").onclick = () => move.rotate(-38, 0);
  $("right").onclick = () => move.rotate(38, 0);
  $("near").onclick = () => move.zoom(0.82);
  $("far").onclick = () => move.zoom(1 / 0.82);
  const signal = new AbortController().signal;
  clouds = rows.map((k) => {
    const canvas = $("depth" + k),
      render = new PointView(
        $("rgb" + k),
        canvas,
        () => {},
        () => {},
      );
    // One camera for both windows. Use PointView's z buffer without its separate controls.
    let begin;
    canvas.addEventListener("pointerdown", (e) => {
      freeze();
      begin = e.isPrimary && e.button === 0 ? e : null;
    });
    canvas.addEventListener("pointermove", (e) => {
      if (
        begin &&
        Math.hypot(begin.clientX - e.clientX, begin.clientY - e.clientY) > 5
      )
        begin = null;
    });
    canvas.addEventListener("pointercancel", () => (begin = null));
    canvas.addEventListener("pointerup", (e) => {
      if (!begin || e.pointerId !== begin.pointerId) return;
      begin = null;
      const r = canvas.getBoundingClientRect();
      const u = Math.floor(((e.clientX - r.x) * 640) / r.width),
        v = Math.floor(((e.clientY - r.y) * 480) / r.height);
      if (u < 0 || v < 0 || u >= 640 || v >= 480) return;
      const cell = render.idBuf[v * 640 + u];
      probe =
        probe?.side === k && probe.cell === cell ? null : { side: k, cell };
      draw();
    });
    bindOrbit(canvas, signal, move);
    return render;
  });
}
async function load() {
  if (loading) return;
  loading = true;
  failed = false;
  frames = null;
  readers?.forEach((x) => x.close());
  readers = null;
  $("load").querySelector("progress").hidden = false;
  $("again").hidden = true;
  put("message", t("loading"));
  try {
    const response = await fetch("media/industry/usb-pair.bin");
    if (!response.ok) throw Error("Cannot load recording");
    source = readPair(await response.arrayBuffer());
    readers = rows.map(() => new Playback(source));
    clouds.forEach((x) => {
      x.data = source;
      x.observation = null;
    });
    if (await seek(i)) {
      $("load").hidden = true;
      $("stage").hidden = false;
      $("evidence").hidden = false;
      wording();
    }
  } catch (error) {
    console.error(error);
    fail();
  } finally {
    loading = false;
  }
}

function setFocus(k) {
  focus=k;
  $("windows").classList.toggle("enlarged",k!==null);
  if(frames)draw();
}
rows.forEach(k=>$("focus"+k).onclick=()=>setFocus(focus===k?null:k));
window.addEventListener("keydown",e=>{
 if(e.key==="Escape" && focus!==null)setFocus(null);
});
$("play").onclick = play;
$("back").onclick = () => seek(requested - 1);
$("next").onclick = () => seek(requested + 1);
$("rewind").onclick = () => seek(0);
$("timebar").oninput = (e) => seek(Number(e.target.value));
moments.forEach((el, j) => (el.onclick = () => seek(presets[j])));
modes.forEach(
  (el) =>
    (el.onclick = () => {
      view = el.dataset.view;
      probe = null;
      draw();
      persist();
    }),
);
$("markup").onclick = () => {
  if (view === "depth") heat = !heat;
  else showMarkers = !showMarkers;
  draw();
};
$("again").onclick = load;
window.addEventListener("visionlanguage", wording);
document.addEventListener("visibilitychange", () => {
  if (document.hidden) freeze();
});
window.addEventListener("pagehide", freeze);
new MutationObserver(trace).observe(document.documentElement, {
  attributes: true,
  attributeFilter: ["class"],
});
new ResizeObserver(trace).observe($("chart"));
wording();
setupDepth();
load();
