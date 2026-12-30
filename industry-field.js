// Recorded evidence stays separate from the six-degree-of-freedom model.
// Never join footage, pick labels or fault events by an unrelated timestamp.
const $ = (id) => document.getElementById(id);
const host = $("field");
const lang = () => document.documentElement.lang;
const t = (en, ko, ja) => ({ ko, ja })[lang()] || en;
const seconds = (n) => n.toFixed(1) + t(" s", "초", "秒");
const el = (id, value) => {
  const node = $(id);
  if (node && node.textContent !== value) node.textContent = value;
};
const btn = (id, name, active = false) =>
  `<button id="${id}" aria-pressed="${active}">${name}</button>`;
const load = async (name, signal) => {
  const res = await fetch(name, { signal });
  if (!res.ok) throw Error(name);
  return res.json();
};
let current,
  phase,
  seq = 1,
  body = 120,
  margin = 10,
  record,
  clip,
  viewer,
  epoch = 0,
  request,
  raf,
  answer = -1,
  pose,
  recordTime,
  lastDraw = -1;
let collection = 8,
  angle = 2,
  caseNumber = 0,
  frameCB;
const isPick = () => current === "pick",
  isAisle = () => current === "aisle";
const path = "media/industry/";
const still = () => (isPick() ? 1.48 : isAisle() ? 0 : 5.4);
function stop() {
  epoch++;
  request?.abort();
  request = null;
  if (frameCB != null) clip?.cancelVideoFrameCallback?.(frameCB);
  frameCB = null;
  cancelAnimationFrame(raf);
  viewer?.dispose();
  viewer = null;
  if (clip) {
    clip.onloadeddata = clip.onerror = null;
    clip.pause();
    clip.removeAttribute("src");
    clip.load();
    clip = null;
  }
}
function close() {
  stop();
  current = null;
  host.replaceChildren();
}
function open(key) {
  stop();
  current = key;
  phase = 0;
  seq = 1;
  body = 120;
  margin = 10;
  angle = 2;
  collection = 8;
  answer = -1;
  record = null;
  pose = null;
  caseNumber = 0;
  recordTime = still();
  layout();
}
function translate() {
  if (current) {
    if (clip && clip.readyState >= 2) recordTime = clip.currentTime;
    layout();
  }
}
export const field = { open, translate, close };

function brief() {
  if (isPick())
    return [
      t(
        "The robot moved a package. Can we deduct one item?",
        "로봇이 집은 물건, 재고에서 하나만 빼도 될까요?",
        "荷物を移したら、在庫を1点減らしていい？",
      ),
      t(
        "Follow the red package. Another red item crosses nearby. Can a single view confirm quantity?",
        "빨간 포장을 따라가 보세요. 옆에도 같은 색이 보입니다. 이 각도에서 몇 개인지 알 수 있을까요?",
        "赤い荷物の近くを、別の赤い荷物が通ります。1方向の映像で個数まで分かるでしょうか。",
      ),
      t("Compare views", "다른 각도 보기", "別角度で確認"),
      t("Inventory", "재고 처리", "在庫判断"),
    ];
  if (isAisle())
    return [
      t(
        "The aisle looks open. Should we send the robot?",
        "비어 보이는 통로에 로봇을 보내도 될까요?",
        "空いて見える通路にロボットを進める？",
      ),
      t(
        "Follow the measured edges. A protruding object on just one side can rule out a straight path.",
        "통로 양쪽을 살펴보세요. 한쪽에서 튀어나온 팔레트 하나가 로봇의 앞길을 막을 수 있습니다.",
        "床だけでなく左右の端も確認。片側のパレットだけで直進経路をふさぐことがあります。",
      ),
      t("Check clearance", "여유 폭 확인", "余裕を確認"),
      t("Routing", "배차 판단", "配車判断"),
    ];
  return [
    t(
      "The sorting robot paused. Call maintenance now?",
      "분류 로봇이 잠시 멈췄습니다. 정비팀을 부를까요?",
      "仕分けロボットが止まりました。保守を呼ぶ？",
    ),
    t(
      "Watch the red joint. Scrub past the pause to see whether motion returns.",
      "빨간 관절 덮개를 따라가 보세요. 잠시 뒤 다시 움직이나요?",
      "赤い関節を追跡し、停止後に動きが戻るか確かめます。",
    ),
    t("Check signals", "설비 기록 보기", "設備記録"),
    t("Dispatch", "출동 판단", "出動判断"),
  ];
}
function go(step) {
  if (clip) recordTime = clip.currentTime;
  phase = step;
  answer = -1;
  layout();
  if ($("steps").getBoundingClientRect().top < 0)
    $("steps").scrollIntoView({ block: "start", behavior: "instant" });
}
function sources() {
  const license = (id) =>
    `<a href="https://creativecommons.org/licenses/${id}/4.0/">CC ${id.toUpperCase()} 4.0</a>`;
  return isPick()
    ? `<a href="https://huggingface.co/datasets/amazon/armbench-defect-video">ARMBench · Amazon Robotics</a> · <a href="https://huggingface.co/datasets/amazon/armbench-defect-image">13 × 4</a> · ${license("by")}`
    : isAisle()
      ? `<a href="https://doi.org/10.5281/zenodo.21296275">MPLog · Pang et al.</a> · ${license("by-sa")}`
      : `<a href="https://commons.wikimedia.org/wiki/File:Fanuc_robot_sorting_in_BRS2_Amazon_fulfilment_centre_in_Swindon.webm">BRS2 · Marc Auledas Noguera</a> · <a href="https://doi.org/10.5281/zenodo.4742256">EnAS · Aalto</a> · ${license("by")}`;
}
function caveat() {
  if (isPick())
    return t(
      "Original warehouse recording. The browser rechecks each candidate against decoded pixels and projects the moving patch onto the model. Height and arm pose are illustrative. The 13 four-view examples are other picks. Their labels come from the dataset.",
      "실제 창고 영상에서 움직임을 따라 물건을 찾고, 재생 중인 화면의 색을 브라우저에서 다시 확인합니다. 3D의 높이와 팔 자세는 추정값입니다. 네 방향 사진 13세트는 다른 작업을 찍은 것으로, 공개된 분류 결과를 사용합니다.",
      "倉庫映像の追跡候補を再生中の画素で再確認します。高さと腕の姿勢は模式的です。4方向の写真13組は別の作業で、公開ラベルを使います。",
    );
  if (isAisle())
    return t(
      "Two real warehouses. Six synchronized camera and LiDAR samples per site at 1 Hz. Near-field blind zones and a 5 cm sensitivity assumption preclude safety decisions.",
      "창고 두 곳에서 카메라와 라이다로 동시에 기록했습니다. 장소마다 1초 간격으로 6장씩 비교합니다. 가까운 곳에 사각지대가 있고 5 cm의 차이를 가정한 실험이므로 안전 판단에 쓰지 마세요.",
      "実倉庫2か所で各6組のカメラ・LiDAR同期記録を1秒間隔で再生します。近距離に死角があり、5 cmの変動を仮定しています。安全判定には使えません。",
    );
  return t(
    "A 15 s excerpt from Swindon with a schematic 3D joint. EnAS signals are from a different conveyor in an Aalto laboratory. They cannot explain this video.",
    "스윈던 물류센터에서 찍은 15초 영상입니다. 3D는 관절의 움직임을 설명하기 위해 재구성했습니다. 설비 신호는 별도 실험 라인의 기록이므로 영상 속 정지 원인을 알 수 없습니다.",
    "スウィンドンの映像15秒と関節位置の模式図です。設備記録はアールト大学の別の実験ラインで、この映像の原因を説明するものではありません。",
  );
}
async function layout() {
  stop();
  const run = epoch;
  request = new AbortController();
  const { signal } = request;
  const [heading, guide, check, decision] = brief();
  const names = [t("Track", "영상 추적", "映像追跡"), check, decision];
  host.dataset.scene = current;
  host.innerHTML = `<div class="brief"><div><h1>${heading}</h1><p>${guide}</p></div>
 <div id="steps">${names.map((n, i) => btn("step" + i, `<i>0${i + 1}</i>${n}`, phase === i)).join("")}</div></div>
 <div id="story"><div class="loading">${t("Loading recording…", "기록 불러오는 중…", "記録を読み込み中…")}</div></div>
 <div class="command"><small id="nextHint"></small><button id="advance" class="major">${phase === 2 ? "↺ " + names[0] : names[phase + 1] + " →"}</button></div>
 <div class="bottomInfo"><details><summary>${t("Data, methods and limits", "원본 자료와 분석 한계", "元データと分析の限界")}</summary>
 <p>${caveat()}</p><p>${sources()} · <a href="https://github.com/aetherion-dt/aetherion-edge-vision/blob/main/media/industry/README.md">${t("Sources and changes", "출처와 가공 내역", "出典と加工内容")} ↗</a></p></details></div>`;
  names.forEach((_, i) => ($("step" + i).onclick = () => go(i)));
  if (isAisle() && !pose) $("step2").disabled = true;
  $("advance").onclick = () => go((phase + 1) % 3);
  el(
    "nextHint",
    phase === 2
      ? t(
          "Try the simulation to change the conditions.",
          "조건 실험에서 설정을 직접 바꿔 보세요.",
          "シミュレーションでは条件を変更できます。",
        )
      : phase === 1
        ? t(
            "Decide what to do with the evidence.",
            "근거를 보고 다음에 할 일을 고르세요.",
            "根拠を確認して対応を選びます。",
          )
        : isPick()
          ? t(
              "Next · See what one camera missed.",
              "다음 단계에서 한 방향으로만 보면 놓치는 물건을 찾아보세요.",
              "次は1台で見落とした品物を確認。",
            )
          : isAisle()
            ? t(
                "Next · Change the robot width.",
                "다음 단계에서 로봇의 폭을 바꿔 보세요.",
                "次は車幅を変えて比較。",
              )
            : t(
                "Next · Check a separate conveyor log.",
                "다음 단계에서 다른 실험 라인의 경보와 작업자 기록을 비교하세요.",
                "次は別の実験ラインの記録で検証。",
              ),
  );
  try {
    if (!record && !isAisle()) {
      const r = await load(
        path + (isPick() ? "pick" : "sort") + ".json",
        signal,
      );
      if (run !== epoch) return;
      record = r;
    }
    if (phase === 2) {
      decide();
      return;
    }
    if (phase === 1 && isPick()) {
      photos();
      return;
    }
    if (phase === 1 && !isAisle()) {
      const logs = await load("research/industry-events.json", signal);
      if (run === epoch) signals(logs);
      return;
    }
    await film(run, signal);
  } catch (e) {
    if (run === epoch) {
      console.error(e);
      unavailable();
    }
  }
}
function unavailable() {
  stop();
  $("story").innerHTML =
    `<div class="fieldCard loading">${t("Recording unavailable. No finding.", "기록을 불러올 수 없어 판단을 보류합니다.", "記録を取得できないため判定を保留します。")} <button id="retry">↻ ${t("Retry", "다시 시도", "再試行")}</button></div>`;
  $("retry").onclick = layout;
}
function rows() {
  return `<div class="fieldCard readout">${[t("Observation", "관측 결과", "検出"), t("Analysis", "해석", "分析"), t("Next action", "다음 조치", "次の対応")].map((txt, i) => `<div id="row${i}"><small>${txt}</small><b id="value${i}"></b><p id="hint${i}"></p></div>`).join("")}</div>`;
}
function report(values, warn = false) {
  $("row1").dataset.warn = warn ? "yes" : "no";
  values.forEach(([v, h], i) => {
    el("value" + i, v);
    el("hint" + i, h);
  });
}
function jumps() {
  if (isPick())
    return [
      [0.35, t("Pickup", "집기", "把持")],
      [1.48, t("Lookalike", "같은 색 물체", "同じ色")],
      [3.95, t("Tray", "이송 결과", "移載結果")],
    ];
  if (isAisle())
    return [
      [0, t("Start", "시작", "開始")],
      [2, t("2 s", "2초", "2秒")],
      [5, t("5 s", "5초", "5秒")],
    ];
  const h = record.hold;
  return [
    [h.start, t("Pause", "움직임 감소", "停止")],
    [h.confirmed, t("Hold", "1초 경과", "継続")],
    [h.recovered, t("Resumed", "이동 재개", "再始動")],
  ];
}
function ruler(n) {
  const tick = (n) => Math.min(1000, Math.max(0, (1000 * n) / clip.duration));
  const bands = isPick()
    ? [[1.23, 1.67]]
    : isAisle()
      ? []
      : [[record.hold.start, record.hold.recovered]];
  const samples = isAisle() ? [] : record.frames;
  const max = Math.max(1, samples.length - 1);
  const points = samples.flatMap(([x, y], i) => {
    if (!i || x === null || samples[i - 1][0] === null) return [];
    const b = samples[i - 1],
      d = Math.min(30, Math.hypot(x - b[0], y - b[1]));
    return ["M" + Math.round((i * 1000) / max) + " 35v-" + Math.round(d)];
  });
  const anchors = jumps()
    .map(
      ([dt]) => `<circle cx="${tick(dt)}" cy="35" r="6" fill="currentColor"/>`,
    )
    .join("");
  $("scale").innerHTML =
    bands
      .map(
        ([a, b]) =>
          `<rect x="${tick(a)}" width="${tick(b) - tick(a)}" height="38" fill="#ec9744" opacity=".25"/>`,
      )
      .join("") +
    `<path d="${points.join(" ")}" stroke="currentColor" opacity=".42" stroke-width="5"/><path stroke="currentColor" stroke-width="3" d="M0 35H1000"/>${anchors}<path id="playhead" d="M0 0v40" stroke="#ed6634" stroke-width="7"/>`;
}

async function film(run, signal) {
  const aisle = isAisle(),
    pick = isPick();
  const type = aisle ? "warehouse-" + seq : pick ? "pick" : "sort";
  const label = aisle
    ? "MPLog · 1 Hz"
    : pick
      ? "ARMBench · 30 fps"
      : "BRS2 · 10 Hz";
  const modelLabel = aisle
    ? t("Measured 3D · LiDAR", "실측 3D · 라이다", "実測3D · LiDAR")
    : t("3D · schematic depth", "3D · 깊이는 예시", "3D · 奥行きは模式図");
  const timeText = t("Clip time", "영상 시간", "映像時間");
  $("story").innerHTML = `<div class="fieldCard">
 <div class="pair">
 <div class="imagePanel cameraPanel"><video muted playsinline preload="auto" aria-label="${label}"></video><canvas id="overlay" aria-hidden="true"></canvas>
 <div class="panelTitle"><i></i>${t("Recorded", "기록 영상", "収録映像")} · ${label}</div>
 <div class="sourceLine" id="trackStatus"></div></div>
 <div class="imagePanel modelPanel"><canvas id="replica" tabindex="0" aria-label="${modelLabel}"></canvas><div class="pin" hidden></div>
 <div class="panelTitle">${modelLabel}</div><div class="sourceLine" id="modelStatus"></div>
 ${aisle ? '<button id="pathPreview" hidden aria-pressed="false"></button>' : ""}
 <div class="nav3"><button id="near"  aria-label="${t("Zoom in", "확대", "拡大")}">＋</button><button id="far" aria-label="${t("Zoom out", "축소", "縮小")}">−</button><button id="resetView">${t("Reset", "초기화", "リセット")}</button></div></div></div>
 <div class="barLine">
 <button id="runClip" class="major">▶ ${t("Play", "재생", "再生")}</button><b class="stamp"><small>${timeText}</small><span id="clock"></span></b>
 <div class="scrubber"><svg id="scale" aria-hidden="true" viewBox="0 0 1000 42" preserveAspectRatio="none"></svg><input id="cursor" type="range" aria-label="${timeText}" min="0" max="1" step=".01" value="0"></div>
 <div class="landmarks">${jumps()
   .map(([at, name], i) => btn("cue" + i, name))
   .join("")}</div></div>
 </div>${
   aisle
     ? `<div class="modeTools">${btn("narrow", t("Rack aisle", "선반 통로", "棚の通路"), seq === 1)}${btn("wide", t("Open floor", "하역 구역", "荷役場"), seq === 5)}
 <label>${t("Body width", "로봇 폭", "車幅")}<input type="range" min="60" max="220" step="10" id="bodyWidth" value="${body}"><b id="bodyLabel">${body} cm</b></label>
 <label>${t("Per side", "좌우 각각", "片側の余裕")}<input id="marginWidth" type="range" min="5" max="40" step="5" value="${margin}"><b id="marginLabel">${margin} cm</b></label></div>`
     : ""
 }
 ${rows()}<div id="bands" class="modeTools"></div>`;
  const movie = (clip = host.querySelector("video"));
  const loaded = new Promise((resolve) => {
    const done = (ok) => {
      signal.removeEventListener("abort", cancel);
      movie.onloadeddata = movie.onerror = null;
      resolve(ok);
    };
    const cancel = () => done(false);
    signal.addEventListener("abort", cancel, { once: true });
    movie.onloadeddata = () => done(true);
    movie.onerror = cancel;
  });
  movie.muted = true;
  movie.src = path + type + ".mp4";
  // Start all requests with this scene. A late video event must not initiate
  // scan downloads in the next page or replace a newer scene.
  const renderer = aisle
    ? import("./industry-cloud.js").then((m) => m.createCloud)
    : import("./industry-follow.js").then((m) => m.follow);
  const scans = aisle
    ? Promise.all([1, 5].map((id) => load(path + "cloud" + id + ".json", signal)))
    : null;
  const [decoded, create, files] = await Promise.all([
    loaded,
    renderer.catch(() => null),
    scans,
  ]);
  if (run !== epoch || signal.aborted) return;
  if (!decoded) throw Error(type);
  movie.onerror = () => {
    if (run === epoch) unavailable();
  };
  const canvas = $("replica"),
    overlay = $("overlay");
  try {
    const next = aisle
      ? create(canvas, overlay, lang(), files)
      : create(canvas, overlay, current, record);
    if (run !== epoch) {
      next.dispose();
      return;
    }
    viewer = next;
  } catch (e) {
    if (run !== epoch) return;
    if (aisle) throw e;
    // Keep tracking available on browsers without a WebGL 2 context.
    overlay.width = pick ? 1280 : 854;
    overlay.height = pick ? 560 : 480;
    canvas.parentElement.innerHTML = `<div class="hiddenCamera">${t("3D needs WebGL 2. Video is still available.", "3D를 보려면 WebGL 2가 필요합니다. 영상은 계속 볼 수 있습니다.", "3DにはWebGL 2が必要です。映像は再生できます。")}</div>`;
  }
  if (viewer) {
    $("near").onclick = () => viewer.zoom(1.2);
    $("far").onclick = () => viewer.zoom(1 / 1.2);
    $("resetView").onclick = () => viewer.reset();
  }
  lastDraw = -1;
  $("cursor").max = movie.duration;
  ruler();
  const measure = aisle ? null : redSupport(movie, pick);
  const drawAt = (time, force = false) => {
    if (run !== epoch) return;
    const fps = aisle ? 1 : record.fps;
    const n = Math.min(
      aisle ? 5 : record.frames.length - 1,
      Math.floor(time * fps + 0.0001),
    );
    if (!force && n === lastDraw && !aisle) return;
    el("clock", seconds(time));
    $("cursor").value = time;
    $("playhead").setAttribute(
      "transform",
      "translate(" + Math.min(996, 4 + (992 * time) / movie.duration) + ",0)",
    );
    if (!force && n === lastDraw) return;
    lastDraw = n;
    if (aisle) cloudRead(n);
    else trackRead(n, movie.seeking ? null : measure(record.frames[n]));
  };
  const playLabel = () =>
    el(
      "runClip",
      movie.paused
        ? (movie.ended ? "↻ " : "▶ ") + t("Play", "재생", "再生")
        : t("Ⅱ Pause", "Ⅱ 일시정지", "Ⅱ 停止"),
    );
  const cancelTick = () => {
    if (frameCB != null) movie.cancelVideoFrameCallback?.(frameCB);
    frameCB = null;
    cancelAnimationFrame(raf);
  };
  const tick = (_, meta) => {
    if (run !== epoch) return;
    if (!movie.seeking) drawAt(meta?.mediaTime ?? movie.currentTime);
    if (!movie.paused) {
      if (movie.requestVideoFrameCallback)
        frameCB = movie.requestVideoFrameCallback(tick);
      else raf = requestAnimationFrame(tick);
    }
  };
  movie.onplay = () => {
    if (run !== epoch) return;
    playLabel();
    cancelTick();
    tick();
  };
  movie.onpause = () => {
    if (run === epoch) {
      playLabel();
      cancelTick();
      drawAt(movie.currentTime, true);
    }
  };
  movie.onseeked = () => drawAt(movie.currentTime, true);
  movie.onended = () => {
    if (run === epoch) {
      playLabel();
      drawAt(movie.duration, true);
    }
  };
  let preview = false;
  const seek = (n) => {
    preview = false;
    movie.pause();
    movie.currentTime = n;
    recordTime = n;
    drawAt(n, true);
  };
  $("cursor").oninput = (e) => seek(+e.target.value);
  $("runClip").onclick = () => {
    if (movie.paused) {
      if (movie.ended || preview) {
        movie.currentTime = 0;
        preview = false;
      }
      movie.play().catch(() => {
        if (run === epoch) playLabel();
      });
    } else movie.pause();
  };
  jumps().forEach(([at], i) => ($("cue" + i).onclick = () => seek(at)));
  if (aisle) {
    $("pathPreview").onclick = () => {
      movie.pause();
      const button = $("pathPreview");
      button.setAttribute(
        "aria-pressed",
        button.getAttribute("aria-pressed") !== "true",
      );
      drawAt(movie.currentTime, true);
    };
    const change = (site) => {
      pose = null;
      seq = site;
      recordTime = site === 1 ? 0 : 5;
      layout();
    };
    $("narrow").onclick = () => change(1);
    $("wide").onclick = () => change(5);
    $("bodyWidth").oninput = (e) => {
      body = +e.target.value;
      el("bodyLabel", body + " cm");
      drawAt(movie.currentTime, true);
    };
    $("marginWidth").oninput = (e) => {
      margin = +e.target.value;
      el("marginLabel", margin + " cm");
      drawAt(movie.currentTime, true);
    };
  }
  seek(Math.min(recordTime, movie.duration));
  preview = phase === 0 && recordTime === still() && seq === 1;
}
function cloudRead(n) {
  const r = viewer.draw({
    preview:
      !$("pathPreview").hidden &&
      $("pathPreview").getAttribute("aria-pressed") === "true",
    warehouse: seq,
    index: n,
    bodyCm: body,
    marginCm: margin,
    lang: lang(),
  });
  const preview = $("pathPreview");
  preview.hidden = r.offsetCm == null;
  if (preview.hidden) preview.setAttribute("aria-pressed", "false");
  if (!preview.hidden)
    el(
      "pathPreview",
      r.preview
        ? t("Original route", "원래 경로", "元の経路")
        : t("Test offset", "경로 조정", "経路調整") +
            " " +
            Math.abs(r.offsetCm) +
            " cm",
    );
  pose = r;
  $("step2").disabled = false;
  el("modelStatus", (r.widthCm ?? "—") + " / " + r.requiredCm + " cm");
  $("modelStatus").dataset.warn = r.state === "fits" ? "no" : "yes";
  el(
    "trackStatus",
    t("Frame ", "프레임 ", "フレーム ") +
      (n + 1) +
      " / 6 · " +
      t("Replay", "기록 재생", "再生"),
  );
  const width = r.widthCm === null ? "—" : r.widthCm + " cm";
  const space = r.requiredCm + " cm";
  const status = {
    fits: t("Fits at sampled points", "측정한 곳은 폭이 충분합니다", "観測点で幅を確保"),
    blocked: t(
      "Straight route obstructed",
      "직진 경로가 막혀 있습니다",
      "直進経路に障害物",
    ),
    uncertain: t("Uncertain boundary", "경계가 불분명합니다", "境界が不確実"),
    unknown: t("Missing returns", "측정값이 부족합니다", "観測不足"),
  }[r.state];
  report(
    [
      [status, r.detail],
      [
        width + " / " + space,
        t(
          "Centred width / required width, including both margins.",
          "중심선을 따라 쓸 수 있는 폭과 양쪽 여유 공간까지 필요한 폭을 비교합니다.",
          "中心線基準の有効幅と、両側の余裕を含む必要幅です。",
        ),
      ],
      [
        r.offsetCm != null
          ? t("Check a lateral shift", "경로 조정 검토", "経路を横にずらす")
          : r.state === "fits"
            ? t("Check the blind spot", "사각지대 확인", "死角を確認")
            : t("Hold dispatch", "배차 보류", "配車保留"),
        r.action,
      ],
    ],
    r.state !== "fits",
  );
  if (r.preview) {
    const smallest = Math.min(
      ...r.bands.flatMap((b) => [b.leftFreeCm, b.rightFreeCm]),
    );
    const change = smallest.toFixed(1) + " → +" + r.minimum.toFixed(1) + " cm";
    el("modelStatus", change);
    $("modelStatus").dataset.warn = "no";
    report([
      [t("Offset preview", "경로 조정안", "経路調整案"), r.action],
      [
        change,
        t(
          "Smallest side margin across the four bands, before and after.",
          "경로를 바꾸면 네 구간 중 가장 좁은 곳에 얼마나 더 여유가 생기는지 보여줍니다.",
          "4区間の最小余裕幅の変化です。",
        ),
      ],
      [
        t("Check the entry", "진입부 확인", "入口を確認"),
        t(
          "The first metre and the turn are outside the scan. Hold dispatch.",
          "입구부터 1 m와 회전 구간은 분석하지 않았습니다. 배차 전에 이곳부터 확인하세요.",
          "手前1 mと旋回範囲は未検証です。確認まで配車は保留です。",
        ),
      ],
    ]);
  }
  if (phase === 1) {
    $("bands").innerHTML =
      `<div class="fieldCard proof" style="width:100%"><h2>${t("Can the whole route fit?", "네 구간 모두 지나갈 수 있을까요?", "全区間で余裕はある？")}</h2>
  <p>${t("Change the body width. Numbers show remaining clearance per side. Negative means a shortfall.", "로봇 폭을 바꿔 보세요. 음수는 그만큼 공간이 부족하다는 뜻입니다.", "車幅を変えると左右の余裕が変わります。負の値は不足です。")}</p>
  <div class="cross">${(r.adjusted || r.bands).map((b) => `<div><small>${b.fromM}–${b.toM} m</small>${[b.leftFreeCm, b.rightFreeCm].map((v, j) => `<b class="${v < 0 ? "bad" : ""}">${j ? t("Right", "우측", "右") : t("Left", "좌측", "左")} ${v === null ? "—" : v.toFixed(1) + " cm"}</b>`).join("")}</div>`).join("")}</div></div>`;
  }
}
// Refine the precomputed candidate with the red centroid in the current
// decoded frame. A missing sample must never reuse a previous location.
function redSupport(video, pick) {
  const side = pick ? 78 : 30,
    unit = pick ? 1280 : 854,
    k = video.videoWidth / unit;
  const surface = document.createElement("canvas");
  surface.width = surface.height = side;
  const ctx = surface.getContext("2d", { willReadFrequently: true });
  return ([x, y]) => {
    if (x === null || video.readyState < 2) return null;
    ctx.drawImage(
      video,
      (x - side / 2) * k,
      (y - side / 2) * k,
      side * k,
      side * k,
      0,
      0,
      side,
      side,
    );
    const rgb = ctx.getImageData(0, 0, side, side).data;
    let sum = 0,
      u = 0,
      v = 0;
    for (let i = 0; i < side * side; i++) {
      const r = rgb[4 * i],
        g = rgb[4 * i + 1],
        b = rgb[4 * i + 2];
      if (
        r < (pick ? 90 : 73) ||
        r - g < 40 ||
        r <= g * 1.5 ||
        r <= b * 1.24 ||
        r - b < 22
      )
        continue;
      sum++;
      u += i % side;
      v += Math.floor(i / side);
    }
    if (sum < (pick ? 40 : 24)) return false;
    return [
      x + Math.round(u / sum - side / 2),
      y + Math.round(v / sum - side / 2),
    ];
  };
}
function trackRead(n, support) {
  const [x, y, , other] = record.frames[n];
  const sec = n / record.fps;
  const missing = x === null || support === false;
  let tag,
    values,
    warning = false;
  const unavailable = t("Tracking gap", "추적 보류", "追跡保留");
  if (isPick()) {
    const clash =
      other && !missing && Math.hypot(other[0] - x, other[1] - y) > 120;
    warning = missing || clash;
    tag = missing ? unavailable : t("Target", "추적 대상", "対象");
    const result =
      sec >= 3.55
        ? t("At the tray", "받침대 도착", "トレーに到達")
        : sec < 0.86
          ? t("At the tote", "출발 상자", "取出し箱")
          : t("In transfer", "이송 중", "移載中");
    values = [
      [
        missing ? unavailable : result,
        missing
          ? t(
              "No stable match. The 3D marker is hidden.",
              "어느 물건인지 구분하기 어려워 3D 표시를 숨겼습니다.",
              "確実な対応がなく3Dの印を消しました。",
            )
          : t(
              "Teal follows the selected red patch from the tote.",
              "청록색으로 표시한 물건이 처음부터 따라온 빨간 포장입니다.",
              "青緑は箱の中から追った赤い包装です。",
            ),
      ],
      [
        clash
          ? t(
              "Two trackers disagree",
              "두 추적 결과가 다릅니다",
              "追跡結果が分岐",
            )
          : t("Quantity unknown", "수량 미확인", "個数不明"),
        clash
          ? t(
              "Largest red patch in orange. Position history points elsewhere.",
              "주황색은 빨간색이 가장 넓게 보이는 곳입니다. 움직임을 따라 찾은 물건과 다릅니다.",
              "橙は最大の赤い領域。移動履歴から追った対象とは異なります。",
            )
          : t(
              "A color track follows motion. It cannot count hidden items.",
              "색이 움직이는 것만 봐서는 몇 개가 겹쳤는지 알 수 없습니다.",
              "色領域の移動だけでは重なった品物の数は分かりません。",
            ),
      ],
      [
        t("Hold the inventory change", "재고 차감 보류", "在庫更新を保留"),
        t(
          "Compare four views of another pick before deciding.",
          "다음 단계에서 다른 작업을 네 방향으로 찍은 사진을 비교하세요.",
          "次の別事例で4方向の写真を照合しましょう。",
        ),
      ],
    ];
  } else {
    const { start, confirmed, recovered } = record.hold;
    const still = sec >= confirmed && sec < recovered,
      back = sec >= recovered;
    warning = missing || still;
    tag = missing
      ? unavailable
      : back
        ? t("Moving again", "이동 재개", "移動再開")
        : still
          ? t("Low motion", "움직임 감소", "低移動")
          : t("Joint", "관절", "関節");
    values = [
      [
        tag,
        t(
          "Tracking the red joint cover at 10 Hz.",
          "빨간 관절 덮개를 초당 10회 추적합니다.",
          "赤い関節カバーを毎秒10回追跡します。",
        ),
      ],
      [
        back ? seconds(recovered) : still ? seconds(confirmed) : seconds(sec),
        back
          ? t(
              "Motion resumed after the hold.",
              "관절이 다시 움직입니다.",
              "再び動いたことを確認しました。",
            )
          : still
            ? t(
                "The image stayed within 5 pixels per axis for a second.",
                "1초 동안 가로·세로 위치 변화가 각각 5픽셀 이내였습니다.",
                "1秒間の縦横の変動が各5ピクセル以内でした。",
              )
            : t(
                "Watch the joint after camera motion compensation.",
                "카메라 흔들림을 보정한 뒤 관절 위치를 비교합니다.",
                "手ぶれを補正した関節位置を確認します。",
              ),
      ],
      [
        back
          ? t("Review the signal log", "설비 신호 대조", "設備記録を確認")
          : t("Wait for corroboration", "추가 근거 확인", "追加の根拠を確認"),
        back
          ? t(
              "No linked fault log. Check a separate test line next.",
              "이 영상과 연결된 고장 기록은 없습니다. 다음 단계에서 다른 실험 라인의 신호를 확인하세요.",
              "対応する故障記録はありません。次に別の実験ラインを確認します。",
            )
          : t(
              "A stationary joint alone cannot prove a line failure.",
              "관절 하나가 멈춰 보여도 전체 라인에 고장이 났다고 볼 수는 없습니다.",
              "関節の停止だけではラインの故障とは断定できません。",
            ),
      ],
    ];
  }
  if (missing && !isPick())
    values = [
      [
        unavailable,
        t(
          "Joint not resolved.",
          "관절 위치를 확인할 수 없습니다.",
          "関節位置を確認できません。",
        ),
      ],
      [
        t("No reading", "측정값 없음", "計測値なし"),
        t(
          "Do not count this as a pause.",
          "추적이 끊긴 시간은 정지 시간으로 세지 않습니다.",
          "欠測は停止時間に含めません。",
        ),
      ],
      [
        t("Review nearby frames", "앞뒤 영상 확인", "前後の映像を確認"),
        t(
          "Look for the joint again.",
          "관절이 다시 보이는지 확인하세요.",
          "関節を再確認してください。",
        ),
      ],
    ];
  const at = support || [x, y];
  el(
    "trackStatus",
    missing
      ? unavailable
      : (support ? t("Pixels", "영상 분석", "画素") + " · " : "") +
          at[0] +
          " × " +
          at[1] +
          " px",
  );
  $("trackStatus").dataset.support = missing
    ? "gap"
    : support
      ? "verified"
      : "seeking";
  const note = missing
    ? unavailable
    : isPick()
      ? warning
        ? t("Competing match", "비슷한 물건 발견", "類似物あり")
        : t("Count unknown", "수량 미확인", "個数不明")
      : tag;
  el("modelStatus", note);
  if ($("modelStatus")) $("modelStatus").dataset.warn = warning ? "yes" : "no";
  if (!viewer) {
    const canvas = $("overlay"),
      ctx = canvas.getContext("2d");
    ctx.clearRect(0, 0, canvas.width, canvas.height);
    if (!missing) {
      const box = (u, v, r, color) => {
        ctx.strokeStyle = color;
        ctx.lineWidth = 5;
        ctx.strokeRect(u - r, v - r, 2 * r, 2 * r);
      };
      box(
        at[0],
        at[1],
        isPick() ? 47 : 17,
        warning && !isPick() ? "#ffc564" : "#54ffda",
      );
      if (isPick() && warning && other) box(other[0], other[1], 42, "#ffb466");
    }
  }
  viewer?.draw(n, {
    color: warning && !isPick() ? "#ffc564" : "#54ffda",
    tag,
    other: t("Largest", "최대 면적", "最大面積"),
    hide: missing,
    support,
  });
  report(values, warning);
}

function photos() {
  const groups = Object.entries(record.groups);
  const [id, cams] = groups[collection];
  const isMulti = (c) => Object.values(c).includes("multi_pick");
  const total = groups.filter(([, c]) => isMulti(c)).length;
  const visible = groups.filter(([, c]) => c[angle] === "multi_pick").length;
  const hit = Object.values(cams).filter((k) => k === "multi_pick").length;
  const labels = {
    multi_pick: t("Multi-pick", "여러 개를 한 번에 집음", "複数把持"),
    nominal: t("Nominal", "정상 표시", "正常"),
    package_defect: t("Package defect", "포장 이상", "包装異常"),
  };
  $("story").innerHTML = `<div class="fieldCard proof">
 <h2>${t("Separate picks · Four views of the same transfer", "다른 작업도 네 방향에서 살펴보세요", "別の把持事例 · 同じ作業を4方向から")}</h2>
 <p>${t("Compare published labels. Select a camera to see how often its label alone would miss a multi-pick.", "사진에 붙은 원본 분류 결과입니다. 카메라를 골라 한 방향에서만 볼 때 여러 개를 함께 집은 장면을 얼마나 놓치는지 확인하세요.", "公開ラベルを比較します。1方向だけで複数把持を何件見落とすか、カメラを選んで確認してください。")}</p>
 <div class="modeTools"><select id="group" aria-label="${t("Pick", "집기 작업", "作業")}">${groups.map(([key], i) => `<option value="${i}" ${i === collection ? "selected" : ""}>${i + 1} / 13 · #${key.slice(-6)}</option>`).join("")}</select>
 ${[1, 2, 3, 4].map((i) => btn("cam" + i, "CAM " + i, angle === i)).join("")}</div>
 <div class="photos">${Object.entries(cams)
   .map(
     ([c, kind]) =>
       `<figure data-multi="${kind === "multi_pick"}"><img src="${path}${id}-${c}.jpg" alt="CAM ${c}" width="612" height="512"><figcaption>${Number(c) === angle ? "● " : ""}${c} · ${labels[kind]}</figcaption></figure>`,
   )
   .join("")}</div></div>${rows()}`;
  $("group").onchange = (e) => {
    collection = +e.target.value;
    photos();
  };
  for (let j = 1; j <= 4; j++)
    $("cam" + j).onclick = () => {
      angle = j;
      photos();
    };
  report(
    [
      [
        "CAM " + angle + " · " + labels[cams[angle]],
        t("Selected camera only", "선택한 카메라", "選択した方向のみ"),
      ],
      [
        hit + " / 4 · " + labels.multi_pick,
        t(
          "Labels differ by view. The number of marks is not the number of items.",
          "해당 표시가 있는 카메라 수입니다. 물건 수를 뜻하지 않습니다.",
          "このラベルがある方向の数です。品物の個数とは異なります。",
        ),
      ],
      [
        hit
          ? t("Separate and rescan", "분리 후 재검사", "分離して再検査")
          : isDamaged(cams)
            ? t("Inspect packaging", "포장 점검", "包装を確認")
            : t("Verify order ID", "주문 번호 대조", "注文番号を照合"),
        t(
          "CAM " +
            angle +
            " alone would miss " +
            (total - visible) +
            " of " +
            total +
            " marked picks.",
          "13건 중 여러 개를 함께 집은 것으로 표시된 " +
            total +
            "건 가운데 이 방향에서는 " +
            (total - visible) +
            "건을 놓칩니다.",
          "複数把持の印がある" +
            total +
            "件中、この方向だけでは" +
            (total - visible) +
            "件を見落とします。",
        ),
      ],
    ],
    hit > 0,
  );
}
function isDamaged(c) {
  return Object.values(c).includes("package_defect");
}
function signals(data) {
  const m = data.metrics,
    c = data.cases[caseNumber],
    duration = c.events.at(-1)[0];
  const names = [
    t("Matched", "경보와 기록 일치", "一致"),
    t("Missed", "놓친 이상 기록", "見逃し"),
    t("Unmatched", "대응 기록 없는 경보", "不一致"),
    t("Reference", "비교용 구간", "比較区間"),
  ];
  const mark = (v, key) =>
    v == null ? "" : `<${key} style="left:${(100 * v) / duration}%"></${key}>`;
  const lane = (i) =>
    `<div class="logRow"><b>C${i}</b><div class="bands">${c.events
      .slice(0, -1)
      .map((e, j) =>
        e[i * 2 - 1]
          ? `<span style="left:${(100 * e[0]) / duration}%;width:${(100 * (c.events[j + 1][0] - e[0])) / duration}%"></span>`
          : "",
      )
      .join("")}${mark(c.alarm, "em")}${mark(c.flag, "i")}</div></div>`;
  $("story").innerHTML =
    `<div class="fieldCard proof"><h2>${t("Separate test line · Six conveyor motors", "별도 실험 라인 · 컨베이어 모터 6대", "別の実験ライン · 搬送モーター6台")}</h2>
 <p>${t("Aalto EnAS. Each bar shows motor ON time. Exceeding the historical 99th percentile triggers a review. These motors are unrelated to the video.", "앞서 본 로봇과 다른 EnAS 실험 라인입니다. 막대는 모터가 켜져 있던 시간입니다. 과거 작동 시간의 99백분위수를 넘으면 검토 경보를 표시합니다.", "アールト大学EnASの記録。棒はモーターの稼働時間で、過去の99パーセンタイルを超えると確認対象です。映像とは別の設備です。")}</p>
 <div class="modeTools">${names.map((name, i) => btn("case" + i, name, i === caseNumber)).join("")}</div><small>${c.date.slice(0, 19)} · ${seconds(duration)}</small>
 <div class="rows">${[1, 2, 3, 4, 5, 6].map(lane).join("")}</div>
 <div class="optionRow"><b style="color:#cb8109">▏${t("Review", "검토 경보", "確認アラート")} ${c.alarm == null ? "—" : seconds(c.alarm)}</b>
 <b style="color:var(--hot)">▏${t("Operator mark", "작업자의 이상 기록", "運転員の異常記録")} ${c.flag == null ? "—" : seconds(c.flag)}</b></div></div>${rows()}`;
  names.forEach(
    (_, i) =>
      ($("case" + i).onclick = () => {
        caseNumber = i;
        signals(data);
      }),
  );
  const precision = (m.precision * 100).toFixed(1) + "%";
  report(
    [
      [
        m.hit + " / " + m.flags,
        t(
          "Evaluable motion-error marks with a prior alarm.",
          "시간을 대조할 수 있는 이동 이상 기록 중 경보가 먼저 나온 건수입니다.",
          "判定可能な移動異常のうち事前に通知できた件数。",
        ),
      ],
      [
        precision,
        t(
          m.hit + " of " + m.alarms + " alarms matched a mark within 30 s.",
          m.alarms +
            "건 중 30초 안에 작업자의 이상 기록과 일치한 경보는 " +
            m.hit +
            "건입니다.",
          m.alarms + "件中30秒以内に異常記録と一致したのは" + m.hit + "件。",
        ),
      ],
      [
        t(
          "Do not dispatch on time alone",
          "출동 전 확인할 것",
          "時間だけで出動しない",
        ),
        t(
          "Check sensors and the same machine’s event history.",
          "같은 설비의 센서와 작업 이력을 먼저 확인하세요.",
          "同じ設備のセンサーと作業記録を確認します。",
        ),
      ],
    ],
    true,
  );
}
function decide() {
  const pick = isPick(),
    aisle = isAisle();
  const sample = pick ? Object.values(record.groups)[collection] : null;
  const multi = pick && Object.values(sample).includes("multi_pick");
  const normal = pick && !multi && !isDamaged(sample);
  const ok = aisle && pose?.state === "fits";
  const recommendation = pick ? (normal ? 0 : 1) : aisle ? (ok ? 0 : 1) : 1;
  const options = pick
    ? [
        t("Match against the order", "주문과 대조 후 처리", "注文と照合"),
        t("Hold for reinspection", "보류하고 다시 검사", "保留して再検査"),
      ]
    : aisle
      ? [
          t("Check the entry first", "입구부터 확인", "入口も確認"),
          t(
            "Hold and inspect another route",
            "배차 보류 후 우회 검토",
            "保留して別経路を確認",
          ),
        ]
      : [
          t("Dispatch immediately", "바로 출동 요청", "すぐ出動依頼"),
          t(
            "Verify signals before dispatch",
            "설비 신호부터 확인",
            "設備信号を先に確認",
          ),
        ];
  const summary = pick
    ? "ARMBench #" +
      Object.keys(record.groups)[collection].slice(-6) +
      " · " +
      t("4 views", "네 방향", "4方向") +
      " · " +
      (multi
        ? t("Multi-pick mark", "중복 표기 있음", "複数把持の印あり")
        : normal
          ? t("No defect label", "이상 표기 없음", "異常の印なし")
          : t("Packaging issue", "포장 이상", "包装異常"))
    : aisle
      ? pose?.detail
      : t(
          "Joint motion returned at 9.2 s. No paired equipment log.",
          "9.2초에 관절이 다시 움직이는 모습이 확인됐습니다. 이 설비의 신호 기록은 없습니다.",
          "9.2秒で関節の動きが戻りました。同一設備の記録はありません。",
        );
  const risk = pick
    ? normal
      ? t(
          "A second inspection adds a queue without a defect flag. Confirm the order details first.",
          "이상 표기가 없는 작업을 다시 검사하면 대기만 늘어날 수 있습니다. 주문 내역부터 확인하세요.",
          "異常の印がない作業を再検査すると待ち時間が増えます。まず注文内容を照合しましょう。",
        )
      : multi
        ? t(
            "Posting a single item now could leave an extra item unaccounted for.",
            "지금 한 개를 차감하면 함께 집힌 다른 물건이 장부에 남을 수 있습니다.",
            "今1点だけ減らすと、一緒につかんだ品が帳簿に残るおそれがあります。",
          )
        : t(
            "A correct item count can still conceal packaging damage.",
            "수량이 맞아도 포장이 손상된 물건을 출고할 수 있습니다.",
            "個数が合っても破損した商品を出荷するおそれがあります。",
          )
    : aisle
      ? ok
        ? t(
            "No measured shortfall here. Check the unobserved entry before taking a detour.",
            "측정한 구간은 폭이 충분합니다. 우회하기 전에 화면에 보이지 않는 입구부터 확인하세요.",
            "計測範囲に幅の不足はありません。迂回の前に入口の死角を確認してください。",
          )
        : t(
            "An entry check alone leaves the route ahead unresolved.",
            "진입부만 확인하면 전방 구간의 위험을 놓칠 수 있습니다.",
            "入口だけの確認では、その先の問題を見落とすおそれがあります。",
          )
      : t(
          "Dispatching now assumes failure even though the joint moved again.",
          "이대로 출동을 요청하면 다시 움직인 로봇을 고장으로 처리할 수 있습니다.",
          "再び動いたロボットを故障扱いして出動を依頼するおそれがあります。",
        );
  const consequence = pick
    ? normal
      ? t(
          "All four views are labelled nominal. Verify the SKU and quantity before posting inventory.",
          "네 방향 모두 정상으로 분류됐습니다. 상품 코드와 주문 수량을 대조한 뒤 차감하세요.",
          "4方向とも正常です。品番と数量を照合してから在庫を更新します。",
        )
      : multi
        ? t(
            "A single deduction may hide a second item. Separate the items, rescan and reconcile inventory.",
            "한 개만 차감하면 실제 재고와 장부가 어긋날 수 있습니다. 물건을 분리하고 다시 스캔해 수량을 맞추세요.",
            "1点だけ引くと帳簿がずれる可能性があります。分離して再読取し、個数を照合します。",
          )
        : t(
            "Check package integrity before posting inventory.",
            "포장이 손상됐는지 확인한 후 재고를 처리하세요.",
            "包装の破損を確認してから在庫を更新します。",
          )
    : aisle
      ? pose?.action
      : t(
          "One visual pause cannot establish a fault. Review matched drive and position signals before escalating.",
          "잠시 멈췄다는 이유만으로 정비팀을 부를 필요는 없습니다. 같은 시각의 구동 명령과 위치 신호를 비교한 뒤 결정하세요.",
          "一時停止だけで故障とすると不要な出動につながります。同時刻の駆動指令と位置信号を確認します。",
        );
  $("story").innerHTML =
    `<div class="fieldCard decision"><small>${t("Decision exercise · no commands sent", "모의 판단 · 실제 장비에 명령을 보내지 않습니다", "判断練習 · 実機への送信なし")}</small>
 <h2>${summary}</h2><div class="optionRow">${options.map((name, i) => btn("answer" + i, name, answer === i)).join("")}</div>
 <div class="answer" id="feedback" data-caution="${answer >= 0 && answer !== recommendation}" role="status">${answer < 0 ? t("Select an action to see its consequences.", "조치를 고르면 결과와 이유가 표시됩니다.", "対応を選んで結果と理由を確認します。") : `<b>${answer === recommendation ? t("Supported by this evidence", "근거에 맞는 선택", "根拠に沿った選択") : t("Reconsider this choice", "다시 살펴볼 점", "再検討する点")}</b><p>${answer === recommendation ? consequence : risk}</p>`}</div>
 <div class="optionRow"><button id="again">↶ ${t("Review evidence", "분석 근거 다시 보기", "根拠を再確認")}</button>
 <button id="trySim">${t("Try a simulated change", "모의 조건 바꿔 보기", "シミュレーションで試す")} →</button></div></div>`;
  options.forEach(
    (_, i) =>
      ($("answer" + i).onclick = () => {
        answer = i;
        decide();
        $("answer" + i).focus({ preventScroll: true });
      }),
  );
  $("again").onclick = () => go(1);
  $("trySim").onclick = () => $("simulated").click();
}
document.addEventListener("visibilitychange", () => {
  if (document.hidden) clip?.pause();
});
