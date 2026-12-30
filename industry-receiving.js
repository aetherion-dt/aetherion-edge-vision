// One decoded frame drives both camera crops, the tool markers and the depth grids.
import { readDepth } from "./industry-range.mjs";
import { t, mm } from "./industry-guidance.js";

const point = (x, y) =>
  t("Right jaw ", "오른쪽 집게 ", "右の開き ") +
  mm(x) +
  " · " +
  t("Frame ", "프레임 ", "フレーム ") +
  y;
const btn = (id, label, content = label) =>
  `<button type="button" id="${id}" aria-label="${label}">${content}</button>`;
const stamp = (v) => v.toFixed(2) + t(" s", "초", "秒");
const movieLabel = () => t("Recorded video", "작업 영상", "作業映像");
const spaceLabel = () =>
  t(
    "3D · gaps lack depth",
    "실측 3D · 빈 곳은 깊이값 없음",
    "実測3D · 空白は欠測",
  );

function template(loss) {
  const start = t("Play", "재생", "再生");
  const target = loss
    ? t("At the drop", "이탈 순간", "落下の瞬間")
    : t("Jaw opens", "집게 벌리기", "開いた瞬間");
  return `<video id="trayClip" playsinline muted preload="auto" tabindex="-1" aria-hidden="true"></video>
 <div class="trayDeck">
 <section>
 <div class="trayMeta"><div class="switch">${btn("trayFront", t("Front", "정면", "正面"))}${btn("trayTop", t("Overhead", "위", "上"))}</div><span id="trayStatus"></span></div>
 <div class="trayViewport">
 <canvas id="trayFilm" role="img" aria-label="${movieLabel()}" width="960" height="540"></canvas>
 <span id="trayWait" role="status">${t("Loading…", "불러오는 중…", "読み込み中…")}</span>
 </div>
 </section>
 <section>
 <div class="trayMeta"><strong>${spaceLabel()}</strong>
 <div>${btn("trayOut", t("Zoom out", "축소", "縮小"), "−")}${btn("trayIn", t("Zoom in", "확대", "拡大"), "＋")}${btn("trayReset", t("Reset", "초기화", "リセット"))}</div>
 </div>
 <div class="trayViewport">
 <canvas id="trayWorld" role="img" tabindex="0" aria-label="${t("3D · drag to orbit", "실측 3D · 끌어서 회전", "実測3D · ドラッグで回転")}"></canvas>
 <canvas id="trayLabels" aria-hidden="true"></canvas>
 <span id="trayDepth" role="status">${t("Loading depth…", "깊이 기록을 불러오는 중…", "深度を読み込み中…")}</span>
 </div>
 </section>
 </div>
 <div class="trayControls">
 ${btn("trayPlay", start, "▶")}
 <time id="trayClock">0.00</time>
 <input id="traySeek" type="range" min="0" step="1" value="0" aria-label="${t("Playback time", "재생 시각", "再生時間")}">
 <select id="trayRate" aria-label="${t("Speed", "재생 속도", "速度")}"><option value="0.25">0.25×</option><option value="0.5">0.5×</option><option value="1" selected>1×</option></select>
 ${btn("trayEvent", target)}
 </div>
 <p id="trayCue" aria-live="off"></p>`;
}
export function receivingMovie({
  root,
  trial,
  ep,
  trace,
  media,
  cameras,
  play,
}) {
  const use = new AbortController(),
    { signal } = use;
  const [start, end] = trial.movie;
  const rows = trial.frames.filter((r) => r.row >= start && r.row <= end);
  const record = {
    version: 1,
    stride: 2 * 192 * 108,
    blocks: trial.blocks,
    frames: rows,
    cameras: cameras.slice(0, 2),
  };
  const event = trace.loss ?? trace.open;
  const pos = rows.findIndex((r) => r.row === event);
  root.innerHTML = template(trace.loss != null);
  const $ = (id) => root.querySelector("#" + id);
  const video = $("trayClip"),
    face = $("trayFilm").getContext("2d", { alpha: false }),
    deck = document.createElement("canvas");
  deck.width = 960;
  deck.height = 1350;
  const texture = deck.getContext("2d", { alpha: false });
  const add = (target, name, fn) =>
    target.addEventListener(name, fn, { signal });
  const lock = (locked) => {
    for (const el of ["trayPlay", "traySeek", "trayRate", "trayEvent"])
      $(el).disabled = locked || (el === "trayEvent" && pos === -1);
  };
  let stopped = false,
    viewer = null,
    depth = null,
    ready = 0,
    current = -1,
    cam = trace.loss != null ? 0 : 1,
    ticket = null;
  const near = trace.loss != null;
  $("traySeek").max = rows.length - 1;
  lock(true);
  const now = (time) =>
    Math.min(rows.length - 1, Math.max(0, Math.floor((time + 0.0001) * 15)));
  const setPlay = () => {
    $("trayPlay").textContent = video.paused ? "▶" : "Ⅱ";
    $("trayPlay").setAttribute(
      "aria-label",
      video.paused
        ? t("Play", "재생", "再生")
        : t("Pause", "일시정지", "一時停止"),
    );
  };
  function fail() {
    if (signal.aborted) return;
    video.pause();
    stopped = true;
    unwatch();
    lock(true);
    $("trayWait").hidden = false;
    $("trayWait").textContent = t(
      "Video unavailable. Switch to the photos or reselect Video.",
      "영상을 재생하지 못했습니다. 사진으로 바꾸거나 영상을 다시 선택하세요.",
      "動画を読み込めません。写真に切り替えるか動画を再選択してください。",
    );
  }
  function noDepth() {
    if (signal.aborted) return;
    viewer?.dispose();
    viewer = null;
    $("trayDepth").hidden = false;
    $("trayDepth").textContent = t(
      "No verified depth. Video still available.",
      "깊이값을 불러오지 못했습니다. 영상은 볼 수 있습니다.",
      "深度は未確認です。映像は再生できます。",
    );
    for (const el of ["trayIn", "trayOut", "trayReset"]) $(el).disabled = true;
  }
  function showDepth() {
    if (current < 0 || !viewer || signal.aborted || stopped) return;
    const count = viewer.frame(current, ready > current ? depth : null);
    $("trayDepth").hidden = count > 0;
    root.dataset.points = String(count);
  }
  function message() {
    const isAfter = current >= pos,
      atEvent = Math.abs(current - pos) < 4;
    $("trayCue").textContent = near
      ? !isAfter
        ? t(
            "Watch the gap in the right jaw as the left opens.",
            "왼쪽 집게가 벌어질 때 오른쪽 집게 간격과 케이블을 함께 보세요.",
            "左手が離すとき、右の開きとケーブルを見比べます。",
          )
        : atEvent
          ? t(
              "The cable moves down even as the right jaw stays at 20 mm.",
              "오른쪽 집게는 간격을 20 mm로 유지했지만 케이블이 빠져나갑니다.",
              "右は20 mmのままでもケーブルは下がります。",
            )
          : t(
              "The receiving arm keeps moving without the cable. Check the source bin.",
              "빈 집게가 이동합니다. 원래 통에 케이블이 남았는지 확인하세요.",
              "右腕だけが移動します。元の箱に残ったケーブルを確認します。",
            )
      : !isAfter
        ? t(
            "Follow the cyan marker to the receiving side. The label gives the jaw gap.",
            "민트색 원이 오른쪽 집게의 중심입니다. 케이블도 통 위까지 따라가는지 보세요.",
            "緑の丸は右グリッパーの中心です。ケーブルも箱の上まで動くか見てください。",
          )
        : t(
            "The jaw opens. Check what remains once the arm clears the frame.",
            "로봇이 집게를 벌렸습니다. 팔을 빼고 난 뒤 통 안에 무엇이 남았는지 확인하세요.",
            "グリッパーが開きました。腕が離れた後に箱に何が残るか見ましょう。",
          );
  }
  function camera() {
    $("trayTop").setAttribute("aria-pressed", cam === 1);
    $("trayFront").setAttribute("aria-pressed", cam === 0);
    if (current < 0) return;
    const r = rows[current];
    face.drawImage(deck, 0, 540 * cam, 960, 540, 0, 0, 960, 540);
    if (cam === 1) {
      const [x, y, w, h] = trial.roi.map((n) => n / 2);
      face.save();
      face.setLineDash([9, 7]);
      face.strokeStyle = "#001420b8";
      face.lineWidth = 6;
      face.strokeRect(x, y, w, h);
      face.strokeStyle = "#f5fdff";
      face.lineWidth = 2;
      face.strokeRect(x, y, w, h);
      face.restore();
    }
    const scale = cam ? 0.5 : 0.75;
    const [x, y] = r.uv[cam][1].map((v) => v * scale);
    if (x > 0 && y > 0 && x < 960 && y < 540 && Math.abs(r.age[cam]) <= 25) {
      face.beginPath();
      face.arc(x, y, 15, 0, 2 * Math.PI);
      face.lineWidth = 8;
      face.strokeStyle = "#0b273ac7";
      face.stroke();
      face.lineWidth = 4;
      face.strokeStyle = "#50ffe3";
      face.stroke();
    }
  }
  function draw(i, force = false) {
    if (
      stopped ||
      signal.aborted ||
      video.seeking ||
      video.readyState < 2 ||
      (!force && i === current)
    )
      return;
    current = i;
    texture.drawImage(video, 0, 0);
    camera();
    showDepth();
    message();
    $("trayWait").hidden = true;
    $("traySeek").value = String(i);
    $("traySeek").setAttribute("aria-valuetext", stamp(i / 15));
    $("trayClock").textContent = stamp(i / 15);
    const r = rows[i];
    $("trayStatus").textContent = point(r.gap[1], r.row);
    root.dataset.row = r.row;
    lock(false);
  }
  function unwatch() {
    if (ticket == null) return;
    if (video.cancelVideoFrameCallback) video.cancelVideoFrameCallback(ticket);
    else cancelAnimationFrame(ticket);
    ticket = null;
  }
  function watch() {
    unwatch();
    if (stopped || video.paused || signal.aborted) return;
    ticket = video.requestVideoFrameCallback
      ? video.requestVideoFrameCallback(tick)
      : requestAnimationFrame(tick);
  }
  function tick(_, meta) {
    ticket = null;
    if (stopped || signal.aborted || video.paused) return;
    draw(now(meta?.mediaTime ?? video.currentTime));
    watch();
  }
  function seek(i) {
    video.pause();
    video.currentTime = (clampIndex(i) + 0.18) / 15;
  }
  const clampIndex = (i) => Math.min(rows.length - 1, Math.max(0, i));
  function startPlayback() {
    video.play().catch(() => {
      if (!signal.aborted) setPlay();
    });
  }
  const dispose = () => {
    use.abort();
    unwatch();
    viewer?.dispose();
    viewer = null;
    depth = null;
    video.pause();
    video.removeAttribute("src");
    video.load();
    root.replaceChildren();
    delete root.dataset.row;
    delete root.dataset.points;
  };
  $("trayPlay").onclick = () => {
    if (!video.paused) {
      video.pause();
      return;
    }
    if (video.ended || current === rows.length - 1) video.currentTime = 0;
    startPlayback();
  };
  $("trayTop").onclick = () => {
    cam = 1;
    camera();
  };
  $("trayFront").onclick = () => {
    cam = 0;
    camera();
  };
  $("traySeek").oninput = (e) => seek(Number(e.target.value));
  $("trayRate").onchange = (e) => {
    video.playbackRate = Number(e.target.value);
  };
  $("trayEvent").onclick = () => seek(pos);
  for (const [id, key] of [
    ["trayIn", "zoomIn"],
    ["trayOut", "zoomOut"],
    ["trayReset", "home3d"],
  ])
    $(id).onclick = () => viewer?.action(key);
  add(video, "error", fail);
  add(video, "loadedmetadata", () => {
    if (
      video.videoWidth !== 960 ||
      video.videoHeight !== 1080 ||
      Math.abs(video.duration - rows.length / 15) > 0.05
    )
      fail();
  });
  add(video, "loadeddata", () => draw(now(video.currentTime), true));
  add(video, "seeked", () => {
    draw(now(video.currentTime), true);
    watch();
  });
  add(video, "play", () => {
    setPlay();
    watch();
  });
  add(video, "playing", watch);
  add(video, "pause", () => {
    setPlay();
    unwatch();
  });
  add(video, "ended", () => {
    if (video.ended) draw(rows.length - 1, true);
  });
  add(document, "visibilitychange", () => {
    if (document.hidden) video.pause();
  });
  camera();
  video.muted = true;
  video.src = media + "tray-" + ep + ".mp4";
  video.load();
  if (play) startPlayback();
  const depthWork = readDepth(
    media + "tray-" + ep + ".bin",
    record,
    signal,
    (values, count) => {
      if (signal.aborted) return;
      ready = count;
      depth = values;
      if (current >= count - 15 && current < count) showDepth();
    },
  );
  let depthFailed = false;
  depthWork.catch(() => {
    depthFailed = true;
    noDepth();
  });
  import("./industry-rig.js")
    .then(({ makeRig }) => {
      if (signal.aborted || depthFailed) return;
      viewer = makeRig(
        $("trayWorld"),
        $("trayLabels"),
        deck,
        record,
        rows,
        (k, g) => (k ? t("R ", "우 ", "右 ") : t("L ", "좌 ", "左 ")) + mm(g),
        noDepth,
      );
      showDepth();
    })
    .catch(noDepth);
  return dispose;
}
