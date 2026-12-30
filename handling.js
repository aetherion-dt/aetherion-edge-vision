import { pathView } from "./handling-path.js";
import { threshold, updateAlerts, displayScore } from "./handling-alerts.js";
import { rankLayout, rankDisplay } from "./handling-rank.js";
import { catalog, translate } from "./handling-cases.mjs";
import { labels, notes } from "./handling-copy.js";
import {
  Playback,
  unpack,
  seconds,
  indexOfFrame,
  phaseAt,
  evidence,
  clamp,
} from "./handling-core.mjs";
import { PointView, chart } from "./handling-view.js";

const $ = (id) => document.getElementById(id);
const put = (id, value) => {
  const el = $(id);
  if (el.textContent !== String(value)) el.textContent = value;
};
const describe = (id, name) => {
  const e = $(id);
  e.setAttribute("aria-label", name);
  e.title = name;
};
const pressed = (btn, value) => btn.setAttribute("aria-pressed", String(value));
const icon = (path) =>
  `<svg viewBox="0 0 24 24" aria-hidden="true"><path d="${path}"/></svg>`;
const expand = icon("M4 9V4h5m6 0h5v5m0 6v5h-5m-6 0H4v-5"),
  contract = icon("M4 9h5V4m6 0v5h5m0 6h-5v5m-6 0v-5H4");
const svgPlay = icon("M7 4v16l12-8Z"),
  svgStop = icon("M8 5v14m8-14v14");
const view = new PointView($("rgb"), $("cloud"), viewText, () => stop());
const memories = new Map();
let lang,
  words,
  t,
  records,
  selected,
  copy,
  source,
  player,
  loadToken,
  playing = false;
let want = 0,
  current = 0,
  drawing = false,
  ready = false,
  lines,
  marks,
  stage = 0;
let animation, baseClock, baseTime;
let bands = { flags: [], marked: [] },
  comparison = null;
const photos = () => selected.family === "stow" || selected.family === "bin";
let bench = false,
  firstFrame = null;
const clips = new Map();

function target() {
  const key = location.hash.slice(1);
  return records.find((r) => r.key === key) || records[0];
}
function neighbours() {
  return records.filter((r) => r.family === selected.family);
}
function following() {
  return records[(records.indexOf(selected) + 1) % records.length];
}
function setCase(r) {
  if (r.key === selected.key) return;
  history.pushState(null, "", "#" + r.key);
  selectCase(r);
}
function updateRoute() {
  const active = target();
  if (active.key !== selected?.key) selectCase(active);
}
function selectCase(r) {
  bench = false;
  firstFrame = null;
  comparison = null;
  clips.clear();
  selected = r;
  memories.set(selected.family, selected.key);
  put("scene", "");
  put("state", "");
  put("evidence", "");
  put("tick", "");
  put("nextStep", "");
  put("valueA", "—");
  put("valueB", "—");
  put("clock", "—");
  put("rawFrame", "");
  put("pointInfo", "");
  $("chart")
    .getContext("2d")
    .clearRect(0, 0, $("chart").width, $("chart").height);
  load();
  paintText();
}
function updateLanguage() {
  const locale = document.documentElement.lang;
  if (locale === lang) return;
  lang = locale;
  t = translate(lang);
  words = labels(lang);
  records = catalog(lang);
  for (const id of [
    "steps",
    "action",
    "retry",
    "related",
    "labs",
    "research",
    "sourceLink",
    "methodTitle",
    "limitsTitle",
    "signalTitle",
  ])
    put(id, words[id]);
  for (const id of [
    "case",
    "families",
    "nextCase",
    "prev",
    "next",
    "speed",
    "seek",
    "in",
    "out",
    "home",
    "clock",
  ])
    describe(id, words[id]);
  $("related").href = "industry.html?lang=" + lang + "#pick";
  $("labs").href =
    "https://labs.atrn.ai/" + (lang === "en" ? "" : lang + "/") + "vision/";
  const families = [...new Set(records.map((r) => r.family))];
  $("families").replaceChildren(
    ...families.map((family) => {
      const b = document.createElement("button");
      b.textContent = words[family];
      b.dataset.family = family;
      b.onclick = () =>
        setCase(
          records.find((r) => r.key === memories.get(family)) ||
            records.find((r) => r.family === family),
        );
      return b;
    }),
  );
  if (!selected) {
    selectCase(target());
    return;
  }
  selected = records.find((r) => r.key === selected.key);
  paintText();
  if (ready) {
    renderResult();
    viewText();
    playText();
  } else put("loading", $("retry").hidden ? words.loading : words.failed);
}
function paintText() {
  const r = selected;
  copy = notes(lang, r.family);
  document.title = r.question + " · Aetherion Edge Vision";
  put("headline", r.question);
  put("deck", r.guide);
  for (const b of $("families").children)
    pressed(b, b.dataset.family === r.family);
  const all = neighbours();
  $("case").replaceChildren(
    ...all.map((v, i) => new Option(i + 1 + ". " + v.title, v.key)),
  );
  $("case").value = r.key;
  put("counter", all.indexOf(r) + 1 + " / " + all.length);
  put(
    "sourceFlag",
    copy.origin +
      " · " +
      (photos()
        ? words.still
        : r.family === "parcel"
          ? words.record
          : words.recorded),
  );
  $("jumps").replaceChildren(
    ...r.chapters.map((c, i) => {
      const b = document.createElement("button");
      b.textContent = c.tab;
      b.title = c.head;
      b.dataset.index = i;
      b.onclick = () => {
        jump(i);
        keepPicturesInView();
      };
      b.disabled = !ready;
      return b;
    }),
  );
  put("nameA", copy.a || "");
  put("nameB", copy.b || "");
  put("how", copy.how);
  put("quality", copy.quality);
  put("caveat", copy.caveat);
  put("author", words.guide);
  const link = document.createElement("a");
  link.href = copy.url;
  link.textContent = copy.origin + " ↗";
  $("origin").replaceChildren(link);
  if (ready) renderSource();
  const stow = r.family === "stow";
  rankLayout(lang, stow);
  $("timeline").hidden = photos();
  $("instant").hidden = r.family !== "assembly";
  put("pairTitle", t("손목 영상 비교|Wrist frames|手首映像の比較"));
  $("telemetry").hidden = r.family !== "shelf";
  const rgbOnly = r.family === "parcel";
  $("pictures").dataset.mode = stow
    ? "rank"
    : rgbOnly
      ? "flow"
      : r.family === "bin"
        ? "path"
        : "depth";
  $("motionKeys").hidden = !rgbOnly;
  $("spin").hidden = rgbOnly;
  $("motionKeys").replaceChildren(
    ...["A", "B"].map((letter) => {
      const span = document.createElement("span");
      span.textContent = letter;
      return span;
    }),
  );
  $("cloud").tabIndex = rgbOnly || stow ? -1 : 0;
  for (const id of ["in", "out", "home"]) $(id).hidden = stow;
  $("cloud").setAttribute(
    "aria-label",
    stow ? copy.fixed : rgbOnly ? words.flow : words.viewLabel,
  );
  $("rgb").setAttribute("aria-label", r.title);
  viewText();
  playText();
}
function renderSource() {
  bands = updateAlerts(source, lang);
  pathView(source, lang);
  const name =
    source.source === "REBOOT"
      ? [
          source.part === "bar" ? t("막대|Bar|角棒") : t("원통|Cylinder|円柱"),
          source.episode,
        ].join(" · ")
      : source.source === "ARMBench"
        ? source.pick
        : source.trial;
  const marks = source.onset?.length
    ? " · " + words.sourceOnset + " " + source.onset.join(", ")
    : source.spans?.length
      ? " · " +
        words.sourceEvent +
        " " +
        source.spans.map(([a, b]) => a + "–" + b).join(", ")
      : "";
  const a = $("origin").firstElementChild;
  const credits = $("terms");
  const src = source.source;
  credits.href =
    "https://github.com/aetherion-dt/aetherion-edge-vision/blob/main/media/SOURCES" +
    (lang === "en" ? "" : "." + lang) +
    ".md";
  const creators =
    src === "REBOOT"
      ? "Ofori-Ampofo, Ebrahimi Kahou & Thekinen"
      : src === "HSR"
        ? "Thoduka, Gall & Plöger"
        : "Amazon";
  credits.textContent =
    creators +
    " · " +
    t("원본과 이용 조건|Sources and terms|出典と利用条件") +
    " ↗";

  $("origin").replaceChildren(a, document.createTextNode(" · " + name + marks));
}
function focusText() {
  const focus = $("pictures").dataset.focus;
  for (const [id, name, view] of [
    ["full1", "film", "rgb"],
    ["full2", "model", "cloud"],
  ]) {
    const active = focus === view;
    const b = $(id);
    if (b.dataset.large !== String(active)) {
      b.innerHTML = active ? contract : expand;
      pressed(b, active);
      b.dataset.large = active;
    }
    describe(id, active ? words.restore : words[name]);
  }
}
function viewText() {
  const { mode, sampleIndex, observation: obs } = view;
  const overview = bench || view.overview;
  const flow = selected.family === "parcel";
  const rank = selected.family === "stow";
  $("colour").disabled = rank || !ready;
  if (rank) {
    put("lens", copy.lens);
    put("colour", copy.fixed);
    describe("lens", copy.lens);
    describe("colour", copy.fixed);
    $("lens").disabled = true;
    $("overlay").hidden = true;
    $("scaleNear").hidden = $("scaleFar").hidden = true;
    $("pictures")
      .querySelectorAll("canvas")
      .forEach((c) => (c.style.cursor = "default"));
    focusText();
    return;
  }
  $("pictures")
    .querySelectorAll("canvas")
    .forEach((c) => c.style.removeProperty("cursor"));
  put("lens", overview ? copy.second : copy.lens);
  describe("lens", !copy.second || overview ? copy.lens : copy.second);
  put(
    "colour",
    flow
      ? mode === 0
        ? words.flow
        : words.bright
      : [words.depth, words.colour, words.flat][mode],
  );
  describe(
    "colour",
    flow
      ? mode === 0
        ? words.bright
        : words.flow
      : [words.colour, words.flat, words.depth][mode],
  );
  pressed($("overlay"), view.overlay);
  put("overlay", copy.toggle || "");
  $("overlay").hidden = overview || !copy.toggle;
  put(
    "keyA",
    flow
      ? words.flow
      : selected.family === "bin"
        ? t("눌러서 깊이 확인|Tap for depth|押して奥行きを確認")
        : words.inspect,
  );
  if (bench) put("nameA", t("손목 카메라 점수|Wrist score|手首画像のスコア"));
  else put("nameA", copy.a || "");
  put("keyB", mode === 2 ? words.near : words.rotate);
  for (const id of ["home", "out", "in"]) $(id).disabled = !ready || mode === 2;
  $("lens").disabled = !ready || !copy.second;
  focusText();
  if (!obs) return;
  $("scaleNear").hidden = $("scaleFar").hidden = flow || mode === 1;
  put("scaleNear", words.nearOnly);
  put("scaleFar", words.farOnly);
  if (flow)
    put(
      "pointInfo",
      obs.index
        ? "A " + obs.row.tracks[0].length + " · B " + obs.row.tracks[1].length
        : "",
    );
  else if (sampleIndex >= 0) {
    const z = obs.grid[sampleIndex];
    put("pointInfo", z ? words.probe + " " + z : words.blank);
  } else
    put(
      "pointInfo",
      !obs.coverage
        ? words.blank
        : words.cover + " " + Math.round(obs.coverage) + "%",
    );
}
function lock(locked) {
  for (const id of [
    "play",
    "prev",
    "next",
    "seek",
    "speed",
    "colour",
    "overlay",
    "full1",
    "full2",
    "advance",
    "in",
    "out",
    "home",
    "lens",
    "instantFirst",
    "instantLater",
  ])
    $(id).disabled = locked;
  for (const b of $("jumps").children) b.disabled = locked;
  $("workbench").setAttribute("aria-busy", String(locked));
}
function resetFocus(face) {
  if (face && $("pictures").dataset.focus !== face)
    $("pictures").dataset.focus = face;
  else delete $("pictures").dataset.focus;
  focusText();
}
function redraw() {
  if (!ready || photos()) return;
  const theme = getComputedStyle(document.documentElement),
    get = (name) => theme.getPropertyValue("--" + name).trim();
  chart(
    $("chart"),
    lines,
    current,
    marks,
    {
      0: get("focus"),
      1: get("alt"),
      c: get("amber"),
      grid: get("plot"),
      ink: get("ink"),
    },
    bands.flags,
    bands.marked,
  );
}
function displayTime(sec) {
  const tenths = Math.round(sec * 10);
  return (
    Math.floor(tenths / 600) +
    ":" +
    String(Math.floor(tenths / 10) % 60).padStart(2, "0") +
    "." +
    (tenths % 10)
  );
}
function updateComparison(data, i) {
  const f = data.frames[i].f;
  if (!comparison || !comparison.includes(f)) {
    const now = selected.chapters[stage].at;
    comparison = [now, now + Math.round(data.hz * 0.4)];
  }
  const row1 = data.frames[indexOfFrame(data, comparison[0])],
    row2 = data.frames[indexOfFrame(data, comparison[1])];
  for (const [id, r, caption] of [
    ["instantFirst", row1, t("기준 장면|Reference|基準")],
    ["instantLater", row2, t("0.4초 뒤|0.4 s later|0.4秒後")],
  ]) {
    const n = Math.round(r.score * 100);
    put(id, caption + " · " + t(`${n}점|${n}/100|${n}点`));
    describe(
      id,
      caption + " · " + words.frame + " " + r.f + " · " + n + "/100",
    );
    pressed($(id), f === r.f);
    $(id).dataset.target = String(r.f);
  }
}
function renderResult() {
  const data = source,
    i = current,
    last = data.frames.length - 1;
  const row = data.frames[i];
  stage = phaseAt(data, i, selected.chapters);
  for (const b of $("jumps").children)
    pressed(b, Number(b.dataset.index) === stage);
  const chapter = selected.chapters[stage];
  put("scene", chapter.head);
  put("evidence", chapter.why);
  put("nextStep", chapter.action);
  put(
    "advance",
    (stage === 2 ? words.trail : selected.chapters[stage + 1].tab) + "  →",
  );
  if (data.source === "Vulcan") {
    put("rawFrame", chapter.tab);
    put("state", t("선반 사진|Bin photo|棚の写真"));
    put("tick", String(stage + 1) + " / 3");
    $("stateRow").dataset.tone = "normal";
    return;
  }
  if (data.source === "Stow") {
    put("rawFrame", chapter.tab);
    rankDisplay(lang, data, stage);
    return;
  }
  if (data.source === "HSR") {
    displayScore(data, i, lang);
    put(
      "joint",
      t("손가락 관절|Hand joint|ハンドの関節位置") + " " + row.grip.toFixed(2),
    );
    put(
      "force",
      t("손목에 가해진 힘의 변화|Force change|手首の力の変化") +
        " " +
        row.wrist.toFixed(2),
    );
    const inside = data.spans.some(([a, b]) => row.f >= a && row.f <= b);
    put(
      "sourceState",
      inside
        ? t("원본 · 이상 구간|Source · incident|元記録・異常区間")
        : data.spans.length
          ? t("원본 · 표시 없음|Source · unmarked|元記録・注釈なし")
          : t("원본 · 정상 작업|Source · normal|元記録・正常例"),
    );
    $("sourceState").dataset.marked = String(inside);
    const tip = t(
      "장비가 기록한 상대값입니다. 힘의 변화는 다섯 프레임 전과 비교합니다.|Recorded values in source units. Force change uses a five-frame lag.|記録時の値です。力の変化は5コマ前との比較です。",
    );
    $("telemetry").title = tip;
  }
  const val = evidence(data, i, threshold());
  put("state", words[val.flag === "flow" ? "moving" : val.flag]);
  $("stateRow").dataset.tone = [
    "pending",
    "conflict",
    "empty",
    "few",
    "alert",
    "uncertain",
  ].includes(val.flag)
    ? "warn"
    : "normal";
  put(
    "tick",
    t(`${chapter.at}번 장면 해설|Note for #${chapter.at}|解説 #${chapter.at}`),
  );
  put("rawFrame", words.frame + " " + row.f);
  $("prev").disabled = i === 0;
  $("next").disabled = i === last;
  if (want === i) $("seek").value = i;
  const time =
    displayTime(seconds(data, i)) + " / " + displayTime(seconds(data, last));
  put("clock", data.illustrative ? i + 1 + " / " + data.frames.length : time);
  if (data.illustrative)
    describe("clock", t("재생한 장면 수|Frames in excerpt|再生中のコマ番号"));
  else if ($("clock").title !== words.clock) describe("clock", words.clock);
  $("seek").setAttribute(
    "aria-valuetext",
    words.frame + " " + row.f + " · " + chapter.tab,
  );
  const a = val.a,
    b = val.b;
  const pct = (q) => (q == null ? "—" : q.toFixed(1) + "%");
  if (data.source === "REBOOT") {
    updateComparison(data, i);
    put("valueA", Math.round(a) + " / 100");
    put("valueB", Math.abs(b) < 0.005 ? "0.00" : b.toFixed(2));
  } else {
    put("valueA", pct(a));
    put("valueB", pct(b));
  }
  redraw();
}
function playText() {
  const last = ready && current === source.frames.length - 1;
  const name = playing ? words.pause : last ? words.again : words.play;
  const btn = $("play");
  if (btn.dataset.name !== name) {
    btn.dataset.name = name;
    btn.innerHTML = playing ? svgStop : svgPlay;
    btn.append(document.createTextNode(name));
  }
  btn.setAttribute("aria-label", name);
  $("stateRow").toggleAttribute("data-playing", playing);
}
function stop() {
  playing = false;
  cancelAnimationFrame(animation);
  playText();
}
function restart() {
  baseClock = performance.now();
  baseTime = seconds(source, want);
}
function play() {
  if (!ready || photos()) return;
  if (playing) {
    stop();
    return;
  }
  view.sampleIndex = -1;
  if (current === source.frames.length - 1) request(0);
  playing = true;
  restart();
  playText();
  animation = requestAnimationFrame(tick);
}
function tick(now) {
  if (!ready || !playing) return;
  if (!drawing) {
    const time =
      baseTime + ((now - baseClock) * Number($("speed").value)) / 1000;
    const last = source.frames.length - 1;
    let j = current;
    while (j < last && seconds(source, j + 1) <= time) j++;
    if (j !== current) request(j);
    else if (current === last) {
      stop();
      return;
    }
  }
  animation = requestAnimationFrame(tick);
}
function show(obs) {
  current = obs.index;
  player.displayed = current;
  view.prepare(obs);
  renderResult();
  playText();
}
async function request(i) {
  if (!ready) return;
  want = clamp(i, 0, source.frames.length - 1);
  if (drawing) return;
  const token = loadToken;
  try {
    drawing = true;
    while (token === loadToken) {
      const asked = want;
      const obs = await player.frame(asked);
      if (token !== loadToken) return;
      if (want !== asked) continue;
      show(obs);
      return;
    }
  } catch (e) {
    if (token === loadToken) failure(e);
  } finally {
    if (token === loadToken) drawing = false;
  }
}
function seek(i) {
  stop();
  view.sampleIndex = -1;
  request(i);
}
function keepPicturesInView() {
  const rect = $("pictures").getBoundingClientRect();
  if (rect.top < 0 || rect.bottom > innerHeight)
    $("pictures").scrollIntoView({ block: "start", behavior: "instant" });
}
function jump(stage) {
  if (!ready) return;
  seek(indexOfFrame(source, selected.chapters[stage].at));
}
function failure(e) {
  ready = false;
  stop();
  lock(true);
  $("wait").hidden = false;
  $("retry").hidden = false;
  $("loaded").hidden = true;
  put(
    "loading",
    e.message === "Depth decoder" ? words.unsupported : words.failed,
  );
}
async function readFile(key, signal) {
  const url = "media/handling/" + key + ".bin";
  const response = await fetch(url, { signal });
  if (!response.ok) throw Error("Recording unavailable");
  if (!response.body) return response.arrayBuffer();
  const length = Number(response.headers.get("Content-Length"));
  const bar = $("loaded");
  if (length > 0) bar.max = length;
  const reader = response.body.getReader();
  const chunks = [];
  let total = 0;
  while (true) {
    const { done, value } = await reader.read();
    if (signal.aborted) throw Error("Aborted");
    if (done) break;
    total += value.byteLength;
    if (total > 32000000) {
      await reader.cancel();
      throw Error("Unexpected size");
    }
    chunks.push(value);
    if (length > 0) bar.value = total;
  }
  return new Blob(chunks).arrayBuffer();
}
async function load() {
  const key = selected.key + (bench ? "-bench" : "");
  loadToken?.abort();
  const token = (loadToken = new AbortController());
  ready = false;
  stop();
  drawing = false;
  bands = updateAlerts(null, lang);
  pathView(null, lang);
  current = 0;
  want = 0;
  player?.close();
  player = null;
  view.clear();
  resetFocus();
  lock(true);
  $("wait").hidden = false;
  $("loaded").hidden = false;
  $("loaded").removeAttribute("value");
  $("retry").hidden = true;
  put("loading", words.loading);
  try {
    const file = clips.get(key) || (await readFile(key, token.signal));
    if (loadToken !== token) return;
    source = unpack(file, key);
    clips.set(key, file);
    if (source.shape[2] && !globalThis.DecompressionStream)
      throw Error("Depth decoder");
    const list = source.frames.map((_, i) => evidence(source, i));
    const scaleA =
      source.source === "HSR"
        ? Math.max(
            10,
            Math.ceil(Math.max(...list.map((v) => Math.max(v.a, v.b))) / 10) *
              10,
          )
        : 100;
    const scaleB = source.source === "REBOOT" ? 28 : scaleA;
    lines = [
      list.map((v) => (v.a === null ? null : v.a / scaleA)),
      list.map((v) => (v.b === null ? null : v.b / scaleB)),
    ];
    marks = selected.chapters.map((step) => indexOfFrame(source, step.at));
    player = new Playback(source);
    const initial =
      firstFrame === null
        ? marks[selected.key === "miss" ? 1 : 0]
        : indexOfFrame(source, firstFrame);
    const first = await player.frame(initial);
    if (loadToken !== token) return;
    view.init(source);
    ready = true;
    lock(false);
    $("seek").max = source.frames.length - 1;
    $("wait").hidden = true;
    want = initial;
    renderSource();
    show(first);
  } catch (e) {
    if (loadToken === token) failure(e);
  }
}
for (const id of ["instantFirst", "instantLater"]) {
  $(id).onclick = () => {
    if (!ready || source.source !== "REBOOT") return;
    seek(indexOfFrame(source, Number($(id).dataset.target)));
  };
}
$("sensitivity").onchange = () => {
  if (!ready || source.source !== "HSR") return;
  bands = updateAlerts(source, lang);
  renderResult();
  redraw();
};
$("markJump").onclick = () => {
  if (!ready || source.source !== "HSR" || $("annotated").hidden) return;
  seek(Number($("markJump").dataset.index));
  keepPicturesInView();
};
$("reviewJump").onclick = () => {
  if (!ready || source.source !== "HSR") return;
  seek(Number($("reviewJump").dataset.index));
  keepPicturesInView();
};
$("nextCase").onclick = () => setCase(following());
$("case").onchange = () =>
  setCase(records.find((r) => r.key === $("case").value));
$("fraction").oninput = () => {
  if (ready && source.source === "Stow") rankDisplay(lang, source, stage);
};
$("retry").onclick = () => selectCase(selected);
$("colour").onclick = () => {
  view.mode = (view.mode + 1) % (source.shape[2] ? 3 : 2);
  view.draw();
};
$("lens").onclick = () => {
  if (selected.family === "assembly") {
    const which = $("pictures").dataset.focus;
    firstFrame = source.frames[current].f;
    bench = !bench;
    load();
    if (which) resetFocus(which);
  } else {
    view.overview = !view.overview;
    view.draw();
  }
};
$("overlay").onclick = () => {
  view.overlay = !view.overlay;
  view.draw();
};
$("in").onclick = () => view.zoom(0.82);
$("out").onclick = () => view.zoom(1 / 0.82);
$("home").onclick = () => view.home();
$("full1").onclick = () => resetFocus("rgb");
$("full2").onclick = () => resetFocus("cloud");
$("play").onclick = play;
$("prev").onclick = () => seek(want - 1);
$("next").onclick = () => seek(want + 1);
$("speed").onchange = restart;
$("seek").oninput = (e) => seek(Number(e.target.value));
$("advance").onclick = () => {
  if (stage < 2) {
    jump(stage + 1);
    keepPicturesInView();
  } else {
    setCase(following());
    if ($("headline").getBoundingClientRect().top < 0)
      $("browse").scrollIntoView({ block: "start", behavior: "instant" });
  }
};
$("sourceLink").onclick = (e) => {
  e.preventDefault();
  $("method").open = true;
  $("methodTitle").focus({ preventScroll: true });
  $("method").scrollIntoView({ block: "nearest" });
};
window.addEventListener("hashchange", updateRoute);
window.addEventListener("popstate", updateRoute);
addEventListener("visionlanguage", updateLanguage);
addEventListener("keydown", (e) => {
  if (e.key === "Escape" && $("pictures").dataset.focus) resetFocus();
  if (
    e.altKey ||
    e.ctrlKey ||
    e.metaKey ||
    e.target.closest?.("button,input,select,summary,canvas,a,#demo-menu")
  )
    return;
  if (!ready) return;
  if (e.code === "Space" && !photos()) {
    e.preventDefault();
    play();
  }
  if (e.key === "ArrowLeft" || e.key === "ArrowRight") {
    e.preventDefault();
    seek(want + (e.key === "ArrowLeft" ? -1 : 1));
  }
});
document.addEventListener("visibilitychange", () => {
  if (document.hidden) stop();
});
new ResizeObserver(redraw).observe($("plot"));
new MutationObserver(redraw).observe(document.documentElement, {
  attributes: true,
  attributeFilter: ["class"],
});
updateLanguage();
